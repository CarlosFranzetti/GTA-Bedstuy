/**
 * REALBLOCKS2: the fourth table (15 Dec 2026). Real-map places and avenue runs built from the lot data of the tax-lot tiles (class,
 * floors, year, frontage). Same row format as landmarks.ts. The real identity of each row is in docs/swarm/tasks/REALBLOCKS2.md; the
 * names here are invented. No photograph was looked at for this table: every row is approximate.
 */
import type { LandmarkRow } from './types';

export const LANDMARKS4: readonly LandmarkRow[] = [
  {
    "id": "lowmoor-library",
    "name": "Lowmoor Branch Library",
    "kind": "library",
    "district": "Lowmoor Branch Library",
    "blurb": "A small Classical Revival branch library of 1907: raised stone base, brick walls, a columned entrance and a hipped roof.",
    "lots": [
      "3016650001"
    ],
    "site": {
      "ax": 500.6,
      "az": 1061.3,
      "fx": 0,
      "fz": -1,
      "nx": 1,
      "nz": 0,
      "w": 30.5,
      "d": 27.4,
      "block": 900
    },
    "look": {
      "style": "carnegie",
      "wall": "#b0654a"
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "branch library, 1907, Classical Revival, Lewis Avenue (facts only)",
        "url": "https://en.wikipedia.org/wiki/Macon_Library",
        "licence": "CC BY-SA 4.0 (facts only, no text or image used)"
      }
    ]
  },
  {
    "id": "fairhollow-baptist",
    "name": "Fairhollow Baptist Church",
    "kind": "church",
    "district": "Fairhollow Baptist Church",
    "blurb": "A big post-war brick church on an avenue corner, with a square tower and a long nave.",
    "lots": [
      "3018240001"
    ],
    "site": {
      "ax": -473.3,
      "az": 731.8,
      "fx": -0.0012,
      "fz": -1,
      "nx": 1,
      "nz": -0.0012,
      "w": 61,
      "d": 30.5,
      "block": 549
    },
    "look": {
      "family": "tanBrick",
      "tower": "square",
      "spire": 0,
      "cruciform": 0,
      "wall": "#a98660"
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      }
    ]
  },
  {
    "id": "wintermere-church",
    "name": "Wintermere Stone Church",
    "kind": "church",
    "district": "Wintermere Stone Church",
    "blurb": "A dark brownstone Romanesque church of 1889 with a heavy corner tower and round-headed windows.",
    "lots": [
      "3018540025"
    ],
    "site": {
      "ax": -314.5,
      "az": 1164.6,
      "fx": 1,
      "fz": -0.0012,
      "nx": 0.0012,
      "nz": 1,
      "w": 62.5,
      "d": 41.1,
      "block": 928
    },
    "look": {
      "plan": "romanesque",
      "wall": "#7b5240",
      "trim": "#b59c78",
      "metal": "#3a2d28"
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "church built 1889, Romanesque Revival (facts only)",
        "url": "https://en.wikipedia.org/wiki/Tompkins_Avenue_Congregational_Church",
        "licence": "CC BY-SA 4.0 (facts only, no text or image used)"
      }
    ]
  },
  {
    "id": "wickersham-school",
    "name": "Wickersham Intermediate School",
    "kind": "school",
    "district": "Wickersham Intermediate School",
    "blurb": "A three-storey mid-century school: long brick slab, ribbon windows, a fenced yard behind.",
    "lots": [
      "3016160001"
    ],
    "site": {
      "ax": 809.1,
      "az": 92.1,
      "fx": 1,
      "fz": 0.0004,
      "nx": -0.0004,
      "nz": 1,
      "w": 111.3,
      "d": 60,
      "block": 438
    },
    "look": {
      "plan": "slab",
      "floors": 3,
      "wall": "#b3764f"
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      }
    ]
  },
  {
    "id": "tolliver-school",
    "name": "Tolliver Public School",
    "kind": "school",
    "district": "Tolliver Public School",
    "blurb": "A 1920s brick school of three storeys with a stone base, round-headed entrance and a yard.",
    "lots": [
      "3016740011"
    ],
    "site": {
      "ax": 474.9,
      "az": 1227.2,
      "fx": -1,
      "fz": -0.0004,
      "nx": 0.0004,
      "nz": -1,
      "w": 163,
      "d": 60,
      "block": 931
    },
    "look": {
      "plan": "U",
      "floors": 3,
      "wall": "#9c5a42"
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      }
    ]
  },
  {
    "id": "fernleigh-houses",
    "name": "Fernleigh Houses",
    "kind": "housing",
    "district": "Fernleigh Houses",
    "blurb": "Public housing: six-storey brick slabs set around green courts.",
    "lots": [
      "3017190001"
    ],
    "site": {
      "ax": -493.3,
      "az": -756,
      "fx": -1,
      "fz": 0.0014,
      "nx": -0.0014,
      "nz": -1,
      "w": 259.3,
      "d": 221.5,
      "block": 181,
      "poly": [
        -752.9,
        -975.3,
        -752.8,
        -975.6,
        -752.8,
        -975.8,
        -752.6,
        -976.1,
        -752.4,
        -976.2,
        -752.2,
        -976.4,
        -751.9,
        -976.5,
        -751.7,
        -976.5,
        -642.4,
        -976,
        -495.1,
        -977.5,
        -494.9,
        -977.5,
        -494.6,
        -977.4,
        -494.4,
        -977.3,
        -494.2,
        -977.1,
        -494,
        -976.9,
        -493.9,
        -976.6,
        -493.9,
        -976.3,
        -494,
        -919.1,
        -493.9,
        -896.5,
        -493.4,
        -835.6,
        -493.4,
        -814.1,
        -493.6,
        -757.4,
        -493.7,
        -757.1,
        -493.8,
        -756.7,
        -494,
        -756.4,
        -494.3,
        -756.2,
        -494.7,
        -756.1,
        -495,
        -756,
        -751,
        -755.7,
        -751.4,
        -755.7,
        -751.7,
        -755.9,
        -752,
        -756.1,
        -752.2,
        -756.4,
        -752.4,
        -756.7,
        -752.4,
        -757.1
      ]
    },
    "look": {
      "plan": "courts",
      "floors": 6,
      "slabs": 9,
      "trees": 70,
      "wall": "#8f5440",
      "tints": "#8f5440|#b07a56|#7d4a3c|#c19a72|#9a5f48|#a88a6a",
      "trim": "#d9cfba"
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      }
    ]
  },
  {
    "id": "pennard-houses",
    "name": "Pennard Houses",
    "kind": "housing",
    "district": "Pennard Houses",
    "blurb": "Public housing: seven-storey brick slabs in rows on a lawn block, with a playground and a court.",
    "lots": [
      "3015800001",
      "3015800010"
    ],
    "site": {
      "ax": 480.2,
      "az": -730.1,
      "fx": 0.0013,
      "fz": 1,
      "nx": -1,
      "nz": 0.0013,
      "w": 224,
      "d": 226.2,
      "block": 238,
      "poly": [
        254,
        -727.6,
        254.1,
        -727.9,
        254.2,
        -728.3,
        254.4,
        -728.6,
        254.7,
        -728.8,
        255.1,
        -728.9,
        255.4,
        -729,
        457.9,
        -730.1,
        458.2,
        -730,
        458.5,
        -729.9,
        458.7,
        -729.8,
        479.8,
        -709.6,
        480,
        -709.4,
        480.1,
        -709.2,
        480.2,
        -709,
        480.2,
        -708.7,
        479.4,
        -680.9,
        476.8,
        -652.9,
        476.9,
        -589.2,
        477.1,
        -567,
        478.1,
        -507.5,
        478.1,
        -507.2,
        478,
        -506.9,
        477.8,
        -506.6,
        477.6,
        -506.4,
        477.3,
        -506.2,
        477,
        -506.1,
        476.7,
        -506.1,
        256,
        -505.9,
        255.6,
        -506,
        255.3,
        -506.1,
        255,
        -506.3,
        254.8,
        -506.6,
        254.6,
        -506.9,
        254.6,
        -507.3
      ]
    },
    "look": {
      "plan": "rows",
      "floors": 7,
      "slabs": 9,
      "trees": 70,
      "brick": "tanBrick",
      "wall": "#b08a5e",
      "tints": "#b08a5e|#c4a478|#a77a58|#b8704c|#c9b088|#9c7a5c",
      "trim": "#e0d6bf"
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      }
    ]
  },
  {
    "id": "saltmarsh-green",
    "name": "Saltmarsh Park",
    "kind": "park",
    "district": "Saltmarsh Park",
    "blurb": "A neighbourhood park of lawns, shade trees, a play area and ball courts.",
    "lots": [
      "3030680001"
    ],
    "site": {
      "ax": -200.8,
      "az": -1597.8,
      "fx": 0.0355,
      "fz": -0.9994,
      "nx": 0.9994,
      "nz": 0.0355,
      "w": 136.5,
      "d": 121.1,
      "block": 657,
      "poly": [
        -79.4,
        -1730,
        -79,
        -1730,
        -78.7,
        -1729.8,
        -78.4,
        -1729.6,
        -78.2,
        -1729.3,
        -78.1,
        -1729,
        -78,
        -1728.6,
        -79.6,
        -1596,
        -79.7,
        -1595.7,
        -79.8,
        -1595.4,
        -80,
        -1595.2,
        -80.2,
        -1594.9,
        -80.5,
        -1594.8,
        -80.8,
        -1594.7,
        -81.1,
        -1594.6,
        -199.4,
        -1597.7,
        -199.7,
        -1597.8,
        -200,
        -1597.9,
        -200.2,
        -1598.1,
        -200.5,
        -1598.3,
        -200.6,
        -1598.6,
        -200.7,
        -1598.9,
        -200.7,
        -1599.2,
        -196,
        -1731.6,
        -196,
        -1732,
        -195.8,
        -1732.3,
        -195.6,
        -1732.6,
        -195.3,
        -1732.8,
        -195,
        -1732.9,
        -194.6,
        -1733
      ]
    },
    "look": {
      "courts": 2,
      "playground": 1,
      "plaza": 1,
      "paths": 1,
      "trees": 60
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Parks Properties (extent of the park)",
        "url": "https://data.cityofnewyork.us/resource/enfh-gkve.json",
        "licence": "NYC Open Data terms of use"
      }
    ]
  },
  {
    "id": "hawkridge-row",
    "name": "Hawkridge Row",
    "kind": "rowhouses",
    "district": "Hawkridge Row",
    "blurb": "A long row of 1899 brownstones: high stoops, bracketed cornices, a bay on every third house.",
    "lots": [
      "3016630011",
      "3016630012",
      "3016630013",
      "3016630014",
      "3016630015",
      "3016630016",
      "3016630017",
      "3016630018",
      "3016630019",
      "3016630020",
      "3016630021",
      "3016630022"
    ],
    "site": {
      "ax": 1273.5,
      "az": 916.8,
      "fx": 1,
      "fz": 0.0004,
      "nx": -0.0004,
      "nz": 1,
      "w": 68,
      "d": 30.8,
      "block": 893
    },
    "look": {
      "style": "brownstone",
      "family": "brownstone",
      "paint": 0.9,
      "bay": 5.7,
      "floors": 2,
      "wall": "#86624c",
      "cornice": "#5a3a2c",
      "trim": "#b09a7c"
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "brownstone and brick rows of the 1890s in the Stuyvesant Heights area (facts only)",
        "url": "https://en.wikipedia.org/wiki/Stuyvesant_Heights_Historic_District",
        "licence": "CC BY-SA 4.0 (facts only, no text or image used)"
      }
    ]
  },
  {
    "id": "plumtree-row",
    "name": "Plumtree Row",
    "kind": "rowhouses",
    "district": "Plumtree Row",
    "blurb": "Three-storey 1899 houses on a raised basement, tan and brown, with stoops and flat cornices.",
    "lots": [
      "3016400010",
      "3016400011",
      "3016400012",
      "3016400013",
      "3016400014",
      "3016400015",
      "3016400016",
      "3016400017",
      "3016400018",
      "3016400019",
      "3016400020",
      "3016400021"
    ],
    "site": {
      "ax": 517.4,
      "az": 587.5,
      "fx": 1,
      "fz": -0.0008,
      "nx": 0.0008,
      "nz": 1,
      "w": 63.1,
      "d": 30.8,
      "block": 531
    },
    "look": {
      "style": "brownstone",
      "family": "brownstone",
      "paint": 0.9,
      "bay": 5.3,
      "floors": 3,
      "wall": "#8f6c52",
      "cornice": "#6b4a38",
      "trim": "#c0b090"
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      }
    ]
  },
  {
    "id": "copperline-parade",
    "name": "Copperline Parade",
    "kind": "avenue",
    "district": "Copperline Parade",
    "blurb": "A stretch of the long shopping avenue: four-storey walk-ups over shops, low taxpayer stores between them, awnings and rolled-down gates.",
    "lots": [
      "3018420060",
      "3018420059",
      "3018420058",
      "3018420056",
      "3018420055",
      "3018420054",
      "3018420053",
      "3018420050",
      "3018420047"
    ],
    "site": {
      "ax": -927.6,
      "az": 1100.3,
      "fx": -0.9683,
      "fz": -0.2499,
      "nx": 0.2499,
      "nz": -0.9683,
      "w": 85,
      "d": 40.3,
      "block": 905
    },
    "look": {
      "run": "6.1:4:1;6.1:4:1;6:4:1;12.2:1:1;6.1:4:1;6.1:4:1;6.1:4:1;18.3:1:1;18.7:1:1",
      "shops": "Dime & Dandy Variety|Fresh Fade Barbers|Quarter Moon Bodega",
      "awn": "#2f6b4f|#a63d2f|#2c4a7a",
      "wall": "#a2573f",
      "shed": 3
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      }
    ]
  },
  {
    "id": "tinsmith-row",
    "name": "Tinsmith Row",
    "kind": "avenue",
    "district": "Tinsmith Row",
    "blurb": "Three-storey 1910 mixed-use buildings on the shopping avenue: a shop below, flats above, a deli corner.",
    "lots": [
      "3018500048",
      "3018500047",
      "3018500046",
      "3018500045",
      "3018500044",
      "3018500043",
      "3018500041",
      "3018500040"
    ],
    "site": {
      "ax": -526.7,
      "az": 1190,
      "fx": -0.9759,
      "fz": -0.2181,
      "nx": 0.2181,
      "nz": -0.9759,
      "w": 55,
      "d": 30.8,
      "block": 916
    },
    "look": {
      "run": "6.1:3:1;6.1:3:1;6.1:3:1;6.1:3:1;6.1:3:1;6.1:4:1;12.2:3:1;6.1:4:1",
      "shops": "Whistling Kettle Cafe|Tuck & Roll Tailors|Bluebird Pharmacy",
      "awn": "#8a3a52|#2a5f6e|#b8862e",
      "wall": "#9a6a4a",
      "shed": 4
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      }
    ]
  },
  {
    "id": "underhill-arcade",
    "name": "Underhill Arcade",
    "kind": "avenue",
    "district": "Underhill Arcade",
    "blurb": "A row of three-storey shops in the shadow of the elevated line, with awnings, gates and a bus shelter.",
    "lots": [
      "3015790025",
      "3015790026",
      "3015790027",
      "3015790028",
      "3015790029",
      "3015790129",
      "3015790030",
      "3015790130"
    ],
    "site": {
      "ax": 381.9,
      "az": -803.5,
      "fx": 0.7241,
      "fz": 0.6897,
      "nx": -0.6897,
      "nz": 0.7241,
      "w": 39.3,
      "d": 31,
      "block": 216
    },
    "look": {
      "run": "7.6:3:1;4.9:3:1;4.5:3:1;4.6:3:1;4.6:3:1;4.6:3:1;4.6:3:1;4.9:3:1",
      "shops": "Lucky Penny Bargains|Sunrise Hair & Nails|Moonrise Laundromat",
      "awn": "#b0402a|#3a6a3a|#3a3f7a",
      "wall": "#8e5440",
      "shed": 2
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      }
    ]
  },
  {
    "id": "quillfeather-parade",
    "name": "Quillfeather Parade",
    "kind": "avenue",
    "district": "Quillfeather Parade",
    "blurb": "A stretch of the long shopping avenue under the elevated line: three-storey walk-ups over corner shops, awnings and rolled-down gates.",
    "lots": [
      "3015840020",
      "3015840021",
      "3015840022",
      "3015840023",
      "3015840024",
      "3015840025"
    ],
    "site": {
      "ax": 671.2,
      "az": -504.7,
      "fx": -1,
      "fz": 0.0014,
      "nx": -0.0014,
      "nz": -1,
      "w": 55.6,
      "d": 14,
      "block": 265
    },
    "look": {
      "run": "24.8:4:1;7.6:3:1;7.6:3:1;7.6:3:1;7.6:3:1;7.8:3:1",
      "shops": "Pepper & Pine Deli|Crooked Comb Barbers|Nine Lives Thrift",
      "awn": "#a8402e|#2d6a52|#2a4f7e",
      "wall": "#9c5a44",
      "tints": "#9c5a44|#b4694c|#8a4a3a|#a8785a|#c08462",
      "shed": 3
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      }
    ]
  },
  {
    "id": "cobbleford-row",
    "name": "Cobbleford Row",
    "kind": "avenue",
    "district": "Cobbleford Row",
    "blurb": "Three-storey 1931 shops and flats on the same avenue further east, mostly one shop to a house.",
    "lots": [
      "3033080012",
      "3033080013",
      "3033080014",
      "3033080015",
      "3033080016",
      "3033080017"
    ],
    "site": {
      "ax": 2225.4,
      "az": -471.5,
      "fx": 0.9999,
      "fz": 0.0145,
      "nx": -0.0145,
      "nz": 0.9999,
      "w": 36,
      "d": 26.7,
      "block": 305
    },
    "look": {
      "run": "6.1:3:1;6.1:3:1;6.1:3:1;6.1:3:1;6.1:3:1;6.1:3:1",
      "shops": "Saffron Moon Grocery|Quick Stitch Cleaners|Rooster Roll Bakery",
      "awn": "#b8862e|#7a2f48|#2c5d6a",
      "wall": "#a2693f",
      "tints": "#a2693f|#b88a64|#8e5a44|#a06048",
      "shed": 2
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      }
    ]
  },
  {
    "id": "hollowell-arcade",
    "name": "Hollowell Arcade",
    "kind": "avenue",
    "district": "Hollowell Arcade",
    "blurb": "A short run of three-storey 1955 shops on the crosstown avenue, glazed fronts under plain brick.",
    "lots": [
      "3019270003",
      "3019270002",
      "3019270001",
      "3019270067",
      "3019270066",
      "3019270065"
    ],
    "site": {
      "ax": -1175.3,
      "az": -91.9,
      "fx": -1,
      "fz": 0.0013,
      "nx": -0.0013,
      "nz": -1,
      "w": 34.8,
      "d": 24.7,
      "block": 829
    },
    "look": {
      "run": "6.1:3:1;5.8:3:1;5.8:3:1;5.8:3:1;5.8:3:1;5.8:3:1",
      "shops": "Dandelion Beauty Supply|Copper Pot Kitchen|Lantern Phone Repair",
      "awn": "#3a6a3a|#a63d2f|#3a3f7a",
      "wall": "#a86a4e",
      "tints": "#a86a4e|#c4a07a|#9a5a46|#b87a58",
      "shed": 1
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      }
    ]
  },
  {
    "id": "pennywhistle-row",
    "name": "Pennywhistle Row",
    "kind": "avenue",
    "district": "Pennywhistle Row",
    "blurb": "A long run of five-storey 1915 walk-up apartment houses on the crosstown avenue: plain brick, framed doors, a heavy cornice on every house.",
    "lots": [
      "3017750062",
      "3017750060",
      "3017750059",
      "3017750058",
      "3017750057",
      "3017750056",
      "3017750055",
      "3017750054",
      "3017750053"
    ],
    "site": {
      "ax": -313.5,
      "az": -92.5,
      "fx": -1,
      "fz": 0,
      "nx": 0,
      "nz": -1,
      "w": 76.9,
      "d": 30.7,
      "block": 379
    },
    "look": {
      "run": "7.6:4:0;7.6:4:0;7.6:4:0;7.6:4:0;7.6:3:0;7.6:3:0;7.6:4:0;15.2:5:0;8.5:5:0",
      "shops": "Fiddlehead Foods|Sparrow Tax Prep|Velvet Hanger Boutique",
      "awn": "#2f5a7a|#a8452e|#5a7a2f",
      "wall": "#8e4e3c",
      "tints": "#8e4e3c|#a05a40|#7a4434|#b07254|#9a6a52",
      "shed": 4
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      }
    ]
  },
  {
    "id": "tamsin-corner",
    "name": "Tamsin Corner",
    "kind": "avenue",
    "district": "Tamsin Corner",
    "blurb": "Four-storey 1931 mixed-use buildings on the north-south avenue: a shop below, flats above.",
    "lots": [
      "3018030008",
      "3018030007",
      "3018030006",
      "3018030005",
      "3018030004",
      "3018030003"
    ],
    "site": {
      "ax": -753.4,
      "az": 389.8,
      "fx": 0.0012,
      "fz": -1,
      "nx": 1,
      "nz": 0.0012,
      "w": 36.2,
      "d": 24,
      "block": 492
    },
    "look": {
      "run": "5.9:4:1;5.9:4:1;5.9:4:1;6.1:4:1;6.1:4:0;6.1:4:1",
      "shops": "Magpie Mini Mart|Sunday Suds Laundry|Biscuit Barn Cafe",
      "awn": "#8a3a52|#2a5f6e|#b8862e",
      "wall": "#a05a42",
      "tints": "#a05a42|#b87454|#8a4c3c|#c49070",
      "shed": 2
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      }
    ]
  },
  {
    "id": "wrenfield-parade",
    "name": "Wrenfield Parade",
    "kind": "avenue",
    "district": "Wrenfield Parade",
    "blurb": "Three-storey 1910 houses over shops, a barber and a pharmacy on the north-south avenue.",
    "lots": [
      "3018230008",
      "3018230007",
      "3018230006",
      "3018230005",
      "3018230004",
      "3018230003"
    ],
    "site": {
      "ax": -753.4,
      "az": 719.6,
      "fx": 0,
      "fz": -1,
      "nx": 1,
      "nz": 0,
      "w": 36.3,
      "d": 24.4,
      "block": 548
    },
    "look": {
      "run": "6.1:4:1;6.1:4:0;6.1:3:1;6.1:3:1;6.1:3:1;6.1:3:1",
      "shops": "Blue Heron Bait & Tackle|Olive Branch Pharmacy|Hatbox Hardware",
      "awn": "#2d6a52|#b0402a|#3a3f7a",
      "wall": "#98604a",
      "tints": "#98604a|#b27a5a|#84503e|#a86c54",
      "shed": 3
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      }
    ]
  },
  {
    "id": "thornbury-row",
    "name": "Thornbury Row",
    "kind": "avenue",
    "district": "Thornbury Row",
    "blurb": "Three-storey 1890s houses with shops in the parlour floors, on the long north-south avenue.",
    "lots": [
      "3018420008",
      "3018420007",
      "3018420006",
      "3018420005",
      "3018420004",
      "3018420001"
    ],
    "site": {
      "ax": -1062.9,
      "az": 1065.3,
      "fx": 0.0012,
      "fz": -1,
      "nx": 1,
      "nz": 0.0012,
      "w": 52.1,
      "d": 24.7,
      "block": 905
    },
    "look": {
      "run": "18.9:3:1;6.1:3:1;6.1:3:1;6.1:3:1;6.1:3:1;6.1:3:1",
      "shops": "Plumline Pizza|Kettle & Crumb Bakery|Fox Hollow Florist",
      "awn": "#a63d2f|#2c4a7a|#2f6b4f",
      "wall": "#a2573f",
      "tints": "#a2573f|#b86a4a|#8c4a38|#c08a68|#9a5e48",
      "shed": 2
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      }
    ]
  },
  {
    "id": "gaslight-arcade",
    "name": "Gaslight Arcade",
    "kind": "avenue",
    "district": "Gaslight Arcade",
    "blurb": "Four-storey shops under the elevated line on the diagonal avenue, with gates, awnings and a bus shelter.",
    "lots": [
      "3015820014",
      "3015820015",
      "3015820018",
      "3015820019",
      "3015820020"
    ],
    "site": {
      "ax": 539.2,
      "az": -643.8,
      "fx": 0.7056,
      "fz": 0.7086,
      "nx": -0.7086,
      "nz": 0.7056,
      "w": 52,
      "d": 27.7,
      "block": 254
    },
    "look": {
      "run": "7.6:4:1;22.9:7:0;7.6:3:1;7.6:3:1;6.1:2:1",
      "shops": "Bright Button Variety|Rusty Nail Hardware|Lucky Lantern Bazaar",
      "awn": "#b0402a|#3a6a3a|#3a3f7a",
      "wall": "#8e5440",
      "tints": "#8e5440|#a26248|#7c4a3a|#b4785a",
      "shed": 2
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      }
    ]
  },
  {
    "id": "millstone-arcade",
    "name": "Millstone Arcade",
    "kind": "avenue",
    "district": "Millstone Arcade",
    "blurb": "A run of three-storey 1899 shops and flats on the diagonal avenue, some with corner doors.",
    "lots": [
      "3022080007",
      "3022080010",
      "3022080011",
      "3022080012",
      "3022080013",
      "3022080014",
      "3022080015"
    ],
    "site": {
      "ax": -699.2,
      "az": -1815.8,
      "fx": 0.9658,
      "fz": 0.2591,
      "nx": -0.2591,
      "nz": 0.9658,
      "w": 48,
      "d": 26.4,
      "block": 639
    },
    "look": {
      "run": "14.2:3:1;6.1:3:1;6.1:3:1;6.1:3:1;6.1:3:1;6.1:3:1;4.6:3:1",
      "shops": "Cardamom Corner Grocery|Two Step Shoe Repair|Gold Thimble Alterations",
      "awn": "#7a2f48|#2d6a52|#b8862e",
      "wall": "#9a6248",
      "tints": "#9a6248|#b07a5c|#86503e|#a8705a",
      "shed": 3
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      }
    ]
  },
  {
    "id": "cinderwick-court",
    "name": "Cinderwick Court",
    "kind": "avenue",
    "district": "Cinderwick Court",
    "blurb": "A lone six-storey 1892 apartment house set back from the avenue behind a forecourt, plain brick with a heavy cornice.",
    "lots": [
      "3018370053"
    ],
    "site": {
      "ax": -773.4,
      "az": 923.5,
      "fx": 0.0012,
      "fz": 1,
      "nx": -1,
      "nz": 0.0012,
      "w": 18.3,
      "d": 24,
      "block": 896
    },
    "look": {
      "run": "18.3:6:0",
      "shops": "Cinderwick Court",
      "awn": "#2f6b4f",
      "wall": "#94503c",
      "tints": "#94503c",
      "shed": 9
    },
    "sources": [
      {
        "what": "MapPLUTO tax lot facts (class, floors, year, frontage)",
        "url": "https://data.cityofnewyork.us/resource/64uk-42ks.json",
        "licence": "NYC Open Data terms of use"
      },
      {
        "what": "Building Footprints (roof height, year)",
        "url": "https://data.cityofnewyork.us/resource/5zhs-2jue.json",
        "licence": "NYC Open Data terms of use"
      }
    ]
  },
  {
    "id": "gantry-station",
    "name": "Gantry Junction Station",
    "kind": "elstation",
    "district": "Gantry Junction Station",
    "blurb": "The street entrance of an elevated station on the diagonal avenue: a brick fare booth, green globe lamps and a covered steel stair up to the platform.",
    "lots": [],
    "site": {
      "ax": 1221.1,
      "az": 14.6,
      "fx": -0.7071,
      "fz": -0.7071,
      "nx": 0.7071,
      "nz": -0.7071,
      "w": 18,
      "d": 5,
      "block": -1
    },
    "look": {
      "station": "Gantry Junction",
      "rise": 9.6,
      "colour": "#3fae5c",
      "wall": "#94503c"
    },
    "sources": [
      {
        "what": "elevated line path, stations and platform height of the real-map el (the repository, WP10)",
        "url": "https://data.cityofnewyork.us/resource/s4kf-3yrf.json",
        "licence": "NYC Open Data terms of use (street centreline); platform height is the game's own"
      }
    ]
  }
];
