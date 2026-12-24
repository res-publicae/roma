# Statue meshes

Sculpted statues drawn by `src/statues.js`, one per statue role (see `statue()` in `src/geobuf.js`). Each standing statue has a near version (about
20,000 triangles, drawn within 45 m of the viewer) and a far version (about 2,500), one unit
tall, soles at the origin, facing +z, shape only: the city applies its own marble, bronze or
gilding.

The standing statues are made from photographs of complete ancient statues. Each photograph is turned into a mesh
by Microsoft TRELLIS.2 (MIT licence); the plinth in the photo is cut away, and the mesh is
simplified.

| Files | Role | Statue | Photograph | How |
|---|---|---|---|---|
| `togatus-*.glb` | magistrate | Togate statue, Rome | [Anonymous, CC0](https://commons.wikimedia.org/wiki/File:Rome_Statue_of_a_togatus.jpg) | local |
| `prima-porta-*.glb` | general | Augustus of Prima Porta, Vatican Museums | [Till Niermann, public domain](https://commons.wikimedia.org/wiki/File:Statue-Augustus.jpg) | online demo |
| `herculaneum-woman-*.glb` | woman | "Large Herculaneum Woman" type, National Archaeological Museum, Athens | [Gary Todd, CC0](https://commons.wikimedia.org/wiki/File:Ancient_Greece_Marble_Funerary_Statue_of_Large_Herculaneum_Woman,_1st_C._AD_Roman_Copy_of_c._320_BC_Greek_Original,_Found_in_Athens.jpg) | local |
| `via-labicana-*.glb` | priest | Augustus as priest (Via Labicana), Museo Nazionale Romano; the right forearm is lost | [Université de Louvain lantern slide, public domain](https://commons.wikimedia.org/wiki/File:Augustus_als_Pontifex_Maximus,_GD017875.jpg) | local |
| `dacian-*.glb` | dacian | Dacian prisoner, Louvre (Ma 1385), of the type that stood on the attic of the Forum of Trajan | [Marie-Lan Nguyen, public domain](https://commons.wikimedia.org/wiki/File:Dacian_prisoner_Louvre_Ma1385.jpg) | local |
| `caryatid-*.glb` | caryatid | Caryatid of the Erechtheion, British Museum (Sc 407), the model for the Forum of Augustus copies; forearms lost | [Marie-Lan Nguyen, public domain](https://commons.wikimedia.org/wiki/File:Caryatid_Erechtheion_BM_Sc407.jpg) | local |

"Online demo": TRELLIS.2 on its Hugging Face demo, which cleans up the mesh. "Local": the
trellis-mac port on Apple Silicon, whose meshes come out cracked, so they are rebuilt as a
closed surface (voxelised, holes closed, smoothed) before simplifying. That leaves their surfaces
slightly softer, with a few small pits.

The horses, the horseman, the chariot, the Colossus, the gods and Marsyas are not from photographs. They were sculpted in code by Claude, as a
signed distance field turned into a mesh, the horse and rider in the general pose of the
Marcus Aurelius on the Capitoline; the chariot is a generic triumphal one, not a copy. All but the gods and Marsyas are at life size (1 unit = 1 m), with the origin on the ground under the horse:

| Files | Role | What |
|---|---|---|
| `horse-*.glb` | horse | ridden horse with saddle cloth, bridle and reins, off foreleg raised |
| `team-horse-*.glb` | team, team-left | chariot horse; `team-left` is the same mesh mirrored |
| `rider-*.glb` | mounted | horseman in tunic and cloak, right arm held out; fits `horse` |
| `quadriga-*.glb` | chariot | chariot, driver, yoke and reins, for a team placed by `quadriga()` in `src/builders.js` |
| `colossus-*.glb` | colossus | the Colossus of Sol, 1.8 units to the top of the head, enlarged 17.5 times |
| `minerva-*.glb` | minerva | helmet, aegis, spear and shield; 1 unit to the top of the head, the crest and spear go higher |
| `hercules-*.glb` | hercules | club and lion's skin, 1 unit tall |
| `mercury-*.glb` | mercury | winged hat, purse and herald's staff, 1 unit to the top of the head |
| `marsyas-*.glb` | marsyas | the satyr of the Forum: right hand raised, wineskin on the left shoulder; 1 unit to the top of the head |
| `jupiter-*.glb` | jupiter | laurel wreath, thunderbolt and long sceptre; 1 unit to the top of the head, the sceptre goes higher |
| `jove-*.glb` | jove | Jupiter enthroned |
| `goddess-*.glb` | goddess | goddess enthroned, for Juno, Venus, Concord and others |
| `pallas-*.glb` | pallas | Minerva or Roma enthroned |
| `castor-*.glb` | castor | one of the Dioscuri |
| `apollo-*.glb` | apollo | Apollo with his lyre |
| `orator-*.glb` | orator | man in a toga, right arm raised to speak |
| `captain-*.glb` | captain | officer in armour and cloak |
| `matron-*.glb` | matron | woman in a mantle |
| `venus-*.glb` | venus | Venus, standing |
| `philosopher-*.glb` | philosopher | bearded man in a Greek mantle, book roll in hand |
| `athlete-*.glb` | athlete | spear bearer, in the manner of Polykleitos |
| `bacchus-*.glb` | bacchus | ivy wreath, wine cup, pine-tipped staff and fawn's skin |
| `ceres-*.glb` | ceres | veiled, with a long torch and ears of corn |
| `empress-*.glb` | empress | woman with a high crown of curls and an offering dish |
| `heros-*.glb` | heros | emperor shown as a hero, with cloak, globe and lance |
| `seated-*.glb` | seated | emperor enthroned |
| `saturn-*.glb` | saturn | Saturn enthroned |
| `pax-*.glb` | pax | Peace or Concord enthroned |
| `trajan-*.glb`, `caesar-*.glb` | trajan, caesar | beardless riders; fit `horse`, life size |
| `imperator-*.glb`, `joviter-*.glb` | imperator, joviter | chariots with an emperor and with Jupiter; placed like `quadriga`, life size |

Small figures in reliefs keep the simple procedural figure.

The source photographs are public domain or CC0, and these meshes are released under the
project's MIT licence.
