# Roadmap

Where the model stands and what is left to do. [CHANGELOG.md](../CHANGELOG.md) records each
change once it has been made. This page describes the state of the whole model.

The guiding rule: **no people until the buildings reach a convincing level.** Work goes into one
monument or one system at a time, then gets checked by eye from the ground and from the air.

## Where it stands

### Monuments

Each entry in `src/sites.js` is drawn by a builder in `src/builders.js` or `src/fora.js`.
"Detailed" means a dedicated model that is good up close. "Basic" means a generic shape that
reads correctly at a distance but not when you walk up to it.

| Area | Monument | State |
|---|---|---|
| Forum Romanum | Temples of Saturn, Castor and Pollux, Divus Julius, Vespasian, Concord, Antoninus and Faustina | Detailed: fine Corinthian columns, mouldings, bronze doors, pediment figures, altars |
| | Temple of Vesta | Detailed (round temple) |
| | Basilicas Julia and Aemilia | Detailed: two-storey arcades, coffered ceilings, inlaid floors |
| | Curia Julia | Detailed: walk-in hall with bronze doors, stepped benches and the statue of Victory |
| | Tabularium | Detailed: base, walk-through arcaded gallery, portico, record rooms, Temple of Veiovis; the top storey is a reconstruction |
| | Rostra | Detailed: rams, pierced railing, timber deck, statues, curved rear steps; after the Humboldt University reconstruction |
| | Regia | Detailed: five-sided outline, three rooms, court |
| | House of the Vestals | Detailed: court with two storeys of porticoes, pools, hall, rooms, gallery, shrine |
| | Horrea Piperataria | Basic: generic courtyard block |
| Velia and Colosseum valley | Colosseum | Detailed: seating, arena, trapdoors, boxes, corridors, stairs to the top, awning, props, firelight |
| | Arch of Titus | Detailed |
| | Temple of Venus and Roma | Detailed: double temple, granite porticoes |
| | Colossus of Sol | Detailed: sculpted figure in the pose read from coins; the pedestal's height is a guess |
| | Meta Sudans | Detailed: basin, niched drum, marble cone, running water; after Colini and Gismondi's reconstruction |
| | Ludus Magnus | Detailed: arena with nine rows of seats, storeyed porticoes, cells, shops, hall for the emperors |
| | Baths of Titus | Detailed: every main room open, garden terrace, great stair to the Colosseum |
| | Baths of Trajan | Detailed: pool, cold, warm and hot halls, rotundas, exercise courts, garden with libraries and seats |
| Imperial fora | Forum of Augustus | Detailed, and checked against Platner & Ashby, Lanciani, Middleton and Suetonius: Mars Ultor, firewall with the Arco dei Pantani, caryatid porticoes, screened half-round halls with statues and trophies, arches of AD 19, chariot group |
| | Forum of Caesar | Detailed: double porticoes, Venus Genetrix, fountains, rider, shops outside |
| | Forum of Nerva | Detailed: columns against the walls, projecting attic, relief panels, Temple of Minerva |
| | Temple of Peace | Detailed: granite porticoes, temple between halls, rose beds and water channel |
| | Forum of Trajan, Basilica Ulpia, libraries, Trajan's Column | Detailed |
| | Temple of the Deified Trajan | Detailed temple, but its position and form are conjectural |
| | Markets of Trajan | Detailed |
| Capitoline | Precinct and Temple of Jupiter | Detailed: porticoes, gate and arch, great altar, six small temples, hut of Romulus, statues, the hundred steps |
| | Temple of Juno Moneta | Detailed: terrace with stair, old mint, auguraculum, small temple of Concord, signal flag |
| Palatine | Domus Flavia | Detailed: throne room, Basilica, guard room, court with a maze fountain, dining rooms, banqueting hall |
| | Domus Tiberiana | Detailed: arcaded fronts on the slope, open gallery, terrace with a loggia, great court, state rooms, library, Nero's corridor, guard rooms, fish pond |
| | Domus Augustana | Detailed: two upper courts, island temple, lower court with its fountain, eight-sided halls, curving gallery |
| | Temples of Apollo and Magna Mater | Detailed temples |
| | Palatine Stadium | Detailed: sunken garden, two-storey portico, curved end, half-domed exedra over three rooms, two stairs |
| Circus and river | Circus Maximus | Detailed: stairs, shops, seating, gallery, Arch of Titus, starting gates, central barrier |
| | Temple of the Deified Claudius | Detailed: terrace with four different fronts, shops, two great stairs, portico, garden, temple |
| | Temples of Hercules Victor and Portunus | Detailed |
| | Theatre of Marcellus | Detailed: 41 measured arches in two orders with masks, seats, stage wall, side halls, rear court |

### City and systems

- **Terrain:** a height field built from hills and valley levels, the Tiber, and flattened pads
  under the monuments.
- **Housing:** about 14,700 houses (14,400 on a phone), joined in blocks round courtyards in the manner
  of the marble plan of Rome, with private houses, small baths, workshops and warehouses among them.
  Within 400 m of the first eight jump-to places (150 m on a phone) they have built shop fronts,
  windows and shutters. Further out the fronts are painted. [HOUSING.md](HOUSING.md) has the evidence,
  the plans and the measurements.
- **Streets:** raised pavements, kerbs, stepping stones and fountains on side streets and main
  roads; basalt paving with dust and worn patches.
- **Trees:** umbrella pines, cypresses and broad-leaved trees with real limbs and foliage, shrubs, and grass
  round the walker, on the hills and in gardens, kept clear of buildings.
- **Walking:** first-person movement with collision, stairs, ramps and floors above floors;
  flying; fifteen places to jump to.
- **Light:** sky and sun from 06:30 to 19:00, four-cascade shadows, light thrown back by sunlit ground and walls, ambient occlusion, bloom,
  haze, a film grade, weathering on every surface, and brazier firelight at dusk.
- **Performance:** about 60 fps at 2400×1520 on the development machine. The GPU is the limit;
  the CPU spends about 1.3 ms a frame. The main view takes about 7 ms, the effects about 6 ms and
  the shadows about 4 ms.
- **Publishing:** GitHub Pages deploys the site from `main`. Version 0.1.0 is tagged. `publish.sh` puts each version of the code in a folder named after its contents, and keeps the
  versions of the last 20 commits. The photos and statues keep their names: give a changed one a new name, or a visitor may see the old one for ten minutes.

## To do

### Monuments still basic

None left from the first list. The open questions below are the next improvements.

### Open questions from checking the Forum of Augustus

- [ ] Temple plan: Italian Wikipedia gives 40 × 30 m against the model's 36 × 50, and it is unclear
  whether that excludes the steps.
- [ ] Forum width: Platner gives about 90 m for the rectangle, other sources 118 m with the halls;
  the model's body between the portico walls is 78 m.
- [ ] Firewall height: 36 m (Platner) or 33 m (others); the model uses 33.
- [ ] Niche and statue totals: 36 niches (Platner, whose own counts give 38), 25 named figures,
  108 statues. Scopes differ.
- [ ] The Hall of the Colossus, with a statue about 12 m high, at the head of one portico.
- [ ] A second order of africano columns above the hall screens, mentioned in one source.

### Open questions on the Colossus of Sol

- [ ] Height: ancient figures and their readings run from about 30 to 37 m. The model uses 31.5 m, the
  figure credited to F. C. Albertson, *Zenodorus's "Colossus of Nero"* (MAAR 46, 2001), seen only at second hand.
- [ ] Pose: described as nude, from a Gordian III medallion and a gem. The mantle round the hips is added.
- [ ] Pedestal: the model's is 16 × 14 m and 8 m high; one source gives 8 m square, another 11 m high.

### Open questions on the Colosseum

- [ ] Entrance numbers: 76 of the 80 arches were numbered, in red. That I to XXXVIII run from the south
  door round by the west to the north one is a guess.
- [ ] Porches: coins show small ones at the four main doors. Their size and columns are guesses, and so is
  the four-horse chariot on the northern one, which one website places there.
- [ ] Top gallery: the surviving granite and cipollino columns mostly belong to repairs after 217.
- [ ] Arena wall: marble-faced, but the pattern and colour of its panels are guesses.
- [ ] Senators' seats: the model has five broad, low steps with 593 seats, after a summary of Beste and Rea's
  study (2022, doi 10.34780/izc6-l6zf), which gives five for up to 600 senators; the study itself is still to be
  read, and one website says three. The size of the steps (about 1 m deep, 22 cm high), the room for each seat,
  the pattern of the chairs and the red cushions are guesses.
- [ ] Boxes of honour: the same summary puts the emperor on the north side, in a marble box of about 10.5 by 4 m
  with its own staircase and possibly a canopy. Others put him on the south, where the Passage of Commodus is.
  The model follows the study; the box is 5.5 m deep there. Its columns, colours, chairs and statues, the
  course of the stairs and the matching box opposite are guesses.
- [ ] Senators' own way in: Italian Wikipedia gives them twelve arches, with marble-lined corridors to the
  innermost ring and a short stair up from there. The model has twelve vaulted passages running straight from the
  ring corridor to the stairs, without the innermost ring. Their exact places, width and colours are guesses, and
  so are the lamps, the stucco pattern, the choice of statues in the niches, and the marble frames and paths that mark the twelve arches.
- [ ] Rail round the podium: said to be bronze; the model has a marble one, with the net above it.

### Open questions on the Curia

- [ ] Height: the model has 25 m to the eaves and 30 m to the ridge. The Humboldt University
  reconstruction assumes about 30 m, from Diocletian's rebuilding on the same foundations.
- [ ] Porch: a coin of about 28 BC may show columns across the front. Left out, as the later building has
  no trace of them and the columns may belong to the Forum of Caesar.
- [ ] Interior: steps, niches, wall veneer and doors follow Diocletian's hall. How it looked in AD 180 is
  not recorded. The statues in the niches, the gilded coffers and the colours of the panels are guesses,
  and the floor uses the city's general inlaid pattern, not the rosettes and cornucopias found there.
- [ ] Position: the Forum of Caesar's plan here overlaps the Curia by up to 19 m, so it is cut back to fit.
  Its true position and angle need checking against a plan.

### Open questions on the Ludus Magnus

- [ ] Is the 63 by 42 m given for the "arena" its size with the seats, as built here? Check Colini and
  Cozza, *Ludus Magnus* (1962).
- [ ] The building is modelled 99 by 74 m; sources say only that a side was about 100 m. Check its outline and
  position against the marble plan.
- [ ] Which short side had the large hall? Here it is the east one, opposite the main gate.
- [ ] The upper floors, the boxes' furniture, practice posts, weapon racks and beds are guesses.
- [ ] Model the passage to the Colosseum, which started at the south-west corner, and the steps down
  from the Via Labicana.
- [ ] The upper gallery and its stairs cannot be reached.

### Open questions on the temple interiors

- [ ] Most interiors are lost. Wall marbles, floors, lamps, side statues and many cult statues are typical Roman
  designs, chosen so that the rooms differ. Check them against excavation reports.
- [ ] The inscriptions on the temples of the Deified Julius and the Deified Claudius are guesses.
- [ ] The rooms of Concord and Peace are shallower than they should be, to fit their plots.

### Open questions on the Capitoline precinct

- [ ] Almost nothing in the square is located for certain: the places of the small temples, statues and trophies are a
  reading of ancient texts by way of Wikipedia. Check them against a scholarly plan.
- [ ] The outline (120 by 130 m), the portico on all four sides and the gates are restored. The texts speak of a portico facing the
  temple and of an irregular outline that followed the hill.
- [ ] The arch of Scipio Africanus has the form of a later imperial arch; in 190 BC it would have been simpler.
- [ ] The temples of Mens and Venus Erycina, the
  sanctuary of Fortuna, the library and the Curia Calabra are not modelled.

### Open questions on the Arx

- [ ] The temple's site is disputed: under or beside Santa Maria in Aracoeli, or elsewhere on the summit. Its size,
  its six columns, the terrace, the stair's line and the place of everything round it are guesses.
- [ ] Whether the temple and the mint building still stood in 180. The mint burned in 64 and coining moved away; it is
  shown here as a disused workshop.
- [ ] The inscription, the furnishing of both temples and the battlemented wall are invented.
- [ ] The temple of Honour and Virtue on the Arx is not modelled.

### Open questions on the Palatine Stadium

- [ ] The depth of the garden (9 m below the palace) is an estimate. It stands about 3 m east of its surveyed line, to keep the walk beside the palace.
- [ ] The exedra: its radius, the height of the dome, the porch in front and the marbles are guesses. German Wikipedia
  credits it to Hadrian, others to Domitian; either way it stood in 180. The viewing terrace on its dome is not modelled.
- [ ] The two stairs, the north gate and the door from the palace are invented, as is the north side of the portico.
- [ ] The planting follows Pliny's description of his own garden, not finds. Only the ends of the central feature survive.

### Open questions on the Tabularium

- [ ] The top storey is lost. A portico towards the Forum with record rooms behind is one reading; others
  restore one or more temples there. The rooms, cupboards, bronze tablets and rear porch are guesses.
- [ ] The stair from the gallery to the top is invented. The real one of 67 steps came up from the Forum, to
  the door that the Temple of Vespasian blocked; that door is shown walled up, but not the stair.
- [ ] The corridor inside the base, behind the small windows, is not modelled.
- [ ] The front wall stands where it did before, a few metres behind the temples, but the hill around it was
  reshaped. Its position, depth, ground levels and the landings at the gallery's ends need checking on a plan.
- [ ] The Temple of Veiovis: position, height and colours are approximate, and its cult statue uses the Mercury figure.

### Open questions on the Temple of the Deified Claudius

- [ ] Its exact position and angle: fitted by eye to the end of the Caelian. The hill was reshaped for it, and
  the street levels round it (30 to 45 m) are estimates.
- [ ] The portico, both gateways and the course of the two great stairs. Fragments and the marble plan suggest
  them; the 8 m columns are a scholar's estimate from similar buildings.
- [ ] The number of temple steps (sources say 4 or 20), and whether its front had six columns or eight.
- [ ] The parallel lines on the marble plan are read here as hedges with water channels.
- [ ] The statues in the garden and in the fountain niches, and how much water still ran there in 180.
- [ ] The building with an apse on the south side, perhaps the seat of the priests, is missing.
- [ ] The two marble thrones are not modelled, and the furnishing of the temple's room is invented.

### Open questions on the House of the Vestals

- [ ] Its width: only the 69 m of the court is sourced. The overall 92 by 46 m is fitted to the space here;
  the real house was longer, about 115 m. Check it against a measured plan.
- [ ] The column marbles (green cipollino below, red breccia above) come from general knowledge, not a checked source.
- [ ] The statues of the chief Vestals found there date from after 201. That earlier ones stood here in 180, and
  where, is assumed; all share one figure.
- [ ] Which room was the kitchen, the mill or the dining room, and all of the upper floors and the garden beds.
- [ ] Most doors are shut, and the third storey on the Palatine side cannot be reached.

### Open questions on the Theatre of Marcellus

- [ ] The attic is lost, and its Corinthian pilasters are restored by comparison. Its masts are a guess;
  the sources only say that the theatre had an awning.
- [ ] The stage wall is known only as straight, columned and rich in coloured marble. Its storeys, doors and
  statues here are a typical Roman scheme. Check Fidenzoni (1970) and Ciancio Rossetto.
- [ ] How the rows of seats were divided: Calza Bini and Fidenzoni disagree. Here 14, 15 and 12.
- [ ] The court behind the stage: a wall against floods, a terrace, or a precinct for two temples?
- [ ] The upper corridor cannot be reached; the real ramps and stairs to it are missing.
- [ ] The theatre now follows its surviving wall. Check the court behind the stage against the marble plan.

### Open questions on the Rostra

Form follows J. Bartz, *Die Rostra Augusti* (digitales forum romanum, Humboldt-Universität, 2014).

- [ ] Rams: 19 below and 20 above is a 19th-century count of the fixing holes, seen only at second hand
  (Smith's *Dictionary*, 1890). Their shape is a general Roman type.
- [ ] Rear steps: one source counts 7. The model has 12, because the ground behind is modelled level
  with the Forum and 7 would be too steep. The true ground there probably rose.
- [ ] Statues: which ones stood here in AD 180, and where, is not known. The two horsemen and four
  standing figures are stand-ins.
- [ ] Marble reliefs shown on the side railings by some authors (the Anaglypha) are left out.
- [ ] The Golden Milestone stands by the Saturn end of the platform. Its exact place, base and lettering are guesses;
  the size (3.7 by 1.15 m) is the one Wikipedia gives.

### Open questions on the Forum square

- [ ] Places of the Lacus Curtius, the fig, olive and vine, Marsyas, the tribunal, the column of Duilius and the Black
  Stone: set by eye from descriptions. Check them against a plan.
- [ ] Honorary statues: which stood where in AD 180 is not known here; these are stand-ins.
- [ ] Regia: only the outline and the three rooms follow the remains. Heights, porch, roof, gate and furnishings are restored.
- [ ] Platform of the Deified Julius: its height, the railing and the place of the stairs are restored, and whether the niche was still open in 180 is disputed.
- [ ] The Spring of Juturna stands about 5 m from its surveyed place, because the Temple of Castor is in the way.
- [ ] Forum of Nerva: its width and axis come from the edge of the excavations and one block of the temple's base. The doorway to the Temple of Peace is a guess.

### Open questions on the Meta Sudans

Shape and size follow S. Zeggio and G. Pardini, *Roma - Meta Sudans. I monumenti. Lo scavo. La storia*
(FOLD&R 99, 2007), which reprints the 1937 reconstruction drawing.

- [ ] Niches: the paper calls them only probable. Their number (four) and the statues in them are guesses.
- [ ] Top: coins show either a ball or a three-petalled flower. The model has a flower bud; the gilding is a guess.
- [ ] How the water flowed is not known in detail. The model lets it run down from the bud.

### Open questions from the Campus Martius, the Tiber and the aqueduct

- [ ] Positions and turns of the Campus Martius buildings were set by hand; check them against the marble plan.
- [ ] Pantheon: the attic marbles, the statues, the gilded eagle and the size of the square in front are restorations.
- [ ] Theatres of Pompey and Balbus, Odeon, Stadium of Domitian: number of arches, storeys and rows of seats.
- [ ] Tiber: the river follows its present bed. The width between the ancient banks, the bridges' arches (only part of three survive) and the
  river wall are guesses.
- [ ] Pons Agrippae stands at the Ponte Sisto; its remains were found about 160 m upstream, just outside the modelled area. The site of the Pons
  Sublicius is unknown.
- [ ] Aqua Claudia: heights, the second tier across the valley and the tank on the Palatine.

### Open questions from the cattle market and the river port

- [ ] Great Altar of Hercules: only part of its tufa core survives, under Santa Maria in Cosmedin. It stands about 30 m from there, to clear
  the streets, and its shape, stair and height are restored.
- [ ] The bronze bull, the gilded Hercules and Vertumnus: recorded by ancient writers, but their exact places and looks are not known.
- [ ] Warehouse of the river port: a typical Roman plan, not a surveyed building.
- [ ] The round temple of Hercules that stood near the Great Altar is missing.

### Open questions from the temples between the Theatre of Marcellus and the river

- [ ] Forum Holitorium: which of the three temples belonged to Janus, Juno Sospita and Hope is disputed. All three stand 8 to 10 m from
  their surveyed place, to clear the model's Theatre of Marcellus.
- [ ] All eight: the heights, inscriptions, statues, wall marbles and floors are restored.
- [ ] Temple of Apollo Medicus: the shape of the two side stairs, and the triumph frieze inside, which is not modelled.
- [ ] Sant'Omobono: the four-way arch and its chariot, and whether it was the gate of triumphs. The bases are placed by eye.
- [ ] Porticus Minucia: its outline and gates, which way the temple faced, and whether the temple was that of the Nymphs or of the Lares
  Permarini.
- [ ] The bronze elephant and the market stalls: the place and look are assumed.

### Open questions from the northern Campus Martius and the east of the Forum

- [ ] Arch of Augustus: only the foundations are known. The elevation follows coins of 19 to 16 BC, and which victory
  it stood for is disputed.
- [ ] Shrine of Janus: known from coins of Nero; its place between the Curia and the Basilica Aemilia is an assumption.
- [ ] Forum square: the group of Trajan and Italia and the two carved balustrades are placed by eye. The spring of
  Juturna and the shrine of Venus Cloacina need checking against the excavation plans.
- [ ] Iseum: the plan follows descriptions of the marble plan. The colonnades, the number of sphinxes and the place of the
  bronze pinecone are guesses; the statues of the Nile and the Tiber are missing.
- [ ] Diribitorium: its site south of the Saepta is not certain. It is shown without a roof, as Cassius Dio
  saw it a generation later (from memory, to be checked).
- [ ] Temple of Matidia: orientation and size are guessed; the basilicas of Matidia and Marciana are plain deep porticoes.
- [ ] Circus Flaminius: outline, statues and the temples of Neptune, Mars, and Castor and Pollux are placed by hand.
- [ ] Arch of Claudius and Aqua Virgo: the line of the aqueduct is approximate.
- [ ] Mausoleum of Augustus: the upper drums, terraces and roof are one of several reconstructions.
- [ ] Sundial of Augustus: only the meridian line is shown; whether there was a full dial is disputed.

- [ ] Baths of Nero and of Agrippa: heights, marbles and most of the smaller rooms are restored; Agrippa's rooms round the domed hall are placed by hand.
- [ ] Theatres of Pompey and Balbus and the Odeon: stage fronts, colours and corridors follow typical Roman designs and short ancient descriptions.
- [ ] Forum of Nerva: the frieze scenes are free versions; only one stretch of the real frieze survives.
- [ ] The country round the city, the far course of the Tiber and the outline of the hills are drawn by eye.

- [ ] Baths of Titus: the plan follows descriptions of Palladio's drawing. Sizes of the rooms, heights, marbles, the terrace garden and
  the stair's landing are restored; the main entrance was probably on the north and is not shown.
- [ ] Baths of Trajan: the order of the rooms, the apses, the rotundas, the libraries, the fountain houses and the curve of seats are attested;
  sizes are read from descriptions, not measured from the marble plan. Heights, vault patterns, marbles, statues and planting are restored.
- [ ] Domus Tiberiana: most of it is unexcavated. The court, the double row of rooms with its corridor, the eighteen vaulted rooms, Nero's
  corridor, the pond and the arches on the slope are attested; the use of the northern and western rooms, all heights, the loggia on the
  terrace, the stair down to the gallery, colours, statues and planting are restored. Check the outline against a published plan.
- [ ] Domus Flavia: the plan of the main rooms is known; sizes are fitted to the plot. Heights, upper orders, ceilings and colours are restored, the
  choice of statues is invented except for Hercules, and the dining rooms are plain rectangles where the real ones had curved walls. The colonnade
  along the west side and the libraries to the south are missing.
- [ ] Domus Augustana: the order of the courts is known, their sizes here are fitted to the plot. The south front stands about 20 m short of
  the surveyed curve. Heights, columns, colours and furniture are restored, the temple's dedication to Minerva is a suggestion, and the curving gallery belongs at a lower level.
- [ ] Outer city: the crops round the farms are invented.
- [ ] Domus Tiberiana: the ramp building from the Nova Via has seven flights by guess, and so are the shrine, small dining room, kitchen store and clerks' office beside
  the banqueting hall, the heir's bath, and the covered walk to the Domus Flavia.
- [ ] Domus Flavia: the course of the stair to the upper gallery.
- [ ] Baths of Trajan: the use of the rooms beside the entrance (cloakroom, latrine, fuel store), the postern and the steps down to the Via Labicana.
- [ ] Theatres of Pompey and Balbus and the Odeon: the number and place of the tunnels up to the seats.
- [ ] Circus Maximus: placed by the dig at its curved end. The imperial box is set below the front of the palace; its real place along the seats is not known.
- [ ] Baths of Trajan: the size of the garden, the libraries on its long sides and the line of the furnace passages. Position and angle follow the surveyed ruins.
- [ ] Temple of Peace: its width comes from a row of surveyed columns on one side and the Torre dei Conti on the other; the halls behind the temple are only fronts.
- [ ] Circus Maximus: the number and place of the stairs and shops, the aisles and the painted gallery wall are guesses.
- [ ] Arch of Titus in the Circus: size, columns and chariot follow descriptions; the inscription is shortened, and the reliefs and statues are invented.

### Open questions on the ordinary housing

- [ ] Only the main streets, the monuments and the traced buildings in the Subura rest on evidence. Every other block and lane is invented, and so are all
  heights, roofs, fronts, trades and what stands in the courts.
- [ ] The traced pieces (10g, 11a, 11c, 10opqr, 10lm) are placed to within 10 to 20 m and were traced by eye. The tracing has not been laid over the photographs.
- [ ] Sizes read from the photographs were reduced by 12%, which is in doubt: real shops and streets may be up to 20% larger.
- [ ] Baths of Trajan: the bathing block follows Lanciani's survey and a mapped ruin, but other published sizes of the building are larger.
- [ ] Private houses and small baths are fewer than a late Roman list suggests: about 270 and 100 in the centre, against very roughly 360 and 170.
- [ ] Warehouses on the far bank: pieces 92 and 33abc are placed across the river, but where exactly is a proposal.
- [ ] How far the gardens of Sallust reached to the east is not known to us.

### Open questions from the outer city

- [ ] Limit of the city: the customs boundary is known from a few stones; elsewhere the line of the later Aurelian Walls stands in for it.
- [ ] Houses, kitchen gardens, tombs, farms and side streets are invented. How thickly the outer quarters were built up in 180 is not known.
- [ ] Ground: today's heights lowered by about 8 m everywhere, less than the true fill in some places and more in others.
- [ ] Great roads: traced on OpenStreetMap along surviving paving or the present street. The Via Recta, Via Cornelia, Via Triumphalis,
  Vicus Longus and the streets by the river are guesses in part.
- [ ] Mausoleum of Hadrian: the ramp and chamber follow the remains in outline. The mound, statues, chariot and chamber fittings are restored.
- [ ] Burning grounds: sizes and railings are guessed; the round one's place near the Mausoleum of Augustus is an assumption.
- [ ] Column of Marcus Aurelius: whether work had begun in 180 is not known. Everything on the plot is invented.
- [ ] Temple of Victory: height, columns and room are guessed.
- [ ] Castra Praetoria, Horrea Galbae and Porticus Aemilia: outline from the map, inner layout much simplified. The Porticus is 340 m long
  here, not about 487.
- [ ] Aqua Claudia outside the centre: the line between the Claudian arch and the Caelian is approximate.
- [ ] Garden palaces: known from finds and texts; the buildings are one design used three times.

### Missing from the city

Nothing known at the moment. The Column of Marcus Aurelius was finished after 180, so only its building site is shown.

### Known weak spots in finished work

- [ ] Speed: before hidden pieces were skipped, the slowest views on the development computer took up to 2.4 ms more per frame than before the housing was rebuilt,
  against a limit of about 2 ms. Skipping them saves 3 to 8 ms in the streets measured, but only about 1 ms or nothing from high up. Keeping the
  shadows of still things saves another 6 to 9 ms in all seven views measured. The city is now 2 to 11 ms faster than the original in all seven.
  Fewer drawing calls would not help much more: preparing them all takes 3 to 6 ms of a wide view. three.js's `BatchedMesh` was tried in December 2026 and left out.
  With the far houses joined it saved less than 1 ms a frame. With all of them joined it saved about 2 ms in wide views, but the joined shapes (600 to 680 MB)
  would also stay in ordinary memory, and in three.js 0.170 they have to be repacked to free the space of squares left behind while walking. It was not tried on the
  phone version. Any further saving must not lower detail or quality; most of the rest of a wide view is probably the drawing of the triangles themselves.
- [ ] Room for more detail, measured 26 December 2026 on a fast computer (Apple M5 Max, 2560 × 1426 pixels) by drawing extra copies of what stands near:
  a million more triangles near the viewer cost about 0.4 ms a frame in the Subura, 0.6 ms in the Forum and 0.7 ms above the city. With 8 million more these views went from 6.1 to 9.1,
  12.1 to 16.8 and 17.5 to 23.3 ms (60 pictures a second need 16.7). Memory comes first: the city's 11.8 million triangles take 704 MB, about 60 MB a million,
  and all of them are built at the start. So detail is best painted with depth, or built only near the visitor. Slower computers and real phones were not measured.
- [ ] Detail made only around the visitor (`src/nearby.js`, first tried 26 December 2026) gets round that limit: the builders note down 36,080 walls, and the shapes are made from
  those notes within 75 m (30 m on a phone). It takes about 10 MB of memory; made for the whole city at once it would be some 90 million triangles, by estimate over 5 GB. It costs less than 1 ms a frame on
  that computer. More kinds can be added in `GOODS` and `EMBLEMS`. Goods stop a walker
  since the same day: with all 79,000 of them in place at once, every known street and jump-to place stayed open on the computer version. Still open: no real phone was tried.
- [ ] Carving on the monuments (`src/ornaments.js`, 27 December 2026) works the same way, from about 2,000 more notes. On a fast computer six standing views took as long as before; running past the
  forums took about 0.4 ms more a frame, and some 3% more frames went over 16.7 ms. It holds about 15 MB more near the forums. Not covered yet: the Pantheon, the round temples, the Colosseum and theatres, and the
  temples' sloping gable edges. The lion heads are simple.
- [ ] Loading, measured the same day, on that computer without the internet: first visit 17.0 to 10.1 s (phone version 13.9 to 8.5 s), later visits 11.6 to 7.4 s (9.1 to 6.2 s). On a first visit
  the last 3 seconds or so are spent waiting for the graphics chip to finish preparing its programs. `index.html` lists the files to ask for early: add new ones there.
- [ ] The new housing has not been tried on a real phone. Test runs on a computer do not show whether the phone version uses more memory than before.
- [ ] Houses: the painted windows look into dark, empty rooms, and their sills stop short at the corner of a house; the side walls of painted shops show a mirrored pattern; in the painted shops small gaps show between the rows of fruit from very close by, goods cast no shadow on each other, and on a phone the outlines of jars are ragged; on a phone, stacks of goods away from the
  main sights are plain boxes; shapes are awkward on slopes and in sharp corners.
- [ ] Faces that share a plane are moved apart when the city is built (`apart.js`), which stopped the flicker at 216 of 220 sampled spots. It now runs on a second core beside the building. It covers
  upright and level faces, not sloping ones such as roofs, and has only been checked from 1.5 to 3 m away.
- [ ] Surfaces: wood, street paving and sand have no new grain from close by yet, and dark paving in the shade is still almost black. The light thrown back is one bounce, read from a map of
  sunlit ground, so it hardly reaches deep porches, and beyond the centre's height map it is an even average.
- [ ] Tried for speed and left out: drawing the nearest walls first. On an Apple M5 Max it cost up to 2.3 ms a frame from above; another kind of graphics chip may differ.
- [ ] The grass of the gardens of Sallust changes texture along a line at the edge of the centre.
- [ ] Phones hold several hundred MB of graphics memory, because surfaces and columns are kept whole everywhere (distant ground is drawn with an
  eighth of the triangles there). The outer city is thinner too, with fewer trees and simpler house fronts.
- [ ] Buildings with too little on the map to settle: the Theatre of Balbus and the Temple of Claudius.
- [ ] Streets that are still guesses: the Vicus Aemilianus, River road, Via Tecta, Via Campana, the streets of the Forum Boarium, and the upper ends of
  the Clivus Palatinus and Clivus Victoriae. The Vicus Iugarius keeps clear of the hundred steps.

### Later

- [ ] People, carts and animals, once the buildings are convincing.
- [ ] A setting for render resolution, which is the biggest lever on frame time. Phones already
      adjust it by themselves.
- [ ] Try the touch version and HDR on more real devices. It runs on an iPhone 18 Pro; frame rate, heat and
      HDR there are unreported, and iPads and Android phones are untested.
- [ ] Night, with the city lit by fire and lamps.
- [ ] A references page that ties each monument to its sources and marks what is conjecture.

## Sources

The model follows the standard literature, but nothing in it has yet been checked line by line
against these sources:

- L. Richardson Jr., *A New Topographical Dictionary of Ancient Rome* (1992).
- S. B. Platner and T. Ashby, *A Topographical Dictionary of Ancient Rome* (1929), free online
  at LacusCurtius.
- F. Coarelli, *Rome and Environs: An Archaeological Guide* (English edition, 2007).
- A. Carandini (ed.), *The Atlas of Ancient Rome* (2017).
- P. Zanker, *The Power of Images in the Age of Augustus* (1988).
- R. Meneghini and R. Santangeli Valenzani, *I Fori Imperiali: gli scavi del Comune di Roma
  1991–2007* (2007).

For the ordinary housing: the Severan marble plan, through the [Digital Forma Urbis Romae Project](https://formaurbis.stanford.edu)
of Stanford University and 18th-century engravings, and R. Lanciani's *Forma Urbis Romae*. [HOUSING.md](HOUSING.md) gives the details.

Notes in `src/sites.js` say which positions are conjectural.
