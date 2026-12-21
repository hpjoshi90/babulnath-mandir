# Babulnath Mandir — Phase 2b Visual Audit (Ground-Truth Photos & Walkthrough Videos)

## Inspected Ground-Truth Sources (`docs/refs/`)
- **Wikimedia Commons (12 real architectural photos):**
  - `wiki_12_Babulnath_Entry_Gate.jpg` & `wiki_01_Babulnath_temple_malbar_hills1.JPG` & `wiki_02_Babulnath_temple_malbar_hills2.JPG` — Babulnath Road heritage double-arched stone entry gate, vermilion Devanagari signage, flanking sub-shrine, flower stalls
  - `wiki_03_Babulnath_Temple.JPG` — Top of the dark basalt 108 steps arriving under the carved white marble cusped entrance arch with stainless handrail & maroon "ॐ नमः शिवाय" plaque
  - `wiki_09_Babulnath_Temple.jpg` & `wiki_11_Babulnath_Temple_Mumbai.jpg` — Tall steep ivory/blush-white Nagara Shikhara, stacked miniature jharokha balconies, crenellated parapet with seated deity statues, scalloped colonnade, lower flat-roofed white portico, and tall carved stone Deepstambh
  - `wiki_04_Babulnath_Temple2.JPG` & `wiki_05_Babulnath_Temple3.JPG` — Enclosed courtyard paving (terracotta/red-brown and grey basalt stone), white portico with carved elephant-bracket plinths, pillared side mandapa with brass-clad sub-shrine doors
- **YouTube Walkthroughs (15 extracted key frames):**
  - `AmvfIAUBvB0` ("A Peaceful Walk to Babulnath Mandir"): dark basalt 108 steps with stainless-steel side/center rails & basalt retaining walls (`_02`), tall pale blush-white shikhara with twin Deepstambhs and Mangalore-tile pavilions (`_04`), open pillared sabhamandap seating looking across the courtyard (`_05`)
  - `AA7lAflOApI` ("Babulnath Mandir Mumbai Full Tour & History"): Babulnath Road approach & steel-framed covered queue shed (`_02`), glass-enclosed Banyan/Devi shrine (`_03`), the famous **₹1 Lift** collapsible-grille elevator inside its tiled shaft tower (`_04`), covered upper skybridge gallery with white knee-walls, terracotta tiled floor & framed heritage photos leading to the courtyard (`_05`), enclosed courtyard with twin Deepstambhs, yellow-gold double doors & white dharamshala (`_06`)

---

## Concrete Structural Corrections (Phase 2 -> Phase 2b)

### 1. Real Color Palette & Materiality (`src/textures.js`, `src/temple.js`, `src/terrain.js`)
- **Problem in Phase 2:** The temple, entrance gate, and courtyard look overly warm/yellow-tan sandstone, and the approach sits on bare green grass.
- **Real Babulnath Mandir:**
  - **Main Temple & Sabhamandap:** Bright **pale ivory-white / soft warm off-white marble & lime-plaster** (`#f2ece4` / `#e9e2d8` with subtle blush-cream stone relief on the upper Shikhara `#ebd9ca`), accented with **soft terracotta/coral trim motifs** on the lower portico cornice and dark shadowed interior arches.
  - **Entry Gate & Lower Retaining Walls / 108 Steps:** Weathered **greyish-buff Mumbai basalt & trapstone** (`#7d786d` / `#5c5953` for steps & retaining walls, `#9c9482` weathered stone for the heritage entry gate).
  - **Approach & Courtyard Ground:** Replace bare green lawn right around the entrance & base of steps with **paved dark-grey Mumbai asphalt / stone road & footpath** along Babulnath Road, and **terracotta-red/warm grey stone courtyard paving** around the white marble sanctum plinth. Keep lush Malabar Hill trees & foliage on the hillside slopes behind/beside the temple.

### 2. Heritage Double-Arched Babulnath Road Entry Gate (`src/temple.js`)
- **Problem in Phase 2:** Single cream-colored arch with a flat painted plaque.
- **Real Babulnath Mandir:**
  - **Double-arched weathered grey-buff stone gateway** (two wide cusped scalloped arches side by side separated by a central masonry pier with a small covered shrine niche and "ॐ नमः शिवाय" plaque).
  - **Bold raised vermilion/saffron 3D Devanagari lettering "श्री बाबुलनाथ मंदिर"** mounted directly along the top entablature cornice (bright `#e84a1c`), flanked by two compact pointed stone shikhara finials on the end piers.
  - Add a **weathered stone flanking sub-shrine with small shikhara** right beside the right side of the gate, and keep the vibrant marigold/bilva-patra/coconut flower stalls clustered tightly along the paved road approach.

### 3. Famous ₹1 Lift Tower & Covered Upper Skybridge Gallery (`src/temple.js`, `src/details.js`)
- **Problem in Phase 2:** Completely missing!
- **Real Babulnath Mandir:**
  - Immediately to the **left (west) side of the 108-step approach**, build the iconic **₹1 Lift complex**:
    - **Lower Entrance Booth & Queue Shed** at street level (steel-framed corrugated shelter canopy, small "₹1 LIFT / लिफ्ट" signboard, stainless-steel queue rails).
    - **Vertical Lift Shaft Tower** rising from street level up to the courtyard elevation, clad in warm cream/peach exterior plaster & stone base with visible **dark bronze collapsible scissor-grille elevator doors** at the bottom and top landings.
    - **Covered Upper Skybridge / Gallery Corridor** connecting the top of the lift tower straight into the temple courtyard, featuring white knee walls, terracotta tiled floor, clerestory openings, sloped roof, and framed heritage temple pictures along the interior walls.

### 4. Authentic 108 Dark Basalt Steps & Continuous Shelter Shed (`src/temple.js`)
- **Problem in Phase 2:** Light cream steps with brass rails and low dark-brown pagoda-like roof.
- **Real Babulnath Mandir:**
  - **Dark grey weathered basalt stone steps** flanked by heavy dark basalt retaining walls.
  - **Brushed stainless-steel tubular handrails** along both sides AND down the center dividing up/down foot traffic.
  - **Continuous light steel-framed corrugated shelter canopy** covering the stair ascent, transitioning at the top directly into the **bright white carved marble cusped Sabhamandap entrance arch** with a hanging maroon/gold **"ॐ नमः शिवाय"** signboard.

### 5. Tall Steep Ivory-White Nagara Shikhara, Crenellated Parapet & Twin Carved Deepstambhs (`src/temple.js`)
- **Problem in Phase 2:** Stubby beige shikhara, open low balustrade around the courtyard, and no Deepstambh towers.
- **Real Babulnath Mandir:**
  - **Tall, steep curvilinear Gujarat-Nagara Shikhara** (at least 1.5–1.7× taller and steeper than Phase 2, rising ~19–21 m above the courtyard floor) in pale blush-ivory/white carved stone, featuring dense vertical ribs, stacked projecting **miniature jharokha balconies** up each cardinal face, clustered urushringa sub-spires, golden kalash finial, lightning mast, and swaying saffron dhvaja.
  - **Continuous white crenellated roof parapet** wrapping the Sabhamandap & main temple roof, topped at regular intervals with **sculpted seated deity/Nandi roof statuettes** and a **lower flat-roofed white marble colonnaded portico** with terracotta triangular pediment accents.
  - **Twin tall carved stone Deepstambhs (tiered multi-bracket lamp pillars)** standing prominently in the courtyard in front of the temple (8–9 m tall, multi-tiered conical stone stacks with projecting diya brackets).

### 6. Enclosed Courtyard & Mumbai Compound Context (`src/temple.js`, `src/details.js`, `src/buildings.js`)
- **Problem in Phase 2:** Courtyard feels exposed on a bare green hill.
- **Real Babulnath Mandir:**
  - Enclose the courtyard perimeter with **white-plastered compound walls, covered Mangalore clay-tile-roofed timber/stone verandah pavilions, yellow-gold carved double doors** on side shrine/trust rooms, and a white heritage **Dharamshala / Trust hall facade** along one courtyard edge, with dense Malabar Hill banyan/tropical trees rising just beyond the compound walls.
  - Keep all 4 camera presets (`1 Entrance`, `2 Courtyard`, `3 Aerial`, `4 Sanctum`), Morning Darshan / Evening Aarti lighting toggle, Walk/Fly controls, and the 47 lightweight outer OSM buildings working smoothly with zero WebGL/console errors.
