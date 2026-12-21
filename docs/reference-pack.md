# Babulnath Mandir — Phase 0 Ground-Truth Reference Pack

## 1. Real-World Coordinates & Projection
- **Site:** Shree Babulnath Mandir, Babulnath Marg, Malabar Hill, South Mumbai, Maharashtra, India
- **Reference Coordinate (Babulnath Road approach):** `18.9574° N, 72.8084° E`
- **Temple Complex Centroid (OSM Way #39838856):** `18.958714° N, 72.808521° E`
- **3D World Origin (`0, 0, 0`):** `18.95835° N, 72.80855° E` (centered between the temple hillock and the 108-step approach so the entire 100-yard / ~92 m neighborhood plus ~150 m horizon context fits cleanly).
- **Local Coordinate Convention:** Right-handed meters — `+X = East`, `-Z = North`, `+Z = South`, `+Y = Elevation (meters above sea level, relative to base datum 12 m)`.

## 2. Elevation Profile (`data/elevation-grid.json`)
- **Source:** Open-Meteo Elevation API (Copernicus DEM)
- **Grid:** `21 × 21` (441 samples) spanning `±150 m` (15 m spacing)
- **Minimum Elevation:** `12 m` (East / Southeast along Babulnath Marg toward Girgaon Chowpatty)
- **Maximum Elevation:** `63 m` (West / Northwest climbing Malabar Hill toward B G Kher Marg / Gibbs Road)
- **Total Relief:** `51 m`
- **Key Elevations:**
  - Babulnath Road stair entrance (`x = -9.6 m, z = 72.6 m`): **~31.0 m** ASL
  - Upper stair landing / South gate (`x = 5.7 m, z = -22.3 m`): **~37.0 m** ASL
  - Babulnath Mandir hilltop plinth (`x = 1.9 m, z = -44.3 m`): **~37.0 m** ASL (~20 m real vertical climb from Babulnath Road)

## 3. OpenStreetMap Footprint Inventory (`data/osm-babulnath.json`)
- **Source:** OpenStreetMap via Overpass API (`https://maps.mail.ru/osm/tools/overpass/api/interpreter`, radius 155 m)
- **Building Footprints:** **48** (including *Babunath Temple*, *Lakheni Towers*, *Bombay International School Association*, *Ruxmani Lying in Hospital*, *DSB International School*, *Central Bank of India*)
- **Road Segments:** **26** (including *Babulnath Marg*, *B G Kher Marg / Gibbs Road*, *1st Babulnath Cross Lane 1*, *Dadi Seth 1st & 2nd Lanes*, *Dr N A Purandare Marg*, *Kulpati KM Munshi Marg*)
- **Stairways:** **5**
  - **Main Temple Approach (Way #39839304):** 108 steps climbing north from Babulnath Marg to the temple courtyard
  - **Upper Temple Terrace Steps (Way #756846509):** 108-step upper flight feeding into the southern plinth
  - **Malabar Hill Western Stairway (Way #39107634):** 186 steps ascending west toward Gibbs Road
- **Landuse / Green Polygons:** **6**
- **Named POIs:** **2**

## 4. Architectural & Cultural Massing Elements (Phase 1 Blockout)
1. **Grand Approach Staircase & Flower Bazaar:** Multi-flight covered/stepped stone climb from Babulnath Marg lined with traditional marigold, bilva-patra (bel leaf), and prasad stall alcoves along the lower approach.
2. **Elevated Hillock Plinth & Courtyard (Pradakshina Path):** Terraced stone retaining walls and broad white-marble-toned courtyard perched on the Malabar Hill spur overlooking the neighborhood.
3. **Pillared Sabhamandap (Assembly Hall):** Open-colonnaded carved-stone pillared hall leading into the inner sanctum, topped with stepped pyramidal mandapa roofing.
4. **Main Garbhagriha & Nagara Shikhara Spire:** Towering tiered sandstone/white-washed Nagara-style shikhara with corner urushringa turrets, amalaka crown, and golden kalash finial housing the Shiva Lingam.
5. **Nandi Pavilion & Secondary Shrines:** Dedicated open Nandi mandapa facing the sanctum along the temple axis, plus flanking subsidiary shrine pavilions (Ganesh / Parvati / Hanuman) around the courtyard perimeter.
