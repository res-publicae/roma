# Rebuilding the ordinary housing from the marble plan

Findings and plan, 24 December 2026. **Status: the Subura, the rest of the centre and the outer city are rebuilt
(steps 4 to 6 of section 8).** Sections 1 and 6 describe the city before this work.

## 1. Why

Our houses stand on one block of 44 × 27 m with 5 m lanes, repeated in straight grids that only turn from district to
district (`buildHousing`, since removed from `src/city.js`; `src/outer.js`, `buildOuter`). Main streets cut across the grid and leave bare
strips beside them. All blocks are solid. The real city looked nothing like this.

We discovered the marble plan through another project, [OpenRome](https://github.com/hansfoxd/OpenRome) (AD 210, MIT licence), and
decided to study it to update our housing. We will engage with its author and share ideas later.

| | Ours | OpenRome |
|---|---|---|
| Layout | one block repeated in straight grids | bending lanes, dead ends, wedge-shaped blocks |
| Main streets | cut across the grid, bare strips beside them | houses line up along them |
| Median house footprint | 236 m² (500 × 375 m sample north-east of the Forum) | 122 m² (all 15,937 lots with its "Centre" loaded) |
| Building types | apartment blocks with shops | also courtyard blocks, private houses, workshops, shop rows, warehouses |

Both are invented. Side-by-side plan: `research/marble-plan/housing-compare.jpg`. How theirs works, from
`src/plan/blocks.js` in that project: find the free ground; cut lanes through any block that reaches too far from a
street; line every street and lane with lots, corners first; grow the lots backwards; leave the remainder as courts,
yards or gardens; then choose a type for each lot. We write our own code.

## 2. The marble plan (Forma Urbis Romae)

- Carved 203–211 under Septimius Severus on 150 slabs, about 18 × 13 m, scale about 1:240, **south-east at the top** (north points
  down and to the left; read from the arrow on Stanford's slab map). It hung in the Temple of Peace. It is about 25 years later than our date, so most of the street pattern should hold for 180.
- It showed ground-floor rooms, shops, courtyards and stairs. About 10–15% survives, in 1,186 pieces; many have no known place.

## 3. What it shows about ordinary quarters

Read from Stanford's descriptions, 18th-century engravings and, since 24 December 2026, Stanford's photographs.

- **Shops first.** Nearly every street is lined with narrow one-room shops (*tabernae*), some with a back room, some in
  two rows back to back.
- **Blocks follow the streets.** At forks they are triangles, wedges and trapezoids. Elsewhere they are long and fairly
  regular. Rome had both patterns.
- **Blocks are hollow.** Behind the shops: courtyards (plain and colonnaded), alleys, corridors, stairs, small rooms.
- **Rich and poor side by side.** Private houses stand behind shops and next to apartments. One engraved piece shows
  three equal houses in a row, each with a colonnaded garden court (`marble-housing.jpg`, top left).
- **Apartment houses** can be told from private ones by their openness: rooms reached from the court or the street,
  where a private house has one or two entrances (Stanford, piece 10lm).
- **Also common:** arcaded pavements, small neighbourhood baths, warehouses round a court, workshops, small squares
  where streets meet.
- According to the Penn article, courtyard apartments were typical of Rome but not of Ostia or Pompeii, so Ostia is not
  a safe model. Upper floors were often timber and mud brick.

Height limits (Wikipedia, *Insula (building)*): 70 Roman feet (20.7 m) under Augustus, 60 (17.75 m) under Trajan.
Late counts give 42,000–46,000 *insulae* and about 1,790 private houses; what one *insula* meant there is debated.

## 4. Pieces of the Subura

| Piece | What it shows |
|---|---|
| [10g](https://formaurbis.stanford.edu/fragment_10g.html) | Clivus Suburanus and a side street, both lined with shops; a trapezoidal block with a small bath; courts, alleys, arcades and apartments in triangles and rhomboids |
| [11a](https://formaurbis.stanford.edu/fragment_11a.html) | Triangular blocks between streets: shops with and without back rooms, an arcade, a possible private house with a large colonnaded court reached by a bent passage |
| [11c](https://formaurbis.stanford.edu/fragment_11c.html) | The street forks at the Fountain of Orpheus: three round basins before a portico, shops on all sides |
| [10opqr](https://formaurbis.stanford.edu/fragment_10opqr.html) | Porticus of Livia (about 120 × 70 m, double colonnade) and the dense quarter west of it; two back-to-back rows of shops |
| [10lm](https://formaurbis.stanford.edu/fragment_10lm.html) | Vicus Sabuci: shop rows, courtyard apartments, a small triangular square, a corner of the Baths of Trajan |
| [10Aab](https://formaurbis.stanford.edu/fragment_10Aab.html) | Near the Esquiline Gate: small rooms behind an arcaded pavement, a triangular court |

Elsewhere: [92](https://formaurbis.stanford.edu/fragment_92.html) and
[33abc](https://formaurbis.stanford.edu/fragment_33abc.html) show warehouses and shops across the river.

## 5. Sizes

From Lanciani's sheet 23 (survey of about 1900), shops by the market of Livia near the Esquiline. **Approximate:** I
assumed the sheet's frame is 870 m wide. That makes the Porticus of Livia about 128 m long, against the published 120 m,
so true sizes may be a little smaller.

- Shop: 5–6 m wide, about 10 m deep. Street between the rows: about 7 m.

### From the photographs

Read by eye on screen, 24 December 2026. Stanford's photographs are nominally 50 dots per inch (10g: taken as 100) and vary by
about 10%. The table is **reduced by 12%**, because the published width of the Porticus of Livia (70 m) and Stanford's figure for
the main basin of the Fountain of Orpheus (5-6 m) came out 12-15% too large. That reduction is now in doubt: on Lanciani's sheet
the same Porticus is 85 m wide, more than the unreduced 79 m. So true sizes may be up to about 20% larger than the table.

| Feature | Approximate size | Pieces |
|---|---|---|
| Shop | 4-6 m wide, 5.5-9 m deep | 10g, 11a, 11c, 10lm |
| Small shops against the Porticus of Livia | 2.5-3 m wide, 3-4 m deep | 10lm |
| Clivus Suburanus | 8-9 m, opening to 11-14 m near the forks | 10g, 11a, 11c |
| Vicus Sabuci | 11-12 m where measured | 10lm |
| Side street | 5-7 m | 10g, 11a, 10opqr |
| Alley | 3.5-4 m | 10g, 10lm |
| Triangular colonnaded court | 22 x 25 m | 11a |
| Small apartment court | 8 x 13 m | 10lm |
| Warehouse round a court | 39 m wide, court 22 m wide and at least 23 m deep, rooms 5 x 8 m, entrance 5 m | 92 |
| Riverside portico | 4 m deep, columns 4 m apart | 92 |
| Back-to-back store rows | rooms 4.5-5 m wide, 9-9.5 m deep, row at least 48 m long, yard beside it 11 m | 33abc |
| Long halls behind an arcade | 4-4.5 m wide, 20 m deep | 33abc |
| Streets between warehouses | 5-6 m | 92, 33abc |

Cautions: the skewed block in 10g may be a surveying error. 33abc has two plaster parts and an unfinished description, and its
building with two courts may be a barracks. The place of 92 on the Trastevere bank is one researcher's proposal.

**Block depth.** The wedge between the two streets in 10g is up to about 45-50 m deep. The quarter north of the Vicus Sabuci in 10lm
runs at least 55-60 m back without a through street.

**Open ground**, from outlines traced by eye. "Certain" courts have columns drawn in them; "likely" ones are large undivided spaces.

| Piece | Streets and alleys | Courts, share of the blocks: certain | with likely ones | All open ground |
|---|---|---|---|---|
| 10g | 25% | 3% | 22% | 27-41% |
| 11a, without the Porticus | 33% | 8% | 15% | 39-43% |
| 10lm, without the Baths and the Porticus | 18% | 3% | 12% | 21-28% |
| **Our city today**, x 400 to 800, z -650 to -390 | 30% | none | none | 30% |

So our density is about right. What is wrong is where the open ground lies: all of it is lanes, none of it courts.

### Photographs against engravings

Three pieces could be matched in Piranesi's plates: his 33 on `engraving-1.jpg` is 10lm (with the lost 10i), his 7 on `engraving-2.jpg`
is 10g, and his 33 on `engraving-2.jpg` is 33abc. The layout agrees each time, but he drew fewer shops than are carved (in the
lower row of 10lm, 6 dividing walls for 8), so take layout from the engravings, never counts or sizes. His 33abc shows more than
survives: a complete building with two long courts and a double row of rooms between them, very roughly 85 x 60 m.

## 6. Mistakes found in our map

Lanciani's sheet 23 was fitted to the OpenStreetMap streets at 23 points (median error about 4 m, worst 17 m; 0.2594 m per pixel of
`lanciani-23.jpg`). The Porticus of Livia then measures 120 m long, as published, and 85 m wide.

Coordinates are the model's own, `[x east, z south]` in metres, from OpenStreetMap streets that follow ancient ones.

- **Vicus Patricius is missing.** Via Urbana follows it: `[416,-387] [447,-442] [467,-474] [567,-624] [663,-772] [692,-813] [735,-876]`.
- **Clivus Suburanus is wrong in its upper part.** Our `Argiletum` is good as far as `[765,-394]`, then runs to
  `[1000,-412]`, 80–120 m off. It should go on by Via di San Martino ai Monti and Via di San Vito:
  `[765,-394] [802,-422] [903,-468] [971,-494] [997,-488] [1072,-481] [1127,-471]`, to the Esquiline Gate.
- **Porticus of Livia is missing.** Corners `[669,-335] [748,-367] [798,-258] [719,-226]`, centre `[733,-296]`, front facing about
  336 degrees onto the Clivus Suburanus, reached by a wide flight of steps.
- **The bathing block of our Baths of Trajan stands in its way.** The garden walls and corner libraries sit on the ruins mapped in
  OpenStreetMap, and the garden's north-east wall is 94 m from the centre, exactly as on Lanciani's sheet. Only the bathing block is wrong:
  its front is at 157 m, 63 m outside that wall. Moved back 63 m it fits inside the garden (about 21 m left behind the hot hall) and leaves
  about 17 m before the Porticus for the Vicus Sabuci. Stanford's precinct of 300 x 216 m fits too. Marble piece 10lm, placed by the Porticus,
  puts the entrance at very roughly 80 m. The furnace passages move with the block; their line is restored, not based on remains.
- **Vicus Sabuci is missing.** From Lanciani: `[719,-219] [746,-232] [793,-254] [831,-272] [862,-273] [892,-303] [939,-341] [981,-388] [1018,-430]`,
  then on to the Esquiline Gate. The first two points lie inside our Baths today.
- **Fountain of Orpheus is missing.** About `[825,-432]`, where the street forks: basins of 5-6 m and twice 2.5-3 m, a portico behind.
- **The Vicus Patricius climbs over a hill** in our ground (31 m to 45 m and back to 34 m). It ran up a valley, so it needs grading.
- The street under Via Panisperna is not in our model; whether it is ancient still has to be checked.

### Where the marble pieces lie

The pieces are turned so that up on the marble is about 139 degrees (south-east) and right is south-west.

| Piece | Place in the model | Sure to about |
|---|---|---|
| 11a, 10opqr, 10lm | fixed by the Porticus of Livia, which all three show | 10 m |
| 11c | the fountain at `[825,-432]` | 20 m |
| 10g | bend of the Clivus Suburanus at `[971,-494]`, where Via di San Martino ai Monti meets Via di San Vito; both street directions agree within about 3 degrees. This is near the Esquiline Gate, not the lower Subura | 15 m |
| 10Aab | just inside the Esquiline Gate, between the two streets | not measured |

## 7. State of the study

Done: photographs of 10g, 11a, 11c, 10opqr, 10lm, 10Aab, 92 and 33abc; sizes; open ground; three engravings; placing.
Open, and not needed for the trial: the true photograph scale (section 5), `lanciani-30.jpg`, the street under Via Panisperna.

**Terms of use.** The photographs belong to Stanford and the City of Rome. They allow viewing and personal research, but not
storing, forwarding or publishing the images. So look and measure, but keep no copies in the project or the README.
Their `robots.txt` asks automated readers to stay out of `fragment.php`, the database search; use the ordinary
`fragment_….html` pages.

## 8. Proposed plan

| | Before (today) | After (proposed) | Evidence |
|---|---|---|---|
| Blocks | one block of 44 x 27 m, repeated | shaped by the streets, about 30-60 m deep; wedges at forks | 10g, 11a, 10lm |
| Main streets | 6 m, cutting across the grid | Clivus Suburanus 9 m, 12 m at forks; Vicus Sabuci 11 m; shops along both sides | 10g, 11a, 11c, 10lm |
| Side streets, alleys | 5 m everywhere | 6 m and 4 m | 10g, 10lm, 11a |
| Street fronts | bays of about 3.3 m | shops 5 m wide, 8 m deep, some with a back room | all Subura pieces |
| Inside the block | solid | courts and yards, about 10-20% of the block | table in section 5 |
| Open ground in all | 30%, all lanes | about 30%, two thirds streets, one third courts | table in section 5 |
| Building types | one | about seven (step 3) | sections 3 and 5 |
| Height | up to six storeys, about 19 m to the eaves | at most five, about 16 m | Trajan's limit of 17.75 m |
| Subura | no Porticus of Livia, Vicus Patricius, Vicus Sabuci or fountain; upper Clivus Suburanus 80-120 m off | all in place | section 6 |
| River warehouses | none of this kind | rooms round a court, back-to-back rows, deep halls behind an arcade, on a straight grid | 92, 33abc |
| Number of houses | 7,262 centre, 10,341 outside | no more than now | our limits |

**2D plan, before and after:** `research/marble-plan/subura-before-after.png` (24 December 2026). "Before" is taken from the
running model; "after" is a prototype of the new layout method. In that window, 720 x 660 m: 820 houses before, 750 after; courts 15% of the
blocks. In the sample of section 5, built ground goes from 70% to 67%. To keep the count down, one house there covers a row of 6 to 12 shops.

**Second 2D plan** (24 December 2026, replaces the first; the trial follows it):

![The Subura before, and the plan traced from the marble](plans/subura.png)

Two changes from the first:

- The carved walls, courts and columns of 10g, 11a, 11c, 10opqr (its part east of the Porticus) and 10lm (without the Baths) are traced in,
  by eye, not checked by laying the tracing over the photographs. Pieces sit within 10-20 m; 10lm had to be turned about 6 degrees to fit the street.
- Each invented lane is chosen to leave the squarest blocks. Blocks with a corner under 55 degrees: 18% in the first plan, 11% now. How
  common such blocks are on the marble has not been measured.

In the window: 695 invented houses plus the traced buildings (820 houses today); courts 16% of the invented blocks; built ground in the
sample 67%.

Steps:

1. **Subura streets and monuments:** the corrections in section 6. First move the bathing block of the Baths of Trajan back 63 m into
   its garden, with its furnace passages (`src/trajanbaths.js`, `src/sites.js`).
2. **New layout method:** main streets divide the land; lanes split it into blocks, crooked in old quarters, straight on flat ground and
   by the river; shops line the streets; the space behind becomes rooms, courts and alleys.
3. **About seven building types:** shop rows with flats above, courtyard apartments, narrow tenements, private houses with
   a garden court, workshops, warehouses, small baths.
4. **Trial in the Subura only,** with before and after pictures and our plan beside the marble. **Stop for approval.**
5. **The centre.** Monuments and present streets stay where they are.
6. **The outer city,** with simpler versions; the warehouses across the river.
7. **Check and document:** walking, speed, phone memory, README pictures, changelog, roadmap. Publish only when asked.

Where a piece's place is known we follow it; the rest is invented in the same style and marked as such.

**Trial, built and polished 24 December 2026.** Pictures: `research/marble-plan/subura-3d-before-after-2.jpg` (the first build is in
`subura-3d-before-after.jpg`).

Built: the bathing block of the Baths of Trajan moved back 63 m, with its furnace passages; the Clivus Suburanus, Vicus Patricius
and Vicus Sabuci; the Porticus of Livia with its stair; the Fountain of Orpheus; blocks with courts; the traced marble buildings.
Houses are at most five storeys.

Polished afterwards:

- **Roofs:** about a fifth of the invented houses have flat terraces, white plaster or brick, some with a room on top.
- **Ground floors:** shop floors step down with the street; walls without a shop get a door or small high windows.
- **Edges:** blocks at the edge are cut back by up to 24 m, and about two in five are given up to the older housing. The Vicus Patricius
  runs on 85 m to the north, on the line of the second plan.
- **Full detail** now reaches 200 m from the Porticus on a computer instead of 240 m, to save time and memory.

| | Before | Trial, polished |
|---|---|---|
| Houses, computer | 17,603 | 17,548 (695 in the trial, 113 courts) |
| Houses, phone version | 15,288 | 15,282 |
| Frame, computer, five views (two runs each) | 11.0-18.9 ms | 12.1-19.9 ms, 0.2-1.5 ms more |
| Stored shapes, computer | 559 MB | 611 MB |
| Stored shapes, phone version | 48.2 MB | 49.2 MB |
| Page memory at its peak, phone version on the Mac (three runs each) | 642, 773, 782 MB | 728, 782, 788 MB |

The phone memory runs overlap, so no clear rise shows, but three runs cannot rule out a small one and no real phone was used. They were made
just before the last trim of 26 houses. Frame times of the phone version on the Mac were slightly longer and very uneven.

Known weak spots: on the east the older housing is thin beside the trial, leaving some empty plots; a few courts may still not be reachable on foot.
Heights and colours of ordinary houses elsewhere have been reshuffled.

**The centre, built 24 December 2026.** Before and after in 3D: `research/marble-plan/centre-3d-before-after.jpg`. The plan it was built from:

![Plan of the centre: invented blocks between the monuments and the main streets](plans/centre.png)

- 1,402 blocks fill the free ground between monuments and known streets. Lanes follow the nearest street or monument and leave the squarest
  blocks they can. **All these blocks and lanes are invented**; no marble was traced here. Only the monuments and main streets rest on evidence.
- 87 larger blocks near the river, south of the Campus Martius, are low courtyard buildings after piece 92. The rows and deep halls of 33abc stand in the outer city (below).
- To save time, distant houses have simpler mouldings, walls round courts get cut-out windows only near the main sights, and courts have few trees.

| | Before | Centre rebuilt |
|---|---|---|
| Houses, computer | 17,603 | 17,521 (7,424 in the centre, 1,360 courts) |
| Houses, phone version | 15,288 | 15,243 |
| Frame, computer, nine views | 10.8-18.3 ms | 11.8-19.5 ms, 0.4-1.6 ms more |
| Stored shapes, computer | 559 MB | 608 MB |
| Stored shapes, phone version | 48.2 MB | 51.3 MB |
| Page memory at its peak, phone version on the Mac (three runs each) | 719, 725, 730 MB | 682, 685, 700 MB |
| Building the city, computer | about 8 s | about 9 s |

Leave a blank page between memory runs: otherwise the page before is still being cleared and adds to the peak. The first new run followed a
desktop page, so its first seconds were left out. No real phone was used.

No house stands on a known street. About 95% of the open ground in the centre can be reached on foot (bridges and river left out of the test); the rest
includes the Tiber Island, raised platforms and some closed courts.

Known weak spots: shapes are most awkward on slopes and in sharp corners.

**Private houses, workshops and small baths, built 24 December 2026.** They stand in the larger blocks of the centre and the Subura, behind the shops.
Before and after in 3D: `research/marble-plan/kinds-3d-before-after.jpg`.

| Type | Number | Modelled on | Invented |
|---|---|---|---|
| Private house | 266 | three equal houses side by side on an engraved piece: shops, a narrow front part, then a colonnaded garden court; about 19-20 m wide by eye | heights, planting, the court with a basin in front |
| Small bath | 101 | piece 10g and [377ab](https://formaurbis.stanford.edu/fragment_377ab.html): an exercise court beside a string of rooms from cold to hot | vaults, domes, windows, chimneys |
| Workshop | 81 | halls on rows of pillars on an engraved piece; the marble does not name their use | the trades: fullers, bakers, carpenters |

- **Where each stands is invented.** Private houses are commoner on the hills, workshops near the river, baths anywhere.
- **How many:** a late Roman list gives the whole city [1,790 private houses, 856 small baths](https://www.csun.edu/~hcfll004/Rome-docs-1.html) and
  [254 bakeries](https://www.tertullian.org/fathers/chronography_of_354_14_regions_of_rome.htm). The centre is very roughly a fifth of the city, so about 360 houses and 170 baths
  would be its share. Ours has fewer, because only large and fairly level blocks have room. The list is about 170 years later than our city, and its figures are debated.
- Every entrance (309 blocks) was walked through by a test. The rooms of the baths and houses stay closed.

**Polished the same day.** Before and after: `research/marble-plan/kinds-3d-before-after-2.jpg`.

- Gardens have crossing gravel paths, hedged beds of earth, shrubs and sometimes a statue facing the entrance; a narrow garden has two long beds instead.
- Houses along an entrance front share one height and one roof where the street allows it, so the roof runs on over the way in.
- A narrow court has one columned walk, on the entrance side, instead of walks all round. Private houses are at least about 16 m wide, nearer the engraving.

| | Centre rebuilt | With the new types, polished |
|---|---|---|
| Houses, computer | 17,521 | 17,125 |
| Houses, phone version | 15,243 | 14,871 |
| Stored shapes, computer | 608 MB | 605 MB |
| Stored shapes, phone version | 51.3 MB | 52.7 MB |

**House fronts, the same day.** Before and after: `research/marble-plan/houses-textures-before-after.jpg`.

- Plaster is smoother and warmer, with brush marks, hair cracks and small chips in place of large grey patches. Wood has grain; shutters, doors and closed shops are boarded.
- Near the main sights, shops have stone thresholds, brick relieving arches and lighter rooms, many walls have a painted base, and some windows have pots of herbs or bedding.
- Further off, where shops are only painted on, they show jars, counters, cloth or closed boards instead of black openings.
- To pay for this, trees more than 450 m away (200 m on phones) cast no shadow, and bushes are drawn only within 280 m (110 m on phones).
- All of these details are invented, in the general manner of Pompeii, Herculaneum and Ostia; none comes from the marble.

| | Original city | Types, polished | With the new fronts |
|---|---|---|---|
| Frame, computer, nine views | 9.3-15.2 ms | 10.6-17.6 ms | 10.2-16.6 ms, 0.4-1.4 ms over the original |
| Stored shapes, computer | 559 MB | 605 MB | 628 MB |
| Stored shapes, phone version | | 52.7 MB | 53.4 MB |

Frame times are the fastest tenth of the frames, one run of each version in the same session.

Page memory of the phone version on the Mac, at its peak: 854 and 820 MB with the new fronts, against 1,056 and 639 MB for the original city. The 1,056 may include what was
left of the page before it. Earlier runs disagreed too, so **it is not shown that phone memory is no higher than before**. No real phone was used.

A test of the known streets finds 41 blocked points, against 32 in the original city. The nine extra are all at the Fountain of Orpheus, which stands where the street forks.

**House fronts refined, the same day.** Before and after: `research/marble-plan/houses-textures-before-after-2.jpg`.

- Painted ground floors in the centre take the colour of the house above; their base is red, ochre or left plain. One shared material does this, so it adds no drawing calls for each colour.
- There are eight painted shops instead of four, among them a baker, a greengrocer and a stair to the flats. On a computer each shop is picked by lot, never the same twice running; on a phone they come in pairs.
- Cloths under the windows hang in folds, in faded stripes.
- At this step the outer city kept its layout and its pale ground floors. It shares the painted textures, so its shops and cloths changed too.

| | Original city | Before this step | Refined |
|---|---|---|---|
| Frame, computer, nine views | 9.5-16.1 ms | 10.5-17.8 ms | 10.3-17.4 ms, 0.5-1.7 ms over the original |
| Stored shapes, computer | 559 MB | 628 MB | 640 MB |
| Stored shapes, phone version | | 53.4 MB | 54.2 MB |
| Peak page memory, phone version on the Mac, two loads each | 832 and 792 MB | | 735 and 799 MB |

Page memory was level in these runs, but earlier runs disagreed, and no real phone was used.

Known weak spots: goods in the painted shops looked flat from close by (since given depth, see section 8); on steep streets the houses beside an entrance still differ in height;
heights and colours of other houses in the centre were reshuffled when the types were added.

**The outer city, built 24 December 2026.** Before and after: `research/marble-plan/outer-3d-before-after.jpg`.

![Plan of the outer city: invented blocks between the great roads, warehouses on both banks by the river port](plans/outer.png)

- 1,500 blocks replace the repeated grid: joined houses round courts, along the great roads, lower towards the edge of the city. 184 more plots are walled kitchen gardens.
- It is a simpler version of the centre: every front is painted, and there are no private houses, baths or workshops.
- 78 warehouse blocks stand by the river port and on the bank across from it: 47 round a court (piece 92), 20 in rows of rooms back to back and 11 as deep halls behind an arcade (33abc).
  Their layouts come from the marble; their places are invented. Building up the far bank is our guess, because pieces 33abc and 92 are placed across the river.
- **All blocks and lanes are invented.** The great roads, river and monuments are as they were.
- Large courts are fitted out by lot: lean-tos on posts, sheds, kitchen beds, stacks of timber and jars; warehouse courts hold goods. The large courts of the centre have them too. All of it is invented.
- In the north-east the gardens of Sallust run on past the edge of the centre in uneven bays, and houses stand up to it, so the straight line is gone. How far the gardens really reached there is not known to us.
- The blocks also fill a strip up to 60 m wide inside the edge of the centre, so the two run into each other.
- The paving of the great roads outside the centre was wrong: its relief was drawn at twice the size of its stones, and every strip started the pattern afresh. Both are corrected.

| | Original city | Centre finished | Outer city rebuilt |
|---|---|---|---|
| Houses, computer | 17,603 | 17,125 | 14,722 |
| Houses, phone version | 15,288 | 14,871 | 14,393 |
| Frame, computer, twelve views, two runs | 6.8-15.8 ms | | 6.8-17.5 ms, at most 2.4 ms over the original |
| Stored shapes, computer | 559 MB | 640 MB | 623 MB |
| Stored shapes, phone version | 48.2 MB | 54.2 MB | 56.8 MB |
| Peak page memory, phone version on the Mac, two loads each | 667 and 638 MB | | 717 and 624 MB |

There are fewer houses because each is larger. The limit of about 2 ms is reached: of the last two runs, one was 2.4 and 2.2 ms over in two views, the other at most 1.9. The court fittings themselves made no measurable difference against the version before them. Phone memory overlaps but is not shown to be level, and no real phone was used.

**Hidden pieces skipped afterwards** (`src/hidden.js`). Time per frame while walking, on this Mac at 2560 x 1600, without and with it: Via Lata 20.8 and 13.2 ms, Subura street 15.9 and 12.9, Porticus of Livia 24.3 and 20.1, Forum 27.7 and 26.8, high above the city 27.1 and 26.2, across the river 26.5 and 26.5. The difference from the original city was not measured again.

**Shadows kept afterwards** (`src/shadows.js`). Average time per frame while moving, on this Mac at 2560 x 1600, without and with it: Forum from the ground 19.4 and 12.0 ms, Forum from above 26.0 and 16.8, Via Lata 15.4 and 8.9, Subura street 15.5 and 8.6, high above the city 25.8 and 19.6, Porticus of Livia 21.0 and 15.4, across the river 26.7 and 20.1. These are averages, taken when all four maps were still drawn again in one frame every few metres of walking; such a frame took 18 to 39 ms (median per view), a visible hitch. Maps that go out of date because something changed version are now drawn one a frame. Slowest single frame in 180 while walking, without keeping shadows and with it: Forum from the ground 42 and 30 ms, Subura street 34 and 28, Via Lata 30 and 27, Forum from above 38 and 35, high above the city 40 and 37. Phone version on this Mac: 4 to 7 ms less in five views. Not tried on a real phone.

No known street is newly blocked. The great roads have 4 blocked points out of about 10,400 tested. In a sample of 1,000 x 900 m in the south, 99% of the open ground can be reached on foot.

**Compared with the original city again**, after both savings: average time per frame while moving, three runs each in turn, original and then: Forum from the ground 24.1 and 13.0 ms, Via Lata 18.1 and 9.3, Forum from above 24.5 and 17.8, Subura street 15.7 and 10.0, high above the city 25.7 and 20.0, Porticus of Livia 20.7 and 15.7, across the river 25.0 and 23.0. It is now faster than the original in all seven.

**Specks on walls.** Walls at about 45° to the compass showed fine specks, first put down to low sun. They had nothing to do with light: the stains (`weatherPatch` in `src/materials.js`) are laid along the wall's main direction, and that was worked out for each pixel from places too coarse to agree on, so two patterns of stains were mixed. The direction is now settled once for the whole face. In 30 places at three hours, lone pixels on the worst wall fell from 797 to 30; speed and memory are unchanged. Picture: `research/marble-plan/specks-before-after.jpg`.

**Awnings, hedges, sheds and stacks** (`src/fittings.js`), all invented. Picture: `research/marble-plan/fittings-before-after.jpg`. Each step was timed on its own in eleven views, two runs or more:

| | Before | Awnings | and hedges | and sheds, stacks |
|---|---|---|---|---|
| Subura street | 9.5 ms | 8.6-8.8 ms | 8.9 ms | 9.0-9.5 ms |
| Beside a garden | 8.7-8.8 ms | 8.2 ms | 8.3-8.5 ms | 8.3-8.4 ms |
| Across the river | 21.5-22.0 ms | 21.7-22.7 ms | 21.0-21.8 ms | 21.2-21.3 ms |
| Stored building shapes, computer | 592 MB | 598 MB | 600 MB | 653 MB |

The differences in time are no larger than those between two runs of the same version. The phone version keeps 54 MB of shapes, as before, and its times are level. On a phone, sheds are simple and stacks away from the main sights are still boxes. The number of houses is unchanged.

**Depth in the painted shops, and full warehouse courts**, all invented. Picture: `research/marble-plan/shops-courts-before-after.jpg`.

- Painted shops (`shopWall` and `shopColours` in `src/materials.js`): beside the painting there is a second picture that says how far back each thing stands and how thick it is. Within 40 m the line of sight is followed in through the opening until it meets something; the effect fades out by 70 m. No shapes are added.
- Warehouses (`goods` and `lane` in `src/subura.js`): 956 lots of jars, timber, crates, sacks and carts, in rows in the courts and along the middle of the long yards. They count as obstacles only once the trees are planted, so that no tree elsewhere moves; the few trees that stood in a lot are gone.

Average time per frame while moving, two runs each in turn, 14 views in all:

| | Before | Shops | and courts |
|---|---|---|---|
| Painted shop filling the screen | 5.8-6.4 ms | 6.2-6.7 ms | 6.1-6.6 ms |
| Warehouse yard | 7.3 ms | 7.1-8.0 ms | 7.1-7.3 ms |
| Subura street | 8.0 ms | 8.1-9.1 ms | 8.5-8.8 ms |
| Across the river | 19.4-20.0 ms | 20.1-20.7 ms | 20.3-20.6 ms |
| Stored building shapes, computer | 653 MB | 653 MB | 668 MB |
| Stored building shapes, phone version | 54 MB | not measured | 57 MB |

With both changes no view is more than 1 ms slower. On foot, only the ground under the goods is lost (5,499 of 24.7 million points, in patches of at most 10 m²); the 53 known streets and 15 jump-to places are as before (computer version).

**Rounder goods, yard floors and jars**, built 26 December 2026, all invented. Picture: `research/marble-plan/goods-floors-jars-before-after.jpg`.

- Jars (`jars` in `src/fittings.js`): more sides, a lip and a round mouth; on a computer wine jars have two handles. They stand where they stood.
- Bare earth (`earth` in `src/materials.js`): grit from the sand photograph already in `textures/`, and two sizes of stones worked out from the place on the ground. It evens out with distance, and covers the whole city.
- Painted shops: the second picture now also says which way round things lean, so that fruit, jars and baskets are lit as round. The back wall is drawn on its own, without ragged edges. For each point the way back to the sun is followed out to the front, so sunlight falls in through the opening only.

Average time per frame while moving, at 2560 x 1600, two or more runs each: no view of 14 is more than 1 ms slower on average (computer), and the phone version is level (one run). Stored building shapes grow from 668 to 704 MB on a computer, all from the jars, and stay at 58 MB on the phone version. The number of houses is unchanged. The walking test was not repeated, as nothing was moved.

**Depth in the painted upper floors**, built 26 December 2026, all invented. Picture: `research/marble-plan/upper-floors-before-after.jpg`.

- Windows (`insulaWall` and `flatFronts` in `src/materials.js`): beside the painting there is a second picture of depths, as in the shops (`depthPicture`). Frames, lattices and shutters stand back in the wall; sills, folded shutters, mouldings, pots and hanging cloths stand out by up to 14 cm. Within 35 m the line of sight is followed, and the way to the sun, so that they throw shadows on the wall; the effect fades out by 60 m. No shapes are added.
- Walls: within 12 m the painted plaster has the same grain as the plaster of the houses with built windows, fading out by 34 m. Fallen plaster shows bricks in courses.
- Corrected along the way: in the painted shops the sun came in from the wrong side.

Average time per frame while moving, two runs of each version in 15 views: no view is more than 0.6 ms slower on average (computer); on the phone version the differences are as small (one or two runs). Loading takes about half a second longer on a computer. Stored building shapes and the number of houses are unchanged; the larger pictures take more graphics memory, by estimate 35 to 40 MB on a computer.

Known weak spots: from very close by the edges of shadows and sills are slightly stepped; things standing out are cut off at the corner of a house; the rooms behind the windows are dark and empty.

Before and after the courts and the north-east edge were polished: `research/marble-plan/outer-3d-before-after-2.jpg`.

Known weak spots: the grass of the gardens changes texture along a line at the edge of the centre.

**Limits**

- Phone memory no higher than now. The last test runs of the phone version on the Mac peaked at about 1,100–1,200 MB for
  the page and 1,180–1,260 MB for graphics. Single runs vary a lot, so compare several of both versions.
- Computer: at most about 2 ms more per frame. If it goes over, save work that is not seen (hidden buildings, shadows, drawing calls); do not lower detail or quality.
- It must still work well on both computer and phone, and the loading bar must keep telling the truth.
- Some courtyards and alleys can be walked; flats stay closed.

## 9. Where things are in the code

- `src/city.js`: `front` for detailed street fronts, `buildStreets`.
- `src/subura.js`: `buildCentre` and `buildSubura`: houses and courts from block outlines, the Porticus of Livia, the Fountain of Orpheus.
- `src/kinds.js`: private houses, small baths and workshops: which block gets which, its layout and what stands in the court. `src/outline.js`: helpers for outlines.
- `src/suburaplan.js`: its outlines, generated by `research/marble-plan/subura-city.mjs` (which git ignores).
- `src/centreplan.js`: outlines for the rest of the centre, generated by `research/marble-plan/centre-city.mjs`.
- `src/outer.js`: `buildOuter` (lanes, garden plots, tombs, farms); its houses and warehouses are `buildPlain` in `src/subura.js`.
- `src/outerplan.js`: outlines and lanes of the outer city, generated by `research/marble-plan/outer-city.mjs`.
- `src/sites.js`: `ROADS`, monuments and their plots. If one point of a road has a third value
  (its exact level), all its points need one.
- `src/terrain.js`: ground levels, `padAt`, `roadDist`, `noHouse`, and `Solids` for walking.
- `src/areas.js`: full detail near the visitor, simple versions further off. `src/device.js`: phone and computer settings.
- `src/nearby.js`: the smallest detail on the street fronts (tiles, rafters, brackets, signs, goods), all invented, made only around the visitor.
  Signs and goods follow what is painted in the shop beside them (`TRADES`); shops built as real rooms get a trade by chance.
- `src/main.js`: order of building and the loading bar. `?mobile` shows the phone version, `?sdr` turns HDR off.

## 10. Files kept on this computer

In `research/marble-plan/`, which git ignores:

- `engraving-1.jpg`, `engraving-2.jpg`, `engraving-3.jpg`: 18th-century engravings of the pieces, public domain
- `lanciani-23.jpg` (Subura and Esquiline), `lanciani-30.jpg` (not studied yet): survey of about 1900, public domain
- `marble-housing.jpg`: four enlarged housing pieces from the engravings
- `housing-compare.jpg`: our plan beside OpenRome's
- `subura-before-after.png`, `.svg`: the 2D plan; drawn by `subura-plan.mjs` from `subura-today.json` (house outlines exported from the model)
- `subura-before-after-2.png`, `.svg`: the second 2D plan; drawn by `subura-plan-2.mjs`, with the traced walls in `marble-trace.mjs`
- `subura-3d-before-after.jpg`: the trial, four views before and after
- `subura-3d-before-after-2.jpg`: the same views after polishing
- `docs-plans.py`: adds the titles, keys and labels to the plans shown in `docs/plans/`
- `subura-city.mjs`: turns the second plan into `src/suburaplan.js`
- `centre-city.mjs`: lays out the centre from `centre-ground.json` (free ground, heights and streets exported from the model) and draws `centre-plan.svg`, `.png`
- `centre-3d-before-after.jpg`: the centre, four views before and after
- `outer-city.mjs`: lays out the outer city from `outer-ground.json` and draws `outer-plan.svg`
- `outer-3d-before-after.jpg`: the outer city, four views before and after
- `outer-3d-before-after-2.jpg`: courts and the north-east edge before and after polishing, four views
- `kinds-3d-before-after.jpg`: private houses, a small bath and a workshop, four views before and after
- `kinds-3d-before-after-2.jpg`: the same types before and after polishing, three views
- `shops-courts-before-after.jpg`: painted shops and warehouse yards before and after, six views
- `upper-floors-before-after.jpg`: painted upper floors before and after, four views
- `goods-floors-jars-before-after.jpg`: shop goods, yard floors and jars before and after, four views
- `specks-before-after.jpg`: walls with and without specks, three places
- `fittings-before-after.jpg`: awnings, hedges, a shed, timber and jars, before and after
- `nearby-detail-before-after.jpg`: street detail made only around the visitor, without and with, four views
- `signs-goods-before-after.jpg`: the varied signs and goods, three streets before and after, and twelve kinds up close
- `houses-textures-before-after.jpg`: house fronts before and after the new textures, three views
- `houses-textures-before-after-2.jpg`: the fronts before and after refining, three views
- `osm-subura-streets.json`: the streets used in section 6 (© OpenStreetMap contributors)

## Sources

- [Stanford Digital Forma Urbis Romae Project](https://formaurbis.stanford.edu/): piece descriptions and the
  [essay on the map](https://formaurbis.stanford.edu/docs/FURmap.html)
- [The Lost Architecture of Ancient Rome](https://www.penn.museum/sites/expedition/the-lost-architecture-of-ancient-rome/), Expedition Magazine, Penn Museum
- Wikipedia: [Forma Urbis Romae](https://en.wikipedia.org/wiki/Forma_Urbis_Romae), [Insula (building)](https://en.wikipedia.org/wiki/Insula_(building))
- Wikimedia Commons: [Lanciani, sheet 23](https://commons.wikimedia.org/wiki/File:Rodolfo_Lanciani_-_Forma_Urbis_Romae_-_Tavola_23.jpg), and the engravings of the pieces
- OpenStreetMap, for the streets
