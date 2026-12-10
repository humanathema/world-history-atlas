# World History Atlas — Pixel Art Asset Spec & Gemini Online Prompt Pack

Drop generated PNGs into `viewer/assets/sheets/` using the exact filenames below.
Once placed, `viewer/app.js` can slice them directly on the HTML5 Canvas with `ctx.imageSmoothingEnabled = false` (crisp pixel art at every zoom!).

---

## Global Style Lock (Include in Every Prompt)
- **Perspective:** **STRICT 90-DEGREE STRAIGHT-DOWN NADIR SATELLITE VIEW** (looking 100% vertically straight down like Google Earth / architectural site plan / *Factorio* / *RimWorld* — **ZERO isometric angle, ZERO 3/4 tilt, ZERO visible building side-walls or sideways trees!** You only see rooftops, tree canopies from straight above, and flat ground!).
- **No Baked-In Roads:** Field/forest tiles must contain **pure ground texture only** (no winding roads or houses baked inside field tiles — our map draws the real historical roads separately!).
- **Palette:** Muted satellite-earth tones (warm limestone, terracotta, slate, deep forest moss, sunlit ochre, river navy), subtle soft contact shading from top-left.
- **Background:** Flat solid `#FF00FF` (pure magenta) for isolated building/unit sprites; seamless edge-to-edge repeating texture for ground tiles.
- **Grid:** Exact uniform grid with zero text labels, zero borders/frames.

---

## Sheet 1: Ground-Truth Agricultural & Landscape Patchwork Tiles (`sheets/landscape_fields_32.png`)
**Layout:** `4 columns × 4 rows` (`16` seamless edge-to-edge `32×32` ground tiles, **no magenta background**).
**Purpose:** Driven by real `hyde_clear.bin` cropland density, slope, and climate biome so the countryside forms a coherent historical agricultural patchwork instead of random blotches.

> **Gemini Prompt (Strict 90° Straight-Down Satellite Pixel Art — Zero Tilt, Zero Baked Roads):**
> Create a crisp pixel-art satellite ground texture atlas arranged in a strict 4x4 grid of 16 SEAMLESS TILEABLE square textures (no borders, no grid lines, no text). STRICT 90-DEGREE STRAIGHT-DOWN NADIR VIEW (looking vertically down from directly overhead like Google Maps satellite imagery — NO isometric tilt, NO 3/4 angle, NO horizon, NO roads or houses inside the field tiles):
> Row 1 (European & Temperate Farming): [1] Straight-down medieval plowed strip fields in muted golden-wheat and dark brown furrows; [2] Straight-down green grass pasture divided by thin gray stone hedgerows; [3] Straight-down dense forest tree-canopy tops (circular green foliage crowns from directly above); [4] Straight-down modern 21st-century large rectangular plowed farmland & green crop circles.
> Row 2 (Mediterranean & Arid): [5] Straight-down rows of round olive tree canopies on warm dry ochre soil; [6] Straight-down Nile/Mesopotamian geometric rectangular irrigated green-and-ochre mud basins separated by thin blue canals; [7] Straight-down dry rocky semi-arid scrub earth; [8] Straight-down desert sand ripples with circular palm-tree crowns around a small blue pool.
> Row 3 (East & South Asia): [9] Straight-down emerald flooded rice paddy terraces; [10] Straight-down lush tropical river-delta green crop patchwork; [11] Straight-down dense dark-green highland tea rows; [12] Straight-down thick tropical jungle canopy tops.
> Row 4 (Steppe & Alpine): [13] Straight-down golden-sage steppe grassland texture; [14] Straight-down sunlit Mediterranean vineyard rows; [15] Straight-down mottled temperate meadow & bushes; [16] Straight-down rocky gray-and-white alpine ridge texture.
> Seamless repeating textures, muted natural earth tones, crisp pixel art, zero tilt, zero text.

---

## Sheet 2: Era-Evolving Urban Building Blocks — Europe & Mediterranean (`sheets/cities_eur_med_32.png`)
**Layout:** `5 columns (Eras) × 4 rows (Building Types)` on solid `#FF00FF` magenta background.
**Purpose:** Lets cities like Rome, Paris, London, Trier, Florence, and Constantinople visibly **evolve from Antiquity → Medieval → Early Modern → Industrial → 21st Century** as you scrub time!

> **Gemini Prompt:**
> Create a crisp 16-bit pixel art sprite sheet arranged in a strict 5-column by 4-row grid on a flat solid #FF00FF magenta background (no grid lines, no text, no labels, zero cast shadows outside cells). Strict top-down 3/4 orthographic strategy-map view, light from top-left, muted historical earth palette:
> Columns represent 5 historical eras from left to right: Col 1 = Classical Antiquity (Roman terracotta roofs, marble/limestone), Col 2 = Medieval (slate/timber roofs, stone walls), Col 3 = Early Modern Renaissance (red-brick/plaster, bastions, domes), Col 4 = Industrial 19th Century (soot-brick factories, chimneys, mansard blocks), Col 5 = 21st Century Modern (concrete/glass mid-rise and sleek towers).
> Row 1 (Monumental Core): [1] Roman forum & colonnaded temple; [2] Gothic stone cathedral & belltower; [3] Renaissance domed palace & plaza; [4] Grand 19th-century stone railway terminal & clocktower; [5] Modern glass civic center & skyscraper cluster.
> Row 2 (Fortification / Power): [1] Roman castrum stone gatehouse & wall; [2] Medieval stone castle keep & crenellated curtain wall; [3] Early Modern star-fort bastion (trace italienne); [4] Brick Victorian barracks / industrial water tower; [5] Modern metropolitan ring-road interchange & stadium.
> Row 3 (Dense Urban Housing Block): [1] Roman insulae courtyard apartments with terracotta roofs; [2] Tight medieval half-timbered townhouses around narrow lane; [3] Early Modern merchant townhouses with courtyard; [4] Dense Industrial rowhouses & brick tenements; [5] Modern apartment blocks with rooftop HVAC and green courtyards.
> Row 4 (Craft / Trade / Suburb): [1] Roman aqueduct arch & amphitheatre; [2] Watermill, market stalls & abbey cloister; [3] Canal warehouse & shipyard dock; [4] Brick textile mill with smokestack & rail yard; [5] Suburban detached houses & solar-roofed tech park.
> Crisp pixel edges, uniform scale across all sprites, zero text.

---

## Sheet 3: Era-Evolving Urban Building Blocks — Islamic, East Asian, South Asian & Steppe (`sheets/cities_global_32.png`)
**Layout:** `4 columns (Civilizations) × 4 rows (Core, Fort, Housing, Trade/Rural)` on solid `#FF00FF` magenta background.

> **Gemini Prompt:**
> Create a crisp 16-bit pixel art sprite sheet arranged in a strict 4-column by 4-row grid on a flat solid #FF00FF magenta background (no grid lines, no text, no labels). Strict top-down 3/4 orthographic strategy-map view, light from top-left, muted natural historical palette matching satellite earth tones:
> Col 1 (Islamic / MENA — Damascus, Baghdad, Cairo): [Row 1] Courtyard mosque with turquoise dome & slender minarets; [Row 2] Mud-brick & sandstone citadel fortress; [Row 3] Flat-roofed mudbrick courtyard houses & covered bazaar; [Row 4] Desert caravanserai inn with camels.
> Col 2 (East Asian / Japanese & Chinese — Kyoto, Chang'an, Nara): [Row 1] Imperial wooden palace & tiered pagoda with sweeping curved tiled roofs; [Row 2] Stone-base Japanese castle keep (tenshu) / Chinese city gatehouse; [Row 3] Courtyard siheyuan / machiya wooden townhouses; [Row 4] River harbor junk dock & shrine torii gate.
> Col 3 (South Asian / Indic — Delhi, Varanasi, Angkor): [Row 1] Carved sandstone stepped temple tower (shikhara / stupa); [Row 2] Red-sandstone palace fort with chhatri domes; [Row 3] Terracotta-and-plaster courtyard cluster & stepwell; [Row 4] Spice bazaar & river ghat steps.
> Col 4 (Eurasian Steppe Nomad — Xiongnu, Göktürk, Mongol Ordo): [Row 1] Grand golden-topped royal khan yurt (ger) with horse-tail banners (tugh); [Row 2] Circular felt-yurt nomadic camp (ordo) with wooden wagon ring; [Row 3] Horse herd corral & pastoral tents; [Row 4] Yam horse-relay waystation post with signal beacon fire.
> Crisp pixel art, uniform scale, no anti-aliasing blur, zero text.

---

## Sheet 4: Connected Road, Street, River-Bridge & Rail Autotile Set (`sheets/roads_streets_16.png`)
**Layout:** `4 columns × 4 rows` (`16` modular road/street pieces on `#FF00FF` magenta background) — **STRICT 90-DEGREE STRAIGHT-DOWN NADIR VIEW** so roads lie flat on top of Sheet 1's nadir terrain!

> **Gemini Prompt (Strict 90° Straight-Down Nadir):**
> Create a crisp 16-bit pixel art modular road and street tileset arranged in a strict 4x4 grid on a flat solid #FF00FF magenta background (no grid lines, no text). STRICT 90-DEGREE STRAIGHT-DOWN NADIR VIEW (looking vertically straight down like Google Maps — zero isometric tilt, zero 3/4 angle):
> Row 1 (Dirt Country Track / Bronze Age Trail): [1] straight horizontal, [2] 90-degree curve, [3] T-junction, [4] 4-way crossroads.
> Row 2 (Roman Paved Stone Via / Medieval Cobblestone): [1] straight horizontal, [2] curve, [3] T-junction, [4] stone-arch river bridge.
> Row 3 (Early Modern Avenue & Urban Street Grid): [1] tree-lined boulevard, [2] cobblestone city plaza intersection, [3] canal embankment street, [4] fortified stone city gatehouse straddling road.
> Row 4 (Industrial & 21st Century Transport): [1] 19th-century twin-track railway with wooden ties, [2] curved railway track, [3] modern asphalt 2-lane highway with subtle lane markings, [4] modern urban street crossroads with crosswalks.
> Crisp pixel art, uniform tile edges centered at midpoints so pieces connect seamlessly, zero text.

---

## Sheet 5: Playable Campaign Characters, Armies, Caravans & Ships (`sheets/units_characters_24.png`)
**Layout:** `4 columns × 4 rows` (`24×24` sprites on `#FF00FF` magenta background) for **Story / Campaign Mode** protagonists, dynastic envoys, armies, and maritime trade!

> **Gemini Prompt:**
> Create a crisp 16-bit pixel art strategy-game unit and character sprite sheet in a strict 4x4 grid on a flat solid #FF00FF magenta background (no grid lines, no text). Top-down 3/4 RPG/strategy view, readable silhouettes at small sizes, muted regal colors with crisp dark outlines:
> Row 1 (Monarchs & Dynastic Protagonists): [1] Bronze Age pharaoh/king figure with gold crown; [2] Classical Roman general/consul in crimson cloak; [3] Medieval European king/Carolingian monarch on horseback with crown & banner; [4] Renaissance/Early Modern sovereign envoy & royal carriage.
> Row 2 (Armies & Steppe Riders): [1] Classical hoplite / Roman legionary cohort with shields; [2] Medieval armored knight cavalry with lance & heraldic pennant; [3] Steppe nomadic horse-archer band on swift ponies; [4] Early Modern musket/cannon regiment.
> Row 3 (Trade, Scholarship & Faith): [1] Silk Road camel caravan laden with bales; [2] Medieval hooded monk / scholar scribe holding manuscript scroll; [3] Merchant wagon with oxen; [4] Royal wedding envoy carrying golden ring & heraldic shield.
> Row 4 (Historical Ships): [1] Phoenician / Greek wooden trireme galley with striped sail; [2] Medieval cog / caravel sailing ship; [3] East Asian wooden junk with ribbed battened sails; [4] 19th-century steamship with funnel.
> Crisp pixel art, distinct readable silhouettes, zero text.
