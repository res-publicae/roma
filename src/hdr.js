// High dynamic range output. Browsers do not yet show WebGL brighter than white everywhere, but
// WebGPU can. So the city is still drawn with WebGL, whose picture carries in its alpha channel
// how much brighter than white each spot should shine (1 = as it is, 0 = eight times); a WebGPU
// canvas laid over it multiplies the two and shows the result. Returns null where any part of
// this is missing, and the ordinary picture stays.
export const STOPS = 3; // what alpha 0 stands for, in doublings

const WGSL = `
  @group(0) @binding(0) var pic: texture_2d<f32>;
  @vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
    return vec4f(f32((i << 1u) & 2u) * 2.0 - 1.0, f32(i & 2u) * 2.0 - 1.0, 0.0, 1.0);
  }
  fn toLinear(c: vec3f) -> vec3f { return select(pow((c + 0.055) / 1.055, vec3f(2.4)), c / 12.92, c <= vec3f(0.04045)); }
  fn toScreen(c: vec3f) -> vec3f { return select(1.055 * pow(c, vec3f(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3f(0.0031308)); }
  @fragment fn fs(@builtin(position) p: vec4f) -> @location(0) vec4f {
    let t = textureLoad(pic, vec2i(p.xy), 0);
    return vec4f(toScreen(toLinear(t.rgb) * exp2((1.0 - t.a) * ${STOPS}.0)), 1.0);
  }`;

export const brightScreen = () => matchMedia('(dynamic-range: high)').matches;

export async function openHDR(source, onLost) {
  if (!navigator.gpu || !brightScreen()) return null;
  try {
    const adapter = await navigator.gpu.requestAdapter(), device = await adapter?.requestDevice();
    if (!device) return null;
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('webgpu'), format = 'rgba16float';
    ctx.configure({ device, format, colorSpace: 'srgb', alphaMode: 'opaque', toneMapping: { mode: 'extended' } });
    if (ctx.getConfiguration?.()?.toneMapping?.mode !== 'extended') { device.destroy(); return null; } // it would be clipped to white
    const module = device.createShaderModule({ code: WGSL });
    const pipeline = await device.createRenderPipelineAsync({ layout: 'auto', vertex: { module, entryPoint: 'vs' }, fragment: { module, entryPoint: 'fs', targets: [{ format }] } });
    canvas.id = 'hdr'; canvas.setAttribute('aria-hidden', 'true'); source.after(canvas);
    let tex = null, group = null, open = true;
    const close = () => { if (!open) return; open = false; canvas.remove(); tex?.destroy(); device.destroy(); };
    device.lost.then(() => { if (open) { close(); onLost(); } });
    return {
      device, canvas, close,
      // Call in the same turn as the WebGL drawing, while its picture is still there to be copied.
      show() {
        const w = source.width, h = source.height;
        if (!tex || tex.width !== w || tex.height !== h) {
          tex?.destroy(); canvas.width = w; canvas.height = h;
          tex = device.createTexture({ size: [w, h], format: 'rgba8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT });
          group = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [{ binding: 0, resource: tex.createView() }] });
        }
        device.queue.copyExternalImageToTexture({ source }, { texture: tex, premultipliedAlpha: false }, [w, h]);
        const enc = device.createCommandEncoder(), pass = enc.beginRenderPass({ colorAttachments: [{ view: ctx.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store' }] });
        pass.setPipeline(pipeline); pass.setBindGroup(0, group); pass.draw(3); pass.end();
        device.queue.submit([enc.finish()]);
      },
    };
  } catch (err) { console.info('HDR is not available:', err); return null; }
}
