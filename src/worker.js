import { sortOut, loose } from './squares.js';

// Works beside the page, on another core: areas.js sends it finished shapes while the building goes on.
onmessage = async ({ data: { list, how } }) => {
  try { const done = await sortOut(list, how); postMessage(done, loose(done)); } catch (e) { postMessage({ error: String(e?.stack ?? e) }); }
};
postMessage('ready');
