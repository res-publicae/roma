import { ll } from './util.js';

// Everything here is data: where things stood, which way they faced, how big they were,
// and when they were built. Positions are metres in the world frame (see util.js), taken
// from the monuments' modern coordinates or laid out relative to each other from published
// plans. Sizes are rounded. `built` lets the scene be filtered to a given year.

export const YEAR = 180;

// Forum-valley coordinates: `a` metres along the Forum's long axis (towards the Capitoline),
// `b` metres across it (towards the Subura), from the middle of the open square.
const F = (a, b) => [-225 - 0.906 * a + 0.423 * b, -99 - 0.423 * a - 0.906 * b];
// Palatine coordinates: `a` along the hill parallel to the Circus (towards the Caelian), `b` towards the Circus.
const P = (a, b) => [-80 + 0.809 * a - 0.588 * b, 320 + 0.588 * a + 0.809 * b];
// Domitian's palace and its sunken garden lie on their own axis, six degrees off the older buildings (bearing 42)
const Q = (a, b) => [-80 + 0.7431 * a - 0.6691 * b, 320 + 0.6691 * a + 0.7431 * b];
// Terrace of the Deified Claudius: `a` metres south along it, `b` metres west towards the Palatine.
const C = (a, b) => [414 + 0.3256 * a - 0.9455 * b, 478 + 0.9455 * a + 0.3256 * b];
// The Area Capitolina: a towards the Forum, b towards the front of Jupiter's temple.
const J = (a, b) => [-513.79 + 0.9397 * a + 0.342 * b, -77.74 - 0.342 * a + 0.9397 * b];
// The Arx: a towards the Forum of Caesar, b towards the front of Juno's temple.
const A = (a, b) => [-410 + 0.9397 * a + 0.342 * b, -230 - 0.342 * a + 0.9397 * b];
// The island in the Tiber: `x` metres towards the city, `z` metres downstream from its middle.
const I = (x, z) => [-831.6 + 0.566 * x + 0.824 * z, 113.1 - 0.824 * x + 0.566 * z];

export const SITES = [
  // ---------- Forum Romanum ----------
  { id: 'forum', name: 'Forum Romanum', xz: F(0, 0), bearing: 295, type: 'plaza', p: { w: 55, d: 130 }, ground: 14, built: -600, pad: { margin: 0 } },
  { id: 'aemilia', name: 'Basilica Aemilia', xz: [-155, -126], bearing: 205, type: 'basilica', p: { w: 95, d: 35, h: 22 }, ground: 14, built: -179 },
  { id: 'julia', name: 'Basilica Julia', xz: [-266, -51], bearing: 25, type: 'basilica', p: { w: 101, d: 49, h: 24 }, ground: 14, built: 12 },
  { id: 'saturn', name: 'Temple of Saturn', xz: [-323.5, -97.5], bearing: 25, type: 'temple', p: { w: 22.5, d: 40, podium: 8, colH: 11, cols: 6, cult: { who: ['saturn'], order: 'columns', tint: 6, panel: 'verde', floor: 'mosaic', extra: 'treasury' } }, pad: { margin: 1.5, blend: 3 }, ground: 15, built: -42,
    note: 'Home of the state treasury.' },
  { id: 'rostra', name: 'Rostra', xz: F(61, -3), bearing: 115, type: 'rostra', p: { w: 24, d: 10, h: 3.5 }, ground: 14, built: -44 },
  { id: 'vespasian', name: 'Temple of Vespasian and Titus', xz: F(114, -10.8), bearing: 115, type: 'temple', p: { w: 17, d: 28, podium: 4, colH: 14, cols: 6, text: 'DIVO VESPASIANO AVGVSTO S P Q R', cult: { who: ['general', 'magistrate'], h: 5, order: 'columns', tint: 4, panel: 'porfido', floor: 'squares' } }, pad: { margin: 1, blend: 3 }, ground: 16, built: 87 },
  { id: 'concord', name: 'Temple of Concord', xz: F(116, 22), bearing: 115, type: 'temple', p: { w: 40, d: 28, podium: 4, colH: 12, cols: 6, porch: 1, cult: { who: ['pax'], gilt: true, h: 6, order: 'columns', tint: 3, panel: 'verde', niches: ['hercules', 'mercury', 'minerva', 'woman', 'apollo', 'priest'] } }, pad: { blend: 4 }, ground: 16, built: 10 },
  { id: 'tabularium', name: 'Tabularium', xz: F(140, 5), bearing: 115, type: 'tabularium', p: { w: 73, d: 26 }, pad: { margin: 0 }, ground: 16, built: -78,
    note: 'The state archive, closing the Forum against the Capitoline.' },
  { id: 'castor', name: 'Temple of Castor and Pollux', xz: F(-62, -55), bearing: 25, type: 'temple', p: { w: 32, d: 50, podium: 7, colH: 14.8, cols: 8, peripteral: true, cult: { who: ['castor', 'castor'], h: 6.4, order: 'columns', tint: 3, floor: 'cubes' } }, ground: 14, built: 6 },
  { id: 'divusjulius', name: 'Temple of the Deified Julius', xz: [-157.3, -59.2], bearing: 300, type: 'temple', p: { w: 26, d: 28, podium: 5.5, colH: 11, cols: 6, porch: 2, noAltar: true, rostra: true, text: 'DIVO IVLIO', cult: { who: ['priest'], h: 5.6, extra: 'star', panel: 'porfido', floor: 'mosaic' } }, ground: 14, built: -29,
    note: 'Built on the spot where Caesar was cremated.' },
  { id: 'archaugustus', name: 'Arch of Augustus', xz: [-159.8, -34.6], bearing: 300, type: 'archaugustus', p: { w: 17, d: 5.25 }, ground: 14, built: -19, pad: { margin: 2 },
    note: 'Set up for the standards the Parthians gave back.' },
  { id: 'juturna', name: 'Spring of Juturna', xz: F(-86, -58), bearing: 295, type: 'juturna', p: { w: 13, d: 18 }, ground: 14, built: -168, pad: { margin: 1 },
    note: 'Castor and Pollux are said to have watered their horses here.' },
  { id: 'vesta', name: 'Temple of Vesta', xz: ll(41.8917, 12.4862), bearing: 115, type: 'tholos', p: { r: 7.5, podium: 2.2, colH: 9, w: 15, d: 15, cult: { hearth: true } }, ground: 14.5, built: 64 },
  { id: 'regia', name: 'Regia', xz: [-130, -44], bearing: 180, type: 'regia', p: { w: 28, d: 26 }, ground: 14.3, built: -36, pad: { margin: 0.5 },
    note: 'By tradition the house of King Numa; the high priest kept the spears of Mars here.' },
  { id: 'vestals', name: 'House of the Vestals', xz: [-114, 16], bearing: 25, type: 'vestals', p: { w: 92, d: 46 }, ground: 15, built: 113,
    note: 'Home of the six priestesses who kept the sacred fire.' },
  { id: 'faustina', name: 'Temple of Antoninus and Faustina', xz: [-106, -76], bearing: 205, type: 'temple', p: { w: 21, d: 37, podium: 5, colH: 17, cols: 6, text: 'DIVO ANTONINO ET DIVAE FAVSTINAE EX S C', cult: { who: ['jove', 'goddess'], h: 6.6, order: 'columns', tint: 4, panel: 'verde', floor: 'squares' } }, ground: 15, built: 141,
    note: 'About forty years old in 180.' },
  { id: 'horrea', name: 'Horrea Piperataria', xz: [45, -45], bearing: 205, type: 'block', p: { w: 80, d: 50, h: 11, wing: 12, mat: 'brick', colonnade: false }, built: 92,
    note: 'Spice warehouses. The Basilica of Maxentius replaced them in the 4th century.' },

  // ---------- Via Sacra, Velia, Colosseum valley ----------
  { id: 'archtitus', name: 'Arch of Titus', xz: [50, 89], bearing: 100, type: 'arch', p: { w: 13.5, d: 4.75, h: 15.4 }, ground: 30, built: 81 },
  { id: 'venusroma', name: 'Temple of Venus and Roma', xz: [141, 67], bearing: 108, type: 'venusroma', p: { w: 100, d: 145, cult: [{ who: ['goddess'], h: 10, order: 'columns', tint: 3, niches: ['woman', 'caryatid'] }, { who: ['pallas'], h: 10, gilt: true, panel: 'porfido', floor: 'squares', order: 'columns', tint: 4, niches: ['general', 'magistrate', 'priest'] }] }, ground: 31, built: 135,
    note: 'Hadrian\'s double temple, the largest in the city.' },
  { id: 'colosseum', name: 'Flavian Amphitheatre', xz: ll(41.89021, 12.49223), bearing: 18, type: 'amphitheatre', p: { a1: 94, b1: 78, a0: 43.5, b0: 27.5, h: 48.5 }, ground: 22, built: 80,
    pad: { w: 256, d: 224, margin: 0, ellipse: true }, note: 'The Colosseum. A hundred years old in 180.' },
  { id: 'meta', name: 'Meta Sudans', xz: [221, 157], bearing: 21, type: 'meta', p: { w: 18, d: 18 }, ground: 22, built: 89 },
  { id: 'colossus', name: 'Colossus of Sol', xz: [248, 70], bearing: 198, type: 'colossus', p: { w: 16, d: 14 }, ground: 22, built: 127,
    note: 'Nero\'s bronze colossus, moved here by Hadrian.' },
  { id: 'ludus', name: 'Ludus Magnus', xz: [563, 167], bearing: 18, type: 'ludus', p: { w: 100, d: 75 }, ground: 23, built: 90,
    note: 'The main gladiator school, linked to the amphitheatre by a tunnel.' },
  { id: 'bathstitus', name: 'Baths of Titus', xz: [456, -22], bearing: 198, type: 'titusbaths', p: { w: 105, d: 120 }, ground: 40, built: 81, pad: { color: 'garden', trees: true } },
  { id: 'bathstrajan', name: 'Baths of Trajan', xz: [671.1, -124.2], bearing: 32.7, type: 'trajanbaths', p: { w: 330, d: 315 }, note: 'The largest baths of their day, in a garden with libraries and seats for the games.', ground: 48, built: 109, pad: { xz: [655.4, -99.8], w: 304, d: 260, margin: 3, color: 'garden', trees: true } }, // the plot ends just before the front porch
  { id: 'porticuslivia', name: 'Porticus of Livia', xz: [733.5, -296.5], bearing: 335.4, type: 'porticuslivia', p: { w: 82, d: 118 }, note: 'A garden inside a double colonnade, shaded by one great vine, with an altar of Concord.', ground: 48, built: -7, pad: { margin: 1, blend: 4, color: 'garden' } },
  { id: 'orpheus', name: 'Fountain of Orpheus', xz: [825, -432], bearing: 45, type: 'orpheus', p: { w: 12, d: 7 }, note: 'Orpheus charming the beasts, above a great round basin where the street forks.', built: 90, pad: { margin: 0.6, blend: 5 } },
  { id: 'settesale', name: 'Sette Sale', xz: [947.6, -129.9], bearing: 181.5, type: 'settesale', p: { w: 41, d: 58 }, note: 'The cistern of the Baths of Trajan, in nine vaulted tanks.', ground: 49.5, built: 109, pad: { margin: 3 } },

  // ---------- Imperial fora ----------
  { id: 'caesar', name: 'Forum of Caesar', xz: [-236, -246], bearing: 140, type: 'caesar', built: -46, ground: 17, cut: 'curia', pad: { blend: 16 },
    p: { w: 75, d: 160, colH: 9, temple: { w: 23, d: 33, podium: 5, colH: 12, cols: 8, cult: { who: ['venus'], h: 5, apse: true, order: 'columns', tint: 3, panel: 'verde', niches: ['minerva', 'general', 'woman'] } } },
    note: 'With the Temple of Venus Genetrix, rebuilt by Trajan, and shops along the Clivus Argentarius.' },
  // listed after the Forum of Caesar, whose corner it takes up, so that its own ground level wins there
  { id: 'curia', name: 'Curia Julia', xz: ll(41.893, 12.4854), bearing: 205, type: 'curia', p: { w: 23, d: 28 }, ground: 14.5, built: 94, pad: { margin: 3, blend: 5 },
    note: 'The Senate house, as rebuilt by Domitian.' },
  { id: 'augustus', name: 'Forum of Augustus', xz: [-118, -288], bearing: 230, type: 'augustus', built: -2, ground: 19,
    p: { w: 118, d: 125, east: 43.4, colH: 10, pd: 13, temple: { w: 36, d: 50, podium: 3.5, colH: 15.3, dia: 1.76, cols: 8, steps: 17, stairAltar: true, cellaMat: 'marble', cult: { who: ['venus', 'general', 'magistrate'], sizes: [0.84, 1, 0.84], h: 6, apse: true, order: 'columns', tint: 2, floor: 'squares', niches: ['general', 'priest'] } } },
    note: 'With the Temple of Mars the Avenger, the great firewall, and the statue galleries of Rome\'s heroes.' },
  { id: 'nerva', name: 'Forum of Nerva', xz: [-111.2, -207.5], bearing: 230, type: 'nerva', built: 97, ground: 17,
    p: { w: 45, d: 131, colH: 10, pd: 2.5, west: -46.5, door: -20, temple: { w: 17, d: 32, podium: 4, colH: 12, cols: 6, text: 'IMP NERVA CAESAR AVG GERM AEDEM MINERVAE FECIT', cult: { who: ['minerva'], h: 5.6, order: 'columns', tint: 4, floor: 'cubes' } } },
    note: 'The "passage forum", with the Temple of Minerva and columns set close against its walls.' },
  { id: 'peace', name: 'Temple of Peace', xz: [-43.4, -161.8], bearing: 320, type: 'peace', built: 75, ground: 17.2,
    p: { w: 130, d: 110, colH: 9, pd: 11, temple: { w: 34, d: 22, podium: 1, colH: 14, cols: 6, porch: 1, cult: { who: ['pax'], h: 6.4, order: 'columns', tint: 6, panel: 'porfido', extra: 'jerusalem' } } },
    note: 'Vespasian\'s garden precinct. It burned in 192.' },
  { id: 'trajanforum', name: 'Forum of Trajan', xz: [-223, -381], bearing: 140, type: 'trajanforum', built: 112, ground: 20,
    p: { w: 100, d: 110, wallH: 15, colH: 10, pd: 12, statue: true, openBack: true } },
  { id: 'ulpia', name: 'Basilica Ulpia', xz: [-278, -446], bearing: 140, type: 'basilica', p: { w: 170, d: 58, h: 30, roof: 'bronze' }, ground: 20, built: 112 },
  { id: 'libwest', name: 'Bibliotheca Ulpia', xz: [-328, -463], bearing: 140, type: 'library', p: { w: 20, d: 27, h: 16, front: 1 }, ground: 20, built: 113 },
  { id: 'libeast', name: 'Bibliotheca Ulpia', xz: [-286, -499], bearing: 140, type: 'library', p: { w: 20, d: 27, h: 16, front: -1 }, ground: 20, built: 113 },
  { id: 'trajancolumn', name: 'Column of Trajan', xz: ll(41.89583, 12.4843), bearing: 140, type: 'column', p: { w: 8, d: 8 }, ground: 20, built: 113 },
  { id: 'divustraianus', name: 'Temple of the Deified Trajan', xz: [-339, -519], bearing: 140, type: 'temple', ground: 20, built: 128,
    p: { w: 36, d: 55, podium: 4, colH: 17, cols: 8, peripteral: true, text: 'DIVO TRAIANO ET DIVAE PLOTINAE', cult: { who: ['seated', 'goddess'], gilt: true, h: 8.4, order: 'columns', tint: 3, panel: 'porfido', floor: 'squares', niches: ['dacian', 'general'] } }, note: 'Position and form are conjectural.' },
  { id: 'markets', name: 'Markets of Trajan', xz: [-165.5, -438], bearing: 230, type: 'markets', p: { w: 120, d: 100, r: 28.5 }, ground: 22, built: 110 },

  // ---------- Capitoline ----------
  { id: 'jupiter', name: 'Temple of Jupiter Optimus Maximus', xz: ll(41.8922, 12.4818), bearing: 160, type: 'capitol', ground: 45, built: 82,
    p: { w: 54, d: 62, podium: 5, colH: 17, cols: 6, peripteral: true, roof: 'bronze' }, note: 'Domitian\'s rebuild, roofed in gilded bronze.' },
  { id: 'juno', name: 'Temple of Juno Moneta', xz: [-410, -230], bearing: 160, type: 'arx', p: { w: 20, d: 32, podium: 4, colH: 10.5, cols: 6, porch: 2, text: 'IVNONI MONETAE', antefix: 'roof', cult: { who: ['goddess'], h: 5, wall: 'painted', panel: 'fresco', floor: 'mosaic' } }, pad: { margin: 0, blend: 2 }, ground: 47, note: 'The precinct and everything round the temple are conjectural.', built: -344 },

  // ---------- Palatine ----------
  { id: 'flavia', name: 'Domus Flavia', xz: Q(-41, 3), bearing: 42, type: 'flavia', ground: 49, built: 92,
    p: { w: 100, d: 120 }, note: 'The state rooms of the imperial palace: throne room, court with a maze fountain, banqueting hall.' },
  { id: 'augustana', name: 'Domus Augustana', xz: Q(43.5, 33), bearing: 42, type: 'augustana', ground: 49, built: 92,
    p: { w: 68, d: 168 }, note: 'The emperor\'s private residence, round two upper courts and one ten metres below.' },
  { id: 'stadium', name: 'Palatine Stadium', xz: Q(109, 59), bearing: 42, type: 'stadium', ground: 40, built: 92, pad: { color: 'grass', margin: 0, blend: 4 },
    p: { w: 52, d: 154 }, note: 'Not a race track but the emperor\'s sunken garden.' },
  { id: 'tiberiana', name: 'Domus Tiberiana', xz: P(-160, -60), bearing: 36, type: 'tiberiana', p: { w: 110, d: 110 }, pad: { margin: 0, blend: 3 }, ground: 49, built: 40, note: 'The oldest palace, carried out over the slope on tall arches. Marcus Aurelius lived here as heir.' },
  { id: 'apollo', name: 'Temple of Apollo Palatinus', xz: [-196, 302], bearing: 216, type: 'temple', p: { w: 24, d: 40, podium: 4, colH: 13, cols: 6, cult: { who: ['matron', 'apollo', 'woman'], sizes: [0.86, 1, 0.86], h: 5.4, order: 'columns', tint: 3, floor: 'cubes', panel: 'giallo', niches: ['caryatid', 'woman'] } }, ground: 48, built: -28 },
  { id: 'victory', name: 'Temple of Victory', xz: [-218, 237], bearing: 204, type: 'temple', p: { w: 17, d: 32, podium: 3.4, colH: 10, cols: 6, roof: 'bronze', cult: { who: ['pallas'], h: 4.4, wall: 'painted', panel: 'fresco', floor: 'mosaic' } }, ground: 46, built: -294, pad: { margin: 2 }, note: 'It held the spoils of Rome\'s victories.' },
  { id: 'magnamater', name: 'Temple of Magna Mater', xz: [-250, 223], bearing: 204, type: 'temple', p: { w: 17, d: 33, podium: 4, colH: 11, cols: 6, cult: { who: ['goddess'], h: 5, wall: 'painted', panel: 'fresco', floor: 'mosaic' } }, ground: 46, built: 3 },

  // ---------- Circus, Caelian, river ----------
  { id: 'circus', name: 'Circus Maximus', xz: [-206.5, 613.4], bearing: 126, type: 'circus', p: { w: 135, d: 620 }, ground: 15, built: 103,
    pad: { w: 146, d: 614, margin: 0, color: 'sand' }, note: 'Trajan\'s rebuild, seating around 150,000.' },
  { id: 'claudius', name: 'Temple of the Deified Claudius', xz: C(0, 0), bearing: 251, type: 'claudius', ground: 50, built: 75, p: { w: 200, d: 178 },
    pad: { w: 172, d: 150, margin: 0, blend: 6, color: 'garden' }, note: 'Its terrace was one of the largest in Rome.' },
  { id: 'hercules', name: 'Temple of Hercules Victor', xz: ll(41.8887, 12.4807), bearing: 90, type: 'tholos', p: { r: 7.4, podium: 1.6, colH: 10.6, w: 15, d: 15, cult: { who: ['hercules'] } }, ground: 10, built: -120 },
  { id: 'portunus', name: 'Temple of Portunus', xz: ll(41.8892, 12.4808), bearing: 20, type: 'temple', p: { w: 10.5, d: 19, podium: 2.5, colH: 8.2, cols: 4, porch: 2, order: 'ionic', cult: { who: ['jupiter'], h: 3.2, wall: 'painted', panel: 'fresco', floor: 'mosaic' } }, ground: 10, built: -80 },
  // the temples between the theatre, the Capitoline and the river, and the one in the Porticus Minucia
  { id: 'medicus', name: 'Temple of Apollo Medicus', xz: [-702, -103], bearing: 180, type: 'temple', p: { w: 21.3, d: 36, podium: 4.6, colH: 13.2, cols: 6, porch: 2, engaged: true, sideStairs: true, noAltar: true, cult: { who: ['apollo'], h: 5, order: 'columns', tint: 4, panel: 'pavon', floor: 'cubes', niches: ['orator', 'woman', 'caryatid'] } }, ground: 10, built: -20, pad: { margin: 3, blend: 6 },
    note: 'Rebuilt by Gaius Sosius. The theatre took the place of its front steps, so two flights climb the sides.' },
  { id: 'bellona', name: 'Temple of Bellona', xz: [-672, -99], bearing: 180, type: 'bellona', p: { w: 17.5, d: 38, podium: 3, colH: 10.6, cols: 6, peripteral: true, noAltar: true, text: 'BELLONAE', cult: { who: ['minerva'], h: 3.8, panel: 'porfido', floor: 'squares' } }, ground: 10, built: -20, pad: { margin: 3, blend: 6 } },
  { id: 'holitorium', name: 'Forum Holitorium', xz: [-651.7, 41.2], bearing: 73.2, type: 'holitorium', p: { w: 47, d: 48 }, ground: 10, built: 17, pad: { margin: 1, blend: 5 },
    note: 'The vegetable market, with the temples of Janus, Juno Sospita and Hope.' },
  { id: 'omobono', name: 'Temples of Fortuna and Mater Matuta', xz: [-556, 93], bearing: 180, type: 'omobono', p: { w: 47, d: 44 }, ground: 10, built: 90, pad: { margin: 1.5, blend: 5 } },
  { id: 'horreum', name: 'Warehouse of the river port', xz: [-632, 152], bearing: 83, type: 'horreum', p: { w: 60, d: 31 }, ground: 10, built: 100, pad: { margin: 1, blend: 5 } },
  { id: 'nymphs', name: 'Porticus Minucia', xz: [-757, -421], bearing: 0, type: 'precinct', p: { w: 84, d: 71, colH: 7.4, gap: 12, double: true, tint: 0, temples: [
    { x: 9, z: -8, w: 26, d: 38, podium: 2.6, colH: 11.4, cols: 8, peripteral: true, cult: { who: ['woman', 'matron', 'woman'], h: 3.4, order: 'columns', tint: 3, panel: 'verde', floor: 'mosaic' } }] }, ground: 12, built: 85, pad: { margin: 1.5 },
    note: 'Its temple is usually called the Temple of the Nymphs; the name is disputed.' },
  { id: 'marcellus', name: 'Theatre of Marcellus', xz: [-714, -27.4], bearing: 230, type: 'marcellus', p: { w: 130, d: 104, cz: 13 }, ground: 10, built: -13,
    note: 'Dedicated by Augustus to his nephew. Room for some 15,000.' },
  { id: 'island', name: 'Tiber Island', xz: I(0, 0), bearing: 124.5, type: 'island', p: { w: 46, d: 196 }, ground: 10.6, built: -62, pad: { margin: 0, blend: 4 },
    note: 'Faced with travertine to look like the ship that brought the god of healing to Rome.' },

  // ---------- Campus Martius ----------
  { id: 'pantheon', name: 'Pantheon', xz: [-920, -788], bearing: 0, type: 'pantheon', p: { w: 64, d: 100 }, ground: 13, built: 126, pad: { margin: 3 },
    note: 'Hadrian\'s temple of all the gods. It kept the name of Agrippa, who built the first one here.' },
  { id: 'nerobaths', name: 'Baths of Nero', xz: [-1072, -872], bearing: 0, type: 'nerobaths', p: { w: 190, d: 120 }, ground: 13, built: 62, pad: { margin: 6 } },
  { id: 'agrippabaths', name: 'Baths of Agrippa', xz: [-920, -601], bearing: 0, type: 'agrippabaths', p: { w: 100, d: 118 }, ground: 13, built: 80, pad: { color: 'garden' },
    note: 'The first great public baths of Rome, rebuilt after the fire of 80.' },
  { id: 'domitian', name: 'Stadium of Domitian', xz: [-1240, -838], bearing: 0, type: 'domitian', p: { w: 108, d: 277 }, ground: 12, built: 86, pad: { margin: 5 },
    note: 'For athletes in the Greek manner. Its outline is the Piazza Navona.' },
  { id: 'odeon', name: 'Odeon of Domitian', xz: [-1205, -585], bearing: 0, type: 'theatre', p: { R: 48, R0: 13, H: 21, tiers: 2, bays: 29, back: 13, stageH: 20, storeys: 4, tints: [4], panels: ['fine', 'giallo', 'fine'], roofed: true, w: 104, d: 104 }, ground: 12, built: 90,
    note: 'A roofed hall for music and recitals.' },
  { id: 'pompey', name: 'Theatre of Pompey', xz: [-1135, -411], bearing: 90, type: 'pompey', p: { w: 156, d: 182 }, ground: 12, built: -55,
    note: 'The first stone theatre in Rome, with a temple of Venus at the top of the seats.' },
  { id: 'argentina', name: 'Republican temples', xz: [-918, -426], bearing: 90, type: 'argentina', p: { w: 112, d: 50 }, ground: 12, built: -101 },
  { id: 'balbus', name: 'Theatre of Balbus', xz: [-790, -333], bearing: 90, type: 'balbus', p: { w: 96, d: 98 }, ground: 12, built: -13 },
  { id: 'saepta', name: 'Saepta Julia', xz: [-804, -668], bearing: 180, type: 'saepta', p: { w: 118, d: 300 }, ground: 13, built: 80, pad: { margin: 3 } },
  { id: 'hadrianeum', name: 'Temple of the Deified Hadrian', xz: [-700, -914], bearing: 90, type: 'precinct', p: { w: 92, d: 104, colH: 8, tint: 3, temples: [{ z: -12, w: 35, d: 57, podium: 4, colH: 14.8, cols: 8, peripteral: true, text: 'DIVO HADRIANO', cult: { who: ['jove'], h: 7, gilt: true, order: 'columns', tint: 3, panel: 'porfido', floor: 'squares' } }] }, ground: 14.5, built: 145, pad: { margin: 3 } },
  { id: 'octavia', name: 'Portico of Octavia', xz: [-757, -171], bearing: 208, type: 'precinct', p: { w: 112, d: 122, colH: 7.6, gap: 14, temples: [
    { x: -21, z: -14, w: 22, d: 42, podium: 2.6, colH: 11, cols: 6, porch: 2, text: 'IOVI STATORI', cult: { who: ['jove'], h: 4.6, order: 'columns', tint: 3, floor: 'squares' } },
    { x: 21, z: -14, w: 22, d: 42, podium: 2.6, colH: 11, cols: 6, porch: 2, text: 'IVNONI REGINAE', cult: { who: ['goddess'], h: 4.6, order: 'columns', tint: 4, floor: 'cubes' } }] }, ground: 11, built: -23, pad: { margin: 3 } },

  { id: 'iseum', name: 'Temple of Isis and Serapis', xz: [-706, -690], bearing: 0, type: 'iseum', p: { w: 64, d: 210 }, ground: 13.5, built: 80, pad: { margin: 3 },
    note: 'The great sanctuary of the Egyptian gods, rebuilt by Domitian.' },
  { id: 'diribitorium', name: 'Diribitorium', xz: [-804, -485], bearing: 180, type: 'diribitorium', p: { w: 112, d: 46 }, ground: 12.5, built: -7, pad: { margin: 3 },
    note: 'Votes were counted here. It lost its roof, the widest in Rome, in the fire of 80.' },
  { id: 'matidia', name: 'Temple of the Deified Matidia', xz: [-828, -930], bearing: 0, type: 'precinct', p: { w: 92, d: 134, colH: 9, tint: 4, depth: 11, double: true, temples: [{ z: -14, w: 31, d: 52, podium: 3.6, colH: 16, cols: 8, porch: 2, text: 'DIVAE MATIDIAE SOCRVI', cult: { who: ['pax'], h: 6, order: 'columns', tint: 4, panel: 'verde', floor: 'squares', niches: ['woman', 'priest'] } }] }, ground: 13.5, built: 119, pad: { margin: 3 },
    note: 'Built by Hadrian for his mother-in-law.' },
  { id: 'archclaudius', name: 'Arch of Claudius', xz: [-582, -917.5], bearing: 164, type: 'arch', p: { w: 14, d: 6.4, h: 13.6 }, ground: 14.8, built: 51, pad: { margin: 2 },
    note: 'An arch of the Aqua Virgo, made into a monument to the conquest of Britain.' },
  { id: 'flaminius', name: 'Circus Flaminius', xz: [-935.8, -157], bearing: 230, type: 'flaminius', p: { w: 206, d: 52 }, ground: 11, built: -221, pad: { margin: 2 },
    note: 'Once a racing ground, long since a paved square for markets and assemblies.' },
  { id: 'musarum', name: 'Temple of Hercules of the Muses', xz: [-887.6, -221], bearing: 230, type: 'musarum', p: { w: 88, d: 94 }, ground: 11, built: -187, pad: { margin: 2 } },
  { id: 'neptune', name: 'Temple of Neptune', xz: [-1004.8, -164.5], bearing: 50, type: 'temple', p: { w: 17, d: 31, podium: 2.6, colH: 9.6, cols: 6, porch: 2, text: 'NEPTVNO', cult: { who: ['jove'], h: 3.8, order: 'columns', tint: 4, floor: 'mosaic' } }, ground: 11, built: -122, pad: { margin: 3 } },
  { id: 'castorcircus', name: 'Temple of Castor and Pollux', xz: [-980.3, -135.4], bearing: 50, type: 'temple', p: { w: 15, d: 27, podium: 2.2, colH: 8.6, cols: 6, porch: 2, cult: { who: ['castor', 'castor'], h: 3, wall: 'painted', floor: 'cubes' } }, ground: 11, built: -100, pad: { margin: 3 } },
  { id: 'marscircus', name: 'Temple of Mars', xz: [-1020.7, -258.1], bearing: 140, type: 'temple', p: { w: 20, d: 36, podium: 2.8, colH: 11, cols: 6, porch: 2, text: 'MARTI', cult: { who: ['general'], h: 4.4, gilt: true, order: 'columns', tint: 3, floor: 'squares' } }, ground: 11, built: -132, pad: { margin: 3 } },
  // ---------- towards the Mausoleum ----------
  { id: 'ustrinum', name: 'Burning Ground of the Antonines', xz: [-800, -1126], bearing: 180, type: 'ustrinum', p: { w: 32, d: 32 }, ground: 14.5, built: 161, note: 'Where Antoninus Pius was cremated.' },
  { id: 'ustrinum1', name: 'Burning Ground of Augustus', xz: [-838, -1640], bearing: 200, type: 'ustrinum', p: { w: 32, d: 32, round: true }, ground: 14, built: 14, pad: { margin: 2 } },
  { id: 'columnsite', name: 'Site of the Column of Marcus Aurelius', xz: [-656, -1044], bearing: 107, type: 'columnsite', p: { w: 32, d: 32 }, ground: 15.5, built: 180, pad: { color: 'sand', margin: 2 }, note: 'The column was finished by 193; how far the work had got in 180 is not known.' },
  // ---------- the outer city ----------
  { id: 'hadrian', name: 'Mausoleum of Hadrian', xz: [-1798, -1288], bearing: 173.7, type: 'hadrian', p: { w: 106, d: 106 }, ground: 12, built: 139, pad: { margin: 3, blend: 18 }, note: 'Finished by Antoninus Pius. Marcus Aurelius was buried here in 180.' },
  { id: 'vatican', name: 'Obelisk of Caligula\'s Circus', xz: [-2776, -1166], bearing: 180, type: 'vatican', p: { w: 30, d: 9 }, ground: 40, built: 40, pad: { blend: 25 } },
  { id: 'praetoria', name: 'Castra Praetoria', xz: [1590, -1700], bearing: 250, type: 'praetoria', p: { w: 400, d: 380 }, ground: 57, built: 23, pad: { margin: 3, blend: 45, color: 'sand' }, note: 'The camp of the emperor\'s guard.' },
  { id: 'pyramid', name: 'Pyramid of Gaius Cestius', xz: [-592, 1672], bearing: 110, type: 'pyramid', p: { w: 38, d: 38 }, ground: 16, built: -12, pad: { margin: 1, blend: 14 } },
  { id: 'galbae', name: 'Horrea Galbae', xz: [-1012, 1387], bearing: 304, type: 'galbae', p: { w: 200, d: 155 }, ground: 14.5, built: -60, pad: { margin: 3, blend: 16 } },
  { id: 'emporium', name: 'Porticus Aemilia', xz: [-1041, 1206], bearing: 304, type: 'emporium', p: { w: 340, d: 60 }, ground: 12, built: -174, pad: { margin: 5, blend: 16 } },
  { id: 'portamaggiore', name: 'Arch of the Aqua Claudia', xz: [2237, 0], bearing: 290, type: 'portamaggiore', p: { w: 34, d: 10 }, ground: 43, built: 52, pad: { margin: 6, blend: 30 }, note: 'Two aqueducts over two roads; it became a city gate only later.' },
  { id: 'eurysaces', name: 'Tomb of the Baker Eurysaces', xz: [2322, 32], bearing: 290, type: 'eurysaces', p: { w: 8, d: 8 }, ground: 43, built: -25, pad: { margin: 2, blend: 20 } },
  { id: 'lamiani', name: 'Horti Lamiani', xz: [1420, -200], bearing: 25, type: 'hortus', p: { w: 80, d: 150 }, ground: 51, built: 20, pad: { margin: 6, blend: 30, color: 'garden' } },
  { id: 'lateran', name: 'Horti of Domitia Lucilla', xz: [1330, 700], bearing: 330, type: 'hortus', p: { w: 80, d: 150 }, ground: 41, built: 120, pad: { margin: 6, blend: 30, color: 'garden' }, note: 'The house of Marcus Aurelius\'s mother, where he grew up.' },
  { id: 'caesaris', name: 'Horti Caesaris', xz: [-1560, 500], bearing: 100, type: 'hortus', p: { w: 80, d: 150 }, ground: 14, built: -44, pad: { margin: 6, blend: 30, color: 'garden' }, note: 'Julius Caesar left these gardens to the people.' },
  { id: 'antonine', name: 'Column of Antoninus Pius', xz: [-796, -1077], bearing: 0, type: 'antonine', p: { w: 10, d: 10 }, ground: 14.5, built: 161 },
  { id: 'solarium', name: 'Sundial of Augustus', xz: [-771, -1218], bearing: 0, type: 'solarium', p: { w: 26, d: 84 }, ground: 14, built: -10, pad: { margin: 3 },
    note: 'The shadow of the obelisk showed the time of year at noon.' },
  { id: 'arapacis', name: 'Altar of Augustan Peace', xz: [-771, -1299], bearing: 270, type: 'arapacis', p: { w: 14, d: 17 }, ground: 14, built: -9, pad: { margin: 5 } },
  { id: 'mausoleum', name: 'Mausoleum of Augustus', xz: [-962, -1622], bearing: 180, type: 'mausoleum', p: { w: 92, d: 112 }, ground: 13.5, built: -28, pad: { margin: 4 },
    note: 'Augustus and most of his family lie here.' },

  // ---------- Not yet built in 180: kept so the year can be changed later ----------
  { id: 'archseverus', name: 'Arch of Septimius Severus', xz: F(75, 14), bearing: 115, type: 'arch', p: { w: 23, d: 11, h: 21 }, ground: 14, built: 203 },
  { id: 'archconstantine', name: 'Arch of Constantine', xz: [225, 200], bearing: 18, type: 'arch', p: { w: 25.7, d: 7.4, h: 21 }, ground: 22, built: 315 },
  { id: 'maxentius', name: 'Basilica of Maxentius', xz: [25, -33], bearing: 205, type: 'basilica', p: { w: 100, d: 65, h: 35 }, built: 312 },
];

// Open paved areas that are not buildings.
export const ZONES = [
  { id: 'forumvalley', name: 'Forum Romanum', xz: F(-25, 0), bearing: 295, w: 150, d: 330, flatten: false, color: 'paved' },
  { id: 'areacapitolina', name: 'Area Capitolina', xz: J(4, 21), bearing: 160, w: 108, d: 118, ground: 45, color: 'paved', blend: 10, bare: true },
  { id: 'capitolback', name: 'Area Capitolina', xz: J(4, -30), bearing: 160, w: 126, d: 34, ground: 45, color: 'paved', blend: 8, bare: true },
  { id: 'capitolgate', name: 'Area Capitolina', xz: J(68, 49.4), bearing: 160, w: 24, d: 22, ground: 45, color: 'paved', blend: 14, bare: true },
  { id: 'centusgradus', name: 'Centus Gradus', xz: J(-44, 124), bearing: 160, w: 12, d: 70, flatten: false, color: 'grass', bare: true },
  { id: 'centusfoot', name: 'Centus Gradus', xz: J(-44, 163), bearing: 160, w: 16, d: 17, ground: 10.1, color: 'paved', blend: 8, bare: true },
  { id: 'tiberianayard', name: 'Domus Tiberiana', xz: P(-137, 6), bearing: 36, w: 78, d: 22, ground: 49, color: 'paved', blend: 4 },
  { id: 'tiberianastair', name: 'Domus Tiberiana', xz: P(-224.5, -100.5), bearing: 36, w: 9, d: 27, ground: 40.4, color: 'grass', blend: 3, bare: true, late: true },
  { id: 'tiberianagallery', name: 'Domus Tiberiana', xz: P(-178, -144), bearing: 36, w: 20, d: 11, ground: 40.7, color: 'paved', blend: 4, bare: true, late: true },
  { id: 'areapalatina', name: 'Area Palatina', xz: Q(-36, -77), bearing: 42, w: 112, d: 42, ground: 49, color: 'paved' },
  { id: 'boarium', name: 'Forum Boarium', xz: [-537, 343], bearing: 0, w: 40, d: 54, ground: 9.8, color: 'paved', blend: 6, bare: true },
  { id: 'boarium2', name: 'Forum Boarium', xz: [-592, 284], bearing: 0, w: 32, d: 30, ground: 9.8, color: 'paved', blend: 6, bare: true },
  { id: 'campus', name: 'Park of the Mausoleum', xz: [-945, -1455], bearing: 347.4, w: 356, d: 640, flatten: false, color: 'garden', bare: true, trees: true },
  { id: 'mausoleumwalk', name: 'Walk of the Mausoleum', xz: [-947.5, -1355], bearing: 355.9, w: 9, d: 424, flatten: false, color: 'paved', bare: true },
  { id: 'mausoleumwalk2', name: 'Walk of the Mausoleum', xz: [-874, -1557], bearing: 85, w: 7, d: 180, flatten: false, color: 'paved', bare: true },
  { id: 'solariumwalk', name: 'Sundial of Augustus', xz: [-719.5, -1218], bearing: 90, w: 6, d: 75, flatten: false, color: 'paved', bare: true },
  { id: 'paciswalk', name: 'Altar of Augustan Peace', xz: [-734, -1299], bearing: 90, w: 7, d: 62, flatten: false, color: 'paved', bare: true },
  { id: 'vaticanus', name: 'Ager Vaticanus', xz: [-1362, -1470], bearing: 0, w: 330, d: 590, flatten: false, color: 'garden', bare: true, trees: true },
  { id: 'pantheonsquare', name: 'Pantheon', xz: [-920, -885], bearing: 0, w: 80, d: 116, ground: 13, color: 'paved', bare: true },
  { id: 'argiletumend', name: 'Argiletum', xz: [-134, -150], bearing: 230, w: 112, d: 44, flatten: false, color: 'paved', bare: true },
  { id: 'peacelawn', name: 'Temple of Peace', xz: [-46.9, -166], bearing: 320, w: 97, d: 69, flatten: false, color: 'grass', bare: true, late: true },
  { id: 'pompeyportico', name: 'Portico of Pompey', xz: [-1022, -411], bearing: 90, w: 138, d: 166, ground: 12, color: 'garden', bare: true, late: true },
  // the fountain houses in the garden wall of the Baths of Trajan stand out into the street
  { id: 'bathsfount', name: 'Baths of Trajan', xz: [625.3, -273.1], bearing: 32.7, w: 28, d: 16, ground: 48, color: 'paved', blend: 3, bare: true },
  { id: 'bathsfount2', name: 'Baths of Trajan', xz: [825.5, -144.5], bearing: 32.7, w: 28, d: 16, ground: 48, color: 'paved', blend: 3, bare: true },
  { id: 'bathsfront', name: 'Baths of Trajan', xz: [725.7, -209.2], bearing: 32.7, w: 312, d: 14, flatten: false, color: 'paved', bare: true, late: true }, // the street before the garden wall
  // dug out for the furnace passages under the baths' yards
  { id: 'furnace', name: 'Baths of Trajan', xz: [557.5, -102.7], bearing: 32.7, w: 13.2, d: 39, ground: 42.7, color: 'paved', blend: 0.6, bare: true, late: true },
  { id: 'furnace2', name: 'Baths of Trajan', xz: [698.8, -11.9], bearing: 32.7, w: 13.2, d: 39, ground: 42.7, color: 'paved', blend: 0.6, bare: true, late: true },
  // the terrace of the citadel, and the foot of its stair cut back to the level of the square
  { id: 'arx', name: 'Arx', xz: A(-14.5, -4), bearing: 160, w: 59, d: 60, ground: 46.95, color: 'paved', blend: 2, bare: true, late: true },
  { id: 'gradusmonetae', name: 'Gradus Monetae', xz: A(-1.5, 36), bearing: 160, w: 33, d: 20, ground: 38.48, color: 'paved', blend: 6, bare: true, late: true },
  // the square between the two summits behind the Tabularium, and the landings at the ends of its gallery
  { id: 'asylum', name: 'Asylum', xz: F(178, 2), bearing: 115, w: 88, d: 32, ground: 38.48, color: 'paved', blend: 16 },
  { id: 'tabularback', name: 'Tabularium', xz: F(164, 5), bearing: 115, w: 74, d: 24, ground: 38, color: 'paved', bare: true },
  { id: 'bank', name: 'Tabularium', xz: F(134, 56), bearing: 115, w: 30, d: 34, flatten: false, color: 'grass', bare: true },
  { id: 'bank2', name: 'Tabularium', xz: F(134, -46), bearing: 115, w: 30, d: 34, flatten: false, color: 'grass', bare: true },
  { id: 'galleryend', name: 'Tabularium', xz: F(138.4, 58), bearing: 115, w: 16, d: 7, ground: 28.5, color: 'paved', bare: true },
  { id: 'galleryend2', name: 'Tabularium', xz: F(138.4, -48), bearing: 115, w: 16, d: 7, ground: 28.5, color: 'paved', bare: true },
  // the palace level round the sunken garden; `late`: cut in after the buildings' own plots
  { id: 'stadiumrim', name: 'Palatine Stadium', xz: Q(119, 49), bearing: 42, w: 90, d: 160, ground: 49, color: 'grass', blend: 14, bare: true },
  // the lower court of the Domus Augustana, the garden court above it, and the stair of the Baths of Titus
  { id: 'augustanapit', name: 'Domus Augustana', xz: Q(43.5, 80.25), bearing: 42, w: 50, d: 56.5, ground: 39, color: 'paved', blend: 3, bare: true, late: true },
  { id: 'augustanagarden', name: 'Domus Augustana', xz: Q(43.5, -9), bearing: 42, w: 41, d: 35, flatten: false, color: 'garden', bare: true, late: true },
  { id: 'bathstitusback', name: 'Baths of Titus', xz: [468.8, -61.5], bearing: 198, w: 113, d: 46, ground: 40, color: 'paved', blend: 6, bare: true, late: true },
  { id: 'gradustiti', name: 'Baths of Titus', xz: [432, 51.7], bearing: 198, w: 23, d: 34, ground: 22, color: 'paved', blend: 3, bare: true, late: true },
  { id: 'stadiumcurve', name: 'Palatine Stadium', xz: Q(109, 134), bearing: 42, w: 50, d: 20, ellipse: true, ground: 40, color: 'grass', blend: 4, bare: true, late: true },
  { id: 'stadiumexedra', name: 'Palatine Stadium', xz: Q(138.5, 60.55), bearing: 42, w: 13, d: 23, ground: 40, color: 'grass', blend: 3, bare: true, late: true },
  // the streets at the foot of the terrace of Claudius
  { id: 'claudiumcorner', name: 'Temple of the Deified Claudius', xz: C(-52, 38), bearing: 251, w: 165, d: 195, ground: 29, color: 'paved', blend: 40 },
  { id: 'claudiumsouth', name: 'Temple of the Deified Claudius', xz: C(101.5, 0), bearing: 251, w: 21, d: 178, ground: 45, color: 'paved', bare: true },
  { id: 'claudiumeastend', name: 'Temple of the Deified Claudius', xz: C(106, -95.5), bearing: 251, w: 34, d: 31, ground: 41, color: 'paved', bare: true },
  { id: 'claudiumeast', name: 'Temple of the Deified Claudius', xz: C(0, -95.5), bearing: 251, w: 200, d: 31, ground: 36, color: 'paved', bare: true },
  { id: 'claudiumnorth', name: 'Temple of the Deified Claudius', xz: C(-104, 0), bearing: 251, w: 26, d: 178, ground: 30, color: 'paved', bare: true },
  { id: 'claudiumwest', name: 'Temple of the Deified Claudius', xz: C(0, 93), bearing: 251, w: 200, d: 26, ground: 33, color: 'paved', bare: true },
  { id: 'claudiumnorthstair', name: 'Temple of the Deified Claudius', xz: C(-122, 0), bearing: 251, w: 64, d: 44, ground: 30, color: 'paved', bare: true },
  { id: 'claudiumweststair', name: 'Temple of the Deified Claudius', xz: C(0, 110), bearing: 251, w: 48, d: 60, ground: 33, color: 'paved', bare: true },
];

// [x, z, plateau length, plateau width, bearing of long axis, height, falloff, no housing?]
export const HILLS = [
  { name: 'Palatine', x: -80, z: 320, ra: 230, rb: 165, bearing: 126, h: 49, fall: 80, noHousing: true },
  { name: 'Capitolium', x: -514, z: -78, ra: 90, rb: 80, bearing: 0, h: 45, fall: 70, noHousing: true },
  { name: 'Asylum', x: -456, z: -155, ra: 60, rb: 60, bearing: 0, h: 36, fall: 60, noHousing: true },
  { name: 'Arx', x: -410, z: -230, ra: 55, rb: 50, bearing: 0, h: 47, fall: 60, noHousing: true },
  { name: 'Velia', x: 108, z: 33, ra: 110, rb: 80, bearing: 108, h: 31, fall: 100 },
  { name: 'Oppian', x: 700, z: -140, ra: 260, rb: 160, bearing: 90, h: 50, fall: 170 },
  { name: 'Caelian', x: 560, z: 545, ra: 150, rb: 165, bearing: 90, h: 46, fall: 140 },
  { name: 'Quirinal', x: 40, z: -650, ra: 200, rb: 120, bearing: 90, h: 48, fall: 150 },
  { name: 'Quirinal spur', x: -90, z: -520, ra: 90, rb: 60, bearing: 90, h: 40, fall: 80 },
  { name: 'Viminal', x: 520, z: -620, ra: 250, rb: 140, bearing: 90, h: 45, fall: 150 },
  { name: 'Pincian', x: -330, z: -1590, ra: 330, rb: 150, bearing: 345, h: 50, fall: 120, noHousing: true },
  { name: 'Horti Sallustiani', x: 360, z: -1450, ra: 520, rb: 230, bearing: 90, h: 46, fall: 140, noHousing: true },
  { name: 'Aventine', x: -410, z: 808, ra: 260, rb: 150, bearing: 126, h: 44, fall: 60 },
];

// Valley-floor heights the ground is interpolated between: [x, z, metres above sea level].
export const LEVELS = [
  [-224, -100, 14], [350, 143, 22], [-206.5, 613.4, 15], [-420, 150, 10], [-620, 280, 9], [-180, -320, 18],
  [-280, -450, 20], [250, -380, 24], [200, 400, 20], [-700, -300, 11], [-760, 650, 8], [850, 200, 30],
  [100, 900, 20], [-300, -700, 22], [800, -600, 35], [-800, 950, 9], [150, 800, 17],
  [-950, -800, 13], [-1250, -800, 12], [-640, -960, 15], [-1150, -380, 12], [-1420, -520, 11], [-850, -160, 11], [-856, 108, 10], [-1000, 330, 11], [-1300, 280, 13], [-1150, 700, 14],
  [-960, -1450, 13.5], [-1000, -1740, 14], [-760, -1400, 14.5], [-560, -1250, 20], [-1350, -1450, 13], [0, -1200, 30],
];

// Main streets, each a line of points [x, z] or, where the ground is cut and banked to carry the street, [x, z, height].
// `walk`: a paved footpath, with no kerbs. Every one starts and ends at a square, a gate, a bridge, another street or
// the edge of the modelled city. The Via Sacra, Clivus
// Capitolinus, Clivus Palatinus, Nova Via, Vicus Tuscus and Clivus Scauri follow their surviving paving, and the Argiletum, Via Lata, Via
// Labicana, Via Aurelia and the valley streets the modern streets on their line (OpenStreetMap); buildings here push a few 10-20 m aside.
// The other courses are guesses.
export const ROADS = [
  { name: 'Via Sacra', w: 8, pts: [[-128, -59.6], [-92, -43]] },
  { name: 'Via Sacra', w: 8, pts: [[-92, -43, 15], [...F(-190, 12), 19], [0, 25, 24], [41, 77, 30], [48, 87, 30], [100, 116, 30], [140, 137, 28], [204, 157, 22], [210, 158, 22]] },
  { name: 'Vicus Tuscus', w: 6, pts: [[-205, -55], [-226, -2]] },
  { name: 'Vicus Tuscus', w: 6, pts: [[-226, -2, 14], [-234, 12, 13.8], [-266, 42, 13.8], [-309, 119, 16], [-347, 199, 15.5], [-400, 262, 11.5], [-452, 314, 10.5]] },
  { name: 'Vicus Iugarius', w: 5, pts: [[-305, -102, 14.5], [-310, -88, 14.4], [-316.5, -74, 14], [-326, -62, 13.4], [-363, -16, 12.2], [-417, 56, 10.6], [-489, 101, 10.2], [-510, 114, 10], [-532, 121.5, 10], [-575, 126, 10], [-611, 131, 10]] },
  { name: 'Street behind the Basilica Julia', w: 5, pts: [[-341, -44], [-313, -33], [-262, -15], [-226, -2]] },
  { name: 'Clivus Capitolinus', w: 6, pts: [[-292, -126], [-299, -128], [-309, -125], [-318, -122.3], [-330, -121.7]] },
  { name: 'Clivus Capitolinus', w: 6, pts: [[-330, -121.7, 15], [-336, -112, 17], [-345, -99, 20.4], [-364, -81, 26.5], [-386, -61, 34.5], [-397, -53, 38], [-411, -57, 41.8], [-421, -59, 45], [...J(66, 49.4), 45]] },
  { name: 'Clivus Capitolinus', w: 5, pts: [[-420, -60, 45], [-428, -100, 42], [-414, -146, 38.5]] },
  { name: 'Clivus Argentarius', w: 6, pts: [[-424, -372, 17.5], [-388, -338, 18.5], [-340, -297, 18.5], [-297, -248, 17.3], [-258, -210, 17]] },
  { name: 'Argiletum', w: 6, pts: [[-49, -241], [-14, -255], [54, -278], [114, -293], [151, -309], [234, -339], [289, -356], [386, -376]] }, // further up it is the Clivus Suburanus
  // the streets of the Subura: from the marble plan, Lanciani's survey and the streets of today. Between the house fronts they are 3.2 m wider than `w`.
  { name: 'Clivus Suburanus', w: 6.3, pts: [[386, -376, 28], [442, -372, 32], [498, -368, 36.3], [536, -361.5, 39.2], [575, -355, 41.8], [616, -357.5, 43.5], [658, -360, 44.2], [700, -373.3, 43.2], [765, -394, 40.8], [802, -422, 38.7], [850, -444, 36.9], [903, -468, 35.4], [964, -491, 34.6], [997, -488, 34.4]] },
  { name: 'Vicus Patricius', w: 3.8, pts: [[412, -374.5, 29.9], [416, -387, 31.4], [447, -442, 38.4], [467, -474, 41.8], [520, -553.5, 44.5], [567, -624, 44.7], [616, -700, 44], [645, -744, 44], [663, -772, 42.9]] },
  { name: 'Vicus Sabuci', w: 4.8, pts: [[594.9, -311, 48], [635, -286.4, 48], [679.5, -248.3, 48], [714.6, -221.6, 48], [748, -228, 48], [795, -249, 48.6], [831, -272, 49], [862, -273, 48.6], [892, -303, 45.6], [939, -341, 40], [981, -388, 35.6], [998, -407.3, 34.9]] },
  { name: 'Subura', w: 2.8, pts: [[641.4, -312.5], [662.7, -332.2], [690, -367]] },
  { name: 'Subura', w: 2.8, pts: [[679, -367], [681.2, -376.2], [646, -426.3], [612, -478], [572, -540], [536, -578]] },
  { name: 'Subura', w: 2.8, pts: [[962, -490], [958.4, -477.8], [979.5, -453.2], [997, -439.8]] },
  { name: 'Subura', w: 2.8, pts: [[822, -431], [838, -408], [872, -362], [907, -316]] },
  { name: 'Clivus Palatinus', w: 6, pts: [[46, 97, 30], [38, 106, 30.6], [24, 122, 33], [8, 160, 37.5], [...P(20, -100), 48.8], [...P(5, -84), 49]] },
  { name: 'Nova Via', w: 4.5, pts: [[24, 122, 33], [-20, 92, 28], [-70, 76, 22], [-160, 31, 15.5], [-200, 16, 14], [-226, -2, 14]] },
  { name: 'Clivus Victoriae', w: 4.5, pts: [[...P(-172, -148), 40.7], [...P(-140, -157), 44], [...P(-97, -157), 48], [...P(-95, -108), 49], [...P(-62, -84), 49]] },
  { name: 'Via ad Circum', w: 7, pts: [[-452, 314, 10.5], [-350, 390, 13.5], [-250, 462, 18], [-150, 535, 18.5], [-50, 607, 16.5], [72, 687, 18], [108, 692, 18]] },
  { name: 'Valley road', w: 9, pts: [[221, 172, 22], [208, 320, 21], [184, 407, 21], [132.5, 577, 20], [108, 692, 18]] },
  { name: 'Via Appia', w: 9, pts: [[108, 692], [139, 780], [181, 872], [229, 923], [303, 1000]] },
  { name: 'Steps to the Baths of Trajan', w: 5, walk: true, pts: [[641.7, 36.4, 48], [637.9, 42.3, 47.8], [606, 112, 25.7], [602, 116, 25.2]] },
  { name: 'Clivus Scauri', w: 6, pts: [[136, 563.5, 20], [221, 560.5, 21], [293, 571, 25], [331, 578, 29]] },
  { name: 'Via Labicana', w: 8, pts: [[480, 122, 22.3], [526, 97, 23.5], [600, 116, 25], [655, 132, 27.5], [741, 154, 31.5], [861, 190, 31.5], [980, 221, 32], [1000, 226, 32]] },
  { name: 'Via Lata', w: 9, pts: [[-424, -372], [-481, -575], [-572, -876], [-594, -957], [-658, -1150]] },
  { name: 'Via Flaminia', w: 9, pts: [[-658, -1150], [-700, -1282], [-771, -1508], [-843, -1750]] },
  { name: 'Walk of the Mausoleum', w: 7, pts: [[-933, -1150], [-932, -1100], [-926, -936]] },
  { name: 'Street of the Porta Trigemina', w: 7, pts: [[-673, 563], [-705, 620], [-748, 680], [-805, 740], [-848, 800], [-893, 860], [-918, 930], [-925, 1000]] },
  { name: 'Vicus Longus', w: 6, pts: [[151, -309, 23.5], [195, -389, 27], [240, -470, 33.5], [265, -555, 40], [290, -640, 45.3]] }, // cut and banked to climb evenly
  { name: 'Vicus Longus', w: 6, pts: [[290, -640], [430, -830], [640, -1080], [820, -1300], [950, -1500], [1000, -1604]] },
  { name: 'Vicus Piscinae Publicae', w: 7, pts: [[108, 692], [86, 800], [70, 831], [-5, 875], [-47, 955], [-96, 1000]] },
  { name: 'Via Recta', w: 7, pts: [[-1501, -960], [-1300, -990], [-1150, -1020], [-1000, -1030], [-880, -1020], [-720, -1086], [-643, -1100]] },
  { name: 'Vicus Aemilianus', w: 6, pts: [[-640, -160], [-690, -300], [-655, -470], [-655, -806], [-552, -811]] },
  { name: 'River road', w: 8, pts: [[-640, -160, 11.5], [-632, -92, 11], [-606, -40, 10], [-606, 0, 10], [-618, 60, 10], [-602, 190, 10], [-572, 232, 10], [-566, 300, 9.5], [-562, 375, 9.5], [-520, 384, 10]] },
  { name: 'Forum Boarium', w: 7, pts: [[-452, 314], [-478, 320], [-566, 447], [-600, 485], [-673, 563]] },
  { name: 'Forum Boarium', w: 7, pts: [[-650.1, 225.1], [-630, 208], [-601, 192]] }, // from the Pons Aemilius
  { name: 'Forum Boarium', w: 7, pts: [[-640, 338], [-564, 342]] }, // to the wharf
  { name: 'Porticus Octavia', w: 6, pts: [[-890, -66], [-812, -42], [-785.5, 21.3]] }, // from the Circus Flaminius to the island bridge
  { name: 'Porta Carmentalis', w: 6, pts: [[-785.5, 21.3], [-735, 60], [-680, 70], [-618, 85]] },
  { name: 'Via Tecta', w: 6, pts: [[-1354, -122], [-1240, -200], [-1060, -250], [-1026, -230]] }, // from the Pons Agrippae
  { name: 'Via Aurelia', w: 8, pts: [[-797, 259], [-880, 251], [-972, 243], [-1143, 226], [-1305, 211], [-1403, 201], [-1501, 192]] },
  { name: 'Via Aurelia', w: 6, pts: [[-895.1, 198.3], [-902, 222], [-907, 248.5]] }, // from the Pons Cestius
  { name: 'Via Campana', w: 7, pts: [[-815, 481], [-885, 520], [-960, 640], [-1010, 740], [-1100, 840], [-1200, 935], [-1265, 1000]] },
  { name: 'Via Campana', w: 7, pts: [[-885, 520], [-880, 251]] },
  // footpaths over the lawns of the Palatine and beside the Via Flaminia
  { name: 'Area Palatina', w: 5, walk: true, pts: [P(-103, -69), Q(-88, -74)] },
  { name: 'Area Palatina', w: 5, walk: true, pts: [P(-103, -69), P(-103, -2), P(-108, 6)] },
  { name: 'Area Palatina', w: 5, walk: true, pts: [P(-136, 14), P(-125, 45), P(-125, 84), P(-104, 84)] },
  { name: 'Area Palatina', w: 5, walk: true, pts: [[...P(-125, 80), 47.6], [...P(-160, 66), 46.6], [...P(-194, 48), 46]] },
  { name: 'Area Palatina', w: 5, walk: true, pts: [Q(14, -71), Q(109, -71), Q(109, -26)] },
  { name: 'Horologium', w: 6, walk: true, pts: [[-753, -1218, 14.2], [-715, -1218, 17], [-680, -1218, 17.9]] },
];

// Channels of the Tiber: the bed (4.5 m above sea level, the water stands at 6.6) reaches `w` metres
// either side of the line, and the bank climbs over the next `b`.
// The line follows the present river (OpenStreetMap), which has kept its bed here; the banks are older than its walls.
const FORK = [-1040, 44], MEET = [-716, 246];
export const RIVER = [
  { w: 40, b: 14, pts: [[-1190, -1850], [-1133, -1702], [-1129, -1541], [-1164, -1442], [-1247, -1321], [-1321, -1265], [-1478, -1202], [-1639, -1171]] },
  { w: 40, b: 14, pts: [[-1640, -330], [-1572, -245], [-1465, -139], [-1411, -88], [-1384, -51], [-1340, -10], [-1288, 16], [-1200, 34], FORK, [-980, 38]] },
  { w: 22, b: 10, pts: [FORK, [-1000, 18], [-964, 5], [-925, 3], I(51, -107), I(56, -70), I(56, 30), I(49, 90), I(38, 130), [-692, 192], [-692, 246], MEET] },
  { w: 30, b: 10, pts: [FORK, [-990, 80], I(-48, -118), I(-60, -80), I(-66, -30), I(-66, 20), I(-62, 65), I(-50, 110), I(-28, 150), MEET] },
  { w: 46, b: 14, pts: [MEET, [-700, 320], [-695, 406], [-705, 455], [-801, 620], [-943, 795], [-1055, 901], [-1247, 1079]] },
];

export const BOUNDS = { minX: -1501, maxX: 1000, minZ: -1750, maxZ: 1000 };

// Things that run across the country instead of standing on a plot of their own. Builders get the
// world frame, with heights above sea level.
const AQUA = [[1000, 668], [800, 684], [638, 655], [545, 668], [430, 664], [330, 634], [166, 544], [104, 470]];
const VIRGO = [[-420, -1010], [-567, -925.5], [-598, -908.5], [-632, -860], [-752, -842]];
const FABRICIUS = { a: [-832.7, 75.1], b: [-785.5, 21.3], w: 5.6 }, CESTIUS = { a: [-872, 122.8], b: [-895.1, 198.3], w: 5.8 };
const AEMILIUS = { a: [-650.1, 225.1], b: [-797, 259], w: 8.8 }, AGRIPPAE = { a: [-1354, -122], b: [-1470, -46], w: 7.6 }, SUBLICIUS = { a: [-673, 563], b: [-815, 481], w: 6 };
export const CLAUDIA_EAST = [[2870, -110], [2500, -80], [2300, -42], [2243.5, -18]];
export const CLAUDIA = [[2231, 16.8], [2060, 270], [1725.7, 558.6], [1320, 655], [1000, 668]];
export const OLDWALL = [[1016, -1481], [1060, -1200], [1085, -900], [1105, -640], [1110, -520]]; // along the bank on the Esquiline
export const WORKS = [
  { name: 'Aqua Claudia', type: 'aqueduct', p: { route: AQUA, y0: 63.5, y1: 56 } },
  { name: 'Aqua Virgo', type: 'aqueduct', p: { route: VIRGO, y0: 27.6, y1: 26.8, mat: 'peperino', dolabella: -1 } },
  { name: 'Aqua Claudia outside the centre', type: 'aqueduct', p: { route: CLAUDIA_EAST, y0: 68.4, y1: 67, dolabella: -1, tank: false } },
  { name: 'Aqua Claudia across the Esquiline', type: 'aqueduct', p: { route: CLAUDIA, y0: 66.8, y1: 63.7, dolabella: -1, tank: false } },
  { name: 'Wall of the Republic', type: 'oldwall', p: { pts: OLDWALL } },
  { name: 'Pons Aelius', type: 'bridge', p: { a: [-1783, -1089], b: [-1797, -1223], w: 10, crown: 15.4, spans: [[19, 8, 3], [43.5, 18.4], [67.5, 18.4], [91.5, 18.4], [116, 8, 3]], spring: 7.2, rise: 6.4 } },
  { name: 'Pons Fabricius', type: 'bridge', p: { ...FABRICIUS, from: 10.9, crown: 14.6, spans: [[23, 24.5], [52, 24.5]], spring: 5.6, rise: 7.3, flood: [37.5], text: 'L FABRICIVS C F CVR VIAR FACIVNDVM COERAVIT', herms: true } },
  { name: 'Pons Cestius', type: 'bridge', p: { ...CESTIUS, from: 10.9, crown: 14.4, spans: [[24, 5.8, 3], [41, 23.7], [58, 5.8, 3]], spring: 5.8, rise: 7 } },
  { name: 'Pons Aemilius', type: 'bridge', p: { ...AEMILIUS, crown: 14.8, spans: [0, 1, 2, 3, 4, 5].map((i) => [23.6 + i * 21.6, 16.4]), spring: 6, rise: 6.9, flood: [0, 1, 2, 3, 4].map((i) => 34.4 + i * 21.6) } },
  { name: 'Pons Agrippae', type: 'bridge', p: { ...AGRIPPAE, crown: 15, spans: [0, 1, 2, 3].map((i) => [28 + i * 27, 21.5]), spring: 5.8, rise: 7.4 } },
  { name: 'Pons Sublicius', type: 'bridge', p: { ...SUBLICIUS, crown: 13.6, timber: true } },
  { name: 'Forum Boarium', type: 'boarium', p: {} },
  { name: 'Portus Tiberinus', type: 'quay', p: { z0: 4, z1: 700, drain: 300, ships: [130, 262, 326, 402, 446, 478, 610, 652] } },
];
// the ground they cross is kept clear of houses, and carries their names
const along = (name, a, b, w) => ({ id: name.toLowerCase().replace(/ /g, ''), name, xz: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], w, d: Math.hypot(b[0] - a[0], b[1] - a[1]) + 4,
  bearing: (Math.atan2(b[0] - a[0], a[1] - b[1]) * 180) / Math.PI, flatten: false, bare: true });
const CROSSED = [
  ...AQUA.slice(1).map((b, i) => along('Aqua Claudia', AQUA[i], b, 9)),
  ...VIRGO.slice(1).map((b, i) => along('Aqua Virgo', VIRGO[i], b, 9)),
  ...[['Pons Fabricius', FABRICIUS], ['Pons Cestius', CESTIUS], ['Pons Aemilius', AEMILIUS], ['Pons Agrippae', AGRIPPAE], ['Pons Sublicius', SUBLICIUS]].map(([n, { a, b, w }]) => along(n, a, b, w + 8)),
];
ZONES.unshift(...CROSSED);

// Where the number keys take you: [label, x, z, bearing to face, fly height (optional)].
export const PLACES = [
  ['Forum Romanum', ...F(-41, 2), 295],
  ['Via Sacra at the Arch of Titus', 92, 112, 290],
  ['Colosseum', 222, 172, 58],
  ['Arena floor', 318, 133, 108],
  ['Forum of Trajan', -195, -348, 320],
  ['Capitoline', -482, -8, 326],
  ['Palatine', ...Q(-47, -93), 220],
  ['Circus Maximus', -379.5, 487.4, 126],
  ['Above the city', -120, 520, 20, 230],
  ['Pantheon', -905, -893, 188],
  ['Tiber Island', ...I(2, -42), 124],
  ['Mausoleum of Augustus', -957, -1500, 355],
  ['Mausoleum of Hadrian', -1780.2, -1088, 353],
  ['Tombs on the Via Appia', 1124, 2030, 164],
  ['Subura', 645, -359.5, 100],
];
