# Roma · AD 180

> Rome ne fu[t] pas faite toute en un jour mais Fable 5.2 l'a faite en deux.

![Central Rome in AD 180, seen from above the Palatine](docs/screenshots/above-the-city.jpg)

A walkable model of ancient Rome as it stood in AD 180, the last year of Marcus Aurelius: the
centre in detail, and the rest of the city more simply, out to where it ended. It runs in the browser. You can walk the streets, climb the Colosseum to its top
gallery, and fly over the city. Anything built after 180 is left out.

**Try it:** <https://res-publicae.github.io/roma/>

There are no people yet. The plan is to get the buildings to a convincing level first.

> **A note before you look:** this is not the work of a historian. It is a hobby project, made
> mostly to have fun trying out AI tools and workflows: coding assistants, research agents that
> check sources, image-to-3D models. Much of the model is checked against published sources,
> but much is simplified, guessed or simply invented to fill gaps. Treat it as an impression of
> Rome, not a reference, and don't cite it.

## Screenshots

![The square of the Roman Forum, with Marsyas beside the fig, olive and vine](docs/screenshots/forum-square.jpg)

The Forum square: Marsyas beside the fig, the olive and the vine, with the Golden Milestone and the Rostra behind.

| | |
|---|---|
| ![Inside the Colosseum, with the awning rigged](docs/screenshots/colosseum-inside.jpg) | ![The Colosseum with the Colossus of Sol and the Meta Sudans](docs/screenshots/colosseum.jpg) |
| Inside the Colosseum, with the awning rigged | The Colosseum, with the Colossus of Sol and the Meta Sudans |
| ![The emperor's box in the Colosseum](docs/screenshots/emperors-box.jpg) | ![A senators' passage under the Colosseum's seating](docs/screenshots/senators-passage.jpg) |
| The emperor's box, among the senators' seats | One of the senators' passages under the seating |
| ![The Rostra in the Forum](docs/screenshots/rostra.jpg) | ![Inside the Curia Julia](docs/screenshots/curia.jpg) |
| The Rostra, with its bronze ships' rams | Inside the Curia, the Senate house |
| ![The Arch of Titus with the Temple of Venus and Roma](docs/screenshots/arch-of-titus.jpg) | ![The Circus Maximus under the Palatine](docs/screenshots/circus-maximus.jpg) |
| The Arch of Titus and the Temple of Venus and Roma | The Circus Maximus under the Palatine |
| ![Trajan's Forum](docs/screenshots/trajans-forum.jpg) | ![The Markets of Trajan](docs/screenshots/markets-of-trajan.jpg) |
| Trajan's Forum and the Basilica Ulpia | The Markets of Trajan |
| ![The Palatine palace](docs/screenshots/palatine.jpg) | ![The Baths of Trajan](docs/screenshots/baths-of-trajan.jpg) |
| The imperial palace on the Palatine | The Baths of Trajan, with the Colosseum beyond |
| ![The Pantheon and its square](docs/screenshots/pantheon.jpg) | ![Inside the Pantheon](docs/screenshots/pantheon-inside.jpg) |
| The Pantheon across its colonnaded square | Inside the Pantheon, under the open eye |
| ![The Temple of Jupiter on the Capitoline](docs/screenshots/capitoline.jpg) | ![Jupiter enthroned in his temple](docs/screenshots/temple-of-jupiter.jpg) |
| The Temple of Jupiter in its precinct on the Capitoline | Jupiter enthroned in his temple |
| ![The Palatine Stadium](docs/screenshots/palatine-stadium.jpg) | ![The court of the House of the Vestals](docs/screenshots/house-of-the-vestals.jpg) |
| The sunken garden of the Palatine Stadium | The court of the House of the Vestals |
| ![The stage of the Theatre of Pompey](docs/screenshots/theatre-of-pompey.jpg) | ![The Temple of the Deified Claudius](docs/screenshots/temple-of-claudius.jpg) |
| The gilded stage of the Theatre of Pompey | The terrace of the Temple of the Deified Claudius |
| ![Tiber Island](docs/screenshots/tiber-island.jpg) | ![The Mausoleum of Augustus](docs/screenshots/mausoleum-of-augustus.jpg) |
| Tiber Island, shaped as a ship | The Mausoleum of Augustus |
| ![The vegetable market and its temples](docs/screenshots/forum-holitorium.jpg) | ![The temples of Fortuna and Mater Matuta](docs/screenshots/fortuna-and-mater-matuta.jpg) |
| The vegetable market and its three temples | The temples of Fortuna and Mater Matuta |
| ![A street of shops, with fruit and strings of onions at an open front](docs/screenshots/shop-street.jpg) | ![A warehouse yard with jars, timber, crates and a handcart](docs/screenshots/warehouse-yard.jpg) |
| A street of shops in the ordinary city | A warehouse yard, stacked with goods |
| ![The Mausoleum of Hadrian across the Pons Aelius](docs/screenshots/mausoleum-of-hadrian.jpg) | ![The whole city from the south](docs/screenshots/whole-city.jpg) |
| The Mausoleum of Hadrian across the Pons Aelius | The whole city from the south, out to the fields |

## Run it locally

Nothing to install or build. Serve the folder and open it in a browser:

```bash
python3 serve.py 5173
```

Then go to <http://localhost:5173>. `serve.py` is Python's built-in web server with caching
turned off, so edits show up on reload. Any static server works: the site has to be served
over http, because browsers block ES modules opened from `file://`.

three.js is loaded from a CDN, so the first load needs an internet connection.

### Controls

| Key | Action |
|---|---|
| `W A S D` | walk (`Shift` to run) |
| Mouse | look around (click to capture, `Esc` to release) |
| `F` | fly on/off; `E` / `Q` up and down |
| `[` `]` | earlier / later in the day (06:30–19:00) |
| `1`–`9` | jump to a place |
| `P` | post-processing effects on/off |
| `T` | HDR on/off, on screens that support it |
| `H` | hide the help panel |

On a phone or tablet, walk with the thumb stick at the lower left (push it further to run) and
drag anywhere else to look. **Fly** adds buttons for up and down, and **Places** opens the list of
places and the time of day. Touch devices get lighter graphics; add `?mobile` or `?desktop` to the
address to choose for yourself. After a crash on a phone the city opens in a lighter mode still for
a week, and the status line says "light"; `?full` ends that early.

The places are: Forum Romanum, Via Sacra at the Arch of Titus, Colosseum, arena floor,
Forum of Trajan, Capitoline, Palatine, Circus Maximus, and a view from above the city.

## What's in it

- **More than 70 monuments** placed from their real coordinates or laid out from published plans: the
  Forum with its temples and basilicas, the Colosseum, the imperial fora, the Palatine palaces,
  the Circus Maximus, the Baths of Titus and Trajan, triumphal arches and more.
- **The Colosseum in depth:** real rows of seats, the arena with its trapdoors, the emperor's
  box, the senators' seats and their own entrances, a ring corridor with stalls, statues and
  braziers, staircases climbing to the top gallery, and the awning hung from its masts.
- **About 14,700 houses** (14,400 on a phone), joined in blocks round courtyards, with shops along the
  streets. The style follows the marble plan of Rome, carved in AD 203–211, of which pieces survive.
  Between them stand private houses, small baths, workshops and warehouses. Near the walking places they
  have built shop fronts, windows and shutters, raised pavements, stepping stones and fountains.
- **Trees and grass:** umbrella pines, cypresses and broad-leaved trees with real limbs and foliage,
  shrubs on the open slopes, and blades of grass round you as you walk.
- **Light and atmosphere:** a sky and sun that follow the time of day, four-cascade sun
  shadows, ambient occlusion, dust haze that thickens in the valleys, weathering on every
  surface, and firelight at dusk. On HDR screens, sun, gold and flames shine brighter than white.

It is still a reconstruction sketch. Many details are simplified or invented, especially the
ordinary housing: apart from a few buildings in the Subura traced from the marble plan, its blocks and
lanes are made up in the same manner. [docs/HOUSING.md](docs/HOUSING.md) says what rests on evidence, with
plans. Notes in `src/sites.js` say which positions are conjectural.

## How it's organised

```
index.html          page, heads-up display, import map for three.js
serve.py            local no-cache web server
publish.sh          puts the public site together, each version of the code in a folder of its own
src/
  main.js           renderer, sky and sun, shadows, post-processing, frame loop
  sites.js          data: every monument's position, size, orientation and date,
                    the hills, roads, river, housing districts and the jump-to places
  builders.js       one builder per kind of building (temple, basilica, arch,
                    amphitheatre, circus, baths, palace, …) and the column models
  colosseum.js      the Colosseum's outer dress, senators' seats and passages, boxes of honour
  curia.js          the Curia Julia, inside and out
  ludus.js          the Ludus Magnus, the gladiators' school
  marcellus.js      the Theatre of Marcellus
  vestals.js        the House of the Vestals
  claudius.js       the Temple of the Deified Claudius and its terrace
  tabularium.js     the Tabularium and the Temple of Veiovis
  flavia.js         the Domus Flavia, the state rooms of the palace
  augustana.js      the Domus Augustana, the emperor's residence
  stadium.js        the Palatine Stadium, a sunken garden
  capitol.js        the precinct of Jupiter on the Capitoline
  pantheon.js       the Pantheon and its square
  circus.js         stairs, shops and Arch of Titus of the Circus Maximus
  campus.js         theatres, stadium and precincts of the Campus Martius
  thermae.js        Baths of Nero, of Agrippa and of Titus
  trajanbaths.js    Baths of Trajan and their garden
  tiberiana.js      Domus Tiberiana, with its arches and gallery over the slope
  tiber.js          bridges, Tiber Island and the river front
  north.js          Iseum, voting hall, Circus Flaminius, Mausoleum of Augustus, Ara Pacis
  forumeast.js      Arch of Augustus, the Regia and the east end of the Forum square
  boarium.js        Cattle market, Great Altar of Hercules, warehouse of the river port
  holitorium.js     Temple of Bellona, the Forum Holitorium, and Fortuna and Mater Matuta
  aqueduct.js       the Aqua Claudia on its arches
  subura.js         houses in blocks round courts, the Porticus of Livia, the Fountain of Orpheus
  kinds.js          private houses, small baths and workshops inside the blocks
  outline.js        helpers for the outlines of houses, blocks and courts
  suburaplan.js, centreplan.js, outerplan.js
                    generated outlines of the blocks and lanes
  outer.js          the outer city: ground, great roads, gardens, tombs, farms
  landmarks.js      Mausoleum of Hadrian, burning grounds, Castra Praetoria, pyramid of
                    Cestius, river port, Claudian arch and other landmarks further out
  relief.js         today's ground heights, from which the outer hills are made
  arx.js            the citadel: Temple of Juno Moneta, old mint, augurs' platform
  cella.js          the rooms inside the temples, inscriptions and altar fittings
  forum.js          what stood in the open square of the Forum
  trees.js          trees, shrubs and grass
  areas.js          full detail near the visitor, a thinned city further off
  fittings.js       awnings, hedges, sheds, jars, timber, crates, sacks and carts about the houses
  glow.js           the light that sunlit ground and walls throw back into the shade
  nearby.js         the smallest street detail, made only around the visitor and thrown away behind
  ornaments.js      the fine carving on temples, basilicas, arches and porticoes, made the same way
  apart.js          moves faces that lie in the same place a few millimetres apart, so that they do not flicker
  squares.js        what is done with finished shapes before they are stored: flicker rule, thinning, packing
  worker.js         runs squares.js on a second processor core while the city is being built
  hidden.js         leaves out of the picture what stands behind houses or out of view
  shadows.js        keeps the shadows of still things until they have to be drawn again
  device.js         graphics settings for computers and for phones
  touch.js          thumb stick, look and buttons for touch screens
  hdr.js            the brighter-than-white display layer (WebGPU)
  fora.js           the imperial fora: Augustus, Caesar, Nerva, and the Temple of Peace
  facade.js         wall bays with real openings: arches, windows, niches, parapets
  geobuf.js         geometry buffers merged per material, and shape helpers
  city.js           house fronts, streets and pavements
  statues.js        sculpted statues, loaded from models/ and drawn near or far
  terrain.js        height field, building pads, and the collision solids
  materials.js      textures (photographs and generated), materials, weathering shader
  player.js         first-person walking and flying, with multi-level collision
  util.js           maths helpers and the latitude/longitude → metres conversion
models/statues/     statue meshes, with notes on how each was made
textures/           Poly Haven photo textures (stone, brick, plaster, roof tiles, sand)
docs/ROADMAP.md     state of each monument, to-do list, sources
docs/HOUSING.md     the ordinary housing: evidence, plan and what is invented
docs/plans/         drawn plans of the housing
docs/screenshots/   the images in this README
```

A few design choices:

- **Data first.** `sites.js` holds what was where; the builders turn each entry into
  geometry. Each site has a `built` year, and the scene keeps only what existed in AD 180.
- **Few draw calls.** All geometry of one material is merged into large meshes, filed by
  520 m square so off-screen parts of the city are skipped. Columns are instanced, and
  detailed fluted columns switch to simple ones beyond 160 m.
- **Walls with depth.** Facades are built bay by bay with arches and windows actually cut
  into them, not painted on.
- **Generated textures where photos fall short.** Marble, travertine, opus sectile floors,
  coffered ceilings, basalt paving and the spiral relief of Trajan's Column are drawn
  in code at load time.
- **Walkable buildings.** Collision solids can be slabs with open space beneath, so upper
  floors, stairs and galleries can be walked on.

## Changes and plans

See [CHANGELOG.md](CHANGELOG.md) for what has changed, and [docs/ROADMAP.md](docs/ROADMAP.md)
for the state of each monument, the to-do list and the sources.

## Credits

- [three.js](https://threejs.org) 0.170 (MIT), loaded from jsDelivr.
- Photo textures from [Poly Haven](https://polyhaven.com) (CC0).
- Streets and building positions compared with [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors (ODbL).
- Ground heights of the outer city from EU-DEM, produced using Copernicus data and information funded by the European Union, read through [Open Topo Data](https://www.opentopodata.org).
- Built with Claude (Anthropic).

## License

[MIT](LICENSE) © 2026 res-publicae. The Poly Haven textures in `textures/` are CC0.
