/**
 * ============================================================================
 * HANAPCAMPUS - 15 REALISTIC PHILIPPINE STATE UNIVERSITY FOUND ITEMS
 * ============================================================================
 * Vector Index Legend (9 dimensions):
 *  [0] Tumbler / Water Bottle
 *  [1] Umbrella / Payong
 *  [2] Scientific Calculator
 *  [3] ID Lace / Wallet / Bag
 *  [4] Color: Black / Dark
 *  [5] Color: Non-Black (Bright / Colored / Silver)
 *  [6] Special Mark: Stickers, Decals, Dents, Name tag
 *  [7] Location: Main Library / Study Area
 *  [8] Location: College Canteen / Campus Grounds
 */

export const SAMPLE_ITEMS = [
  {
    id: "item-01",
    title: "Black Aquaflask Tumbler (32oz) with Stickers",
    type: "Tumbler / Water Bottle",
    color: "Black / Dark",
    marks: "Covered in anime and State U org stickers with small dent at the bottom",
    location: "Main Library Bench (2nd Floor Reading Area)",
    locationCategory: "Main Library / Study Area",
    brandDescription: "Aquaflask 32oz matte black insulated tumbler with flip straw lid.",
    dateFound: "2026-12-11",
    claimLocation: "Main Library Front Counter (Look for Ma'am Reyes)",
    imageUrl: "",
    claimedStatus: false,
    vector: [1, 0, 0, 0, 1, 0, 1, 1, 0]
  },
  {
    id: "item-02",
    title: "Casio fx-991EX ClassWiz Scientific Calculator",
    type: "Scientific Calculator",
    color: "Black / Dark",
    marks: "None (Clean casing, slide-on hard cover intact)",
    location: "Engineering Building Room 302 (Left on desk row 3)",
    locationCategory: "Main Library / Study Area",
    brandDescription: "Original black Casio fx-991EX ClassWiz scientific calculator.",
    dateFound: "2026-12-10",
    claimLocation: "College of Engineering Dean's Office",
    imageUrl: "",
    claimedStatus: false,
    vector: [0, 0, 1, 0, 1, 0, 0, 1, 0]
  },
  {
    id: "item-03",
    title: "Black Automatic Folding Payong (Fibrella)",
    type: "Umbrella / Payong",
    color: "Black / Dark",
    marks: "None (Plain black handle and sleeve)",
    location: "College Canteen Area (Near Siomai & Rice stall)",
    locationCategory: "College Canteen / Campus Grounds",
    brandDescription: "Fibrella automatic push-button folding umbrella in plain matte black.",
    dateFound: "2026-12-10",
    claimLocation: "Canteen Utility Desk / Lagoon Security Post",
    imageUrl: "",
    claimedStatus: false,
    vector: [0, 1, 0, 0, 1, 0, 0, 0, 1]
  },
  {
    id: "item-04",
    title: "Blue RFID ID Lanyard with State U Holder",
    type: "ID Lace / Wallet / Bag",
    color: "Non-Black",
    marks: "Has printed State U College of CS/IT logo and clear hard case with name tag",
    location: "Main Gate Pedestrian Entrance",
    locationCategory: "College Canteen / Campus Grounds",
    brandDescription: "Royal blue lanyard with RFID card holder (BSIT student ID inside).",
    dateFound: "2026-12-11",
    claimLocation: "Main Gate Guard House (Logbook #4)",
    imageUrl: "",
    claimedStatus: false,
    vector: [0, 0, 0, 1, 0, 1, 1, 0, 1]
  },
  {
    id: "item-05",
    title: "Matte Black Hydro Flask (24oz)",
    type: "Tumbler / Water Bottle",
    color: "Black / Dark",
    marks: "None (Clean matte finish, black rubber boot)",
    location: "University Gymnasium Bleachers",
    locationCategory: "College Canteen / Campus Grounds",
    brandDescription: "Matte black wide-mouth Hydro Flask left after PE volleyball class.",
    dateFound: "2026-12-09",
    claimLocation: "PE Department Office (Gym Ground Floor)",
    imageUrl: "",
    claimedStatus: false,
    vector: [1, 0, 0, 0, 1, 0, 0, 0, 1]
  },
  {
    id: "item-06",
    title: "Red Tumbler with Taylor Swift Stickers",
    type: "Tumbler / Water Bottle",
    color: "Non-Black",
    marks: "Eras Tour, Red album, and cat stickers around the body",
    location: "Main Library Lobby (Baggage Counter Bench)",
    locationCategory: "Main Library / Study Area",
    brandDescription: "Bright red stainless insulated tumbler (22oz) with glossy stickers.",
    dateFound: "2026-12-08",
    claimLocation: "Main Library Baggage Counter",
    imageUrl: "",
    claimedStatus: false,
    vector: [1, 0, 0, 0, 0, 1, 1, 1, 0]
  },
  {
    id: "item-07",
    title: "Pink Scientific Calculator (Casio fx-570ES Plus)",
    type: "Scientific Calculator",
    color: "Non-Black",
    marks: "None (Clean pastel pink body and white buttons)",
    location: "Academic Building Room 104",
    locationCategory: "Main Library / Study Area",
    brandDescription: "Limited-edition pastel pink Casio fx-570ES Plus 2nd Edition.",
    dateFound: "2026-12-09",
    claimLocation: "Student Affairs Office (OSA) Lost & Found Box",
    imageUrl: "",
    claimedStatus: false,
    vector: [0, 0, 1, 0, 0, 1, 0, 1, 0]
  },
  {
    id: "item-08",
    title: "Dark Brown Leather Wallet with Student ID",
    type: "ID Lace / Wallet / Bag",
    color: "Black / Dark",
    marks: "Contains student ID, beep card, and embossed initials on corner",
    location: "College Canteen Long Tables",
    locationCategory: "College Canteen / Campus Grounds",
    brandDescription: "Dark brown bifold leather wallet with coins, transit card, and ID.",
    dateFound: "2026-12-11",
    claimLocation: "Campus Security Headquarters (Admin Bldg)",
    imageUrl: "",
    claimedStatus: false,
    vector: [0, 0, 0, 1, 1, 0, 1, 0, 1]
  },
  {
    id: "item-09",
    title: "Silver Compact Payong with Taped Handle",
    type: "Umbrella / Payong",
    color: "Non-Black",
    marks: "Clear scotch tape wrapped around wrist strap and small smiley sticker",
    location: "Main Library Entrance Umbrella Rack",
    locationCategory: "Main Library / Study Area",
    brandDescription: "UV-coated silver/gray compact folding payong left during rain.",
    dateFound: "2026-12-07",
    claimLocation: "Main Library Guard Post",
    imageUrl: "",
    claimedStatus: false,
    vector: [0, 1, 0, 0, 0, 1, 1, 1, 0]
  },
  {
    id: "item-10",
    title: "White Tyeso Tumbler with Small Dent & Name Sticker",
    type: "Tumbler / Water Bottle",
    color: "Non-Black",
    marks: "Small dent near the base and a cursive 'J.M.' waterproof name decal",
    location: "Campus Lagoon / Canteen Kiosk Area",
    locationCategory: "College Canteen / Campus Grounds",
    brandDescription: "Cream white Tyeso insulated bottle with handle lid.",
    dateFound: "2026-12-06",
    claimLocation: "Student Council (SC) Office",
    imageUrl: "",
    claimedStatus: false,
    vector: [1, 0, 0, 0, 0, 1, 1, 0, 1]
  },
  {
    id: "item-11",
    title: "Dark Navy Canon F-789SGA Calculator with Name Tag",
    type: "Scientific Calculator",
    color: "Black / Dark",
    marks: "Masking tape with handwritten name on back cover (Board exam approved model)",
    location: "Main Library 3rd Floor Study Carrel #12",
    locationCategory: "Main Library / Study Area",
    brandDescription: "Dark navy/charcoal Canon F-789SGA scientific calculator.",
    dateFound: "2026-12-08",
    claimLocation: "Main Library Front Counter",
    imageUrl: "",
    claimedStatus: false,
    vector: [0, 0, 1, 0, 1, 0, 1, 1, 0]
  },
  {
    id: "item-12",
    title: "Black Small Canvas Sling Bag with Anime Pin",
    type: "ID Lace / Wallet / Bag",
    color: "Black / Dark",
    marks: "Has a Haikyuu enamel pin and white keychain attached to zipper",
    location: "College Study Gazebo near Library",
    locationCategory: "Main Library / Study Area",
    brandDescription: "Black canvas sling bag containing yellow pad paper and ballpens.",
    dateFound: "2026-12-07",
    claimLocation: "OSA Lost & Found Counter",
    imageUrl: "",
    claimedStatus: false,
    vector: [0, 0, 0, 1, 1, 0, 1, 1, 0]
  },
  {
    id: "item-13",
    title: "Pastel Yellow Folding Umbrella (Payong)",
    type: "Umbrella / Payong",
    color: "Non-Black",
    marks: "None (Plain yellow canopy, wooden curved handle)",
    location: "Campus Oval / Grandstand Benches",
    locationCategory: "College Canteen / Campus Grounds",
    brandDescription: "Lightweight pastel yellow manual folding payong.",
    dateFound: "2026-12-05",
    claimLocation: "Main Gate Guard House",
    imageUrl: "",
    claimedStatus: false,
    vector: [0, 1, 0, 0, 0, 1, 0, 0, 1]
  },
  {
    id: "item-14",
    title: "Maroon State U ID Lace with Beep Card Pouch",
    type: "ID Lace / Wallet / Bag",
    color: "Non-Black",
    marks: "Gold embroidered university name and attached transparent card sleeve",
    location: "College Canteen Table 4 (Near photocopy stall)",
    locationCategory: "College Canteen / Campus Grounds",
    brandDescription: "Official maroon and gold university lanyard with zipper coin pouch.",
    dateFound: "2026-12-06",
    claimLocation: "Canteen Utility Desk",
    imageUrl: "",
    claimedStatus: false,
    vector: [0, 0, 0, 1, 0, 1, 1, 0, 1]
  },
  {
    id: "item-15",
    title: "Charcoal Black Insulated Coffee Tumbler (16oz)",
    type: "Tumbler / Water Bottle",
    color: "Black / Dark",
    marks: "None (Unbranded sleek charcoal black finish)",
    location: "Campus Grounds Covered Walk",
    locationCategory: "College Canteen / Campus Grounds",
    brandDescription: "Compact 16oz charcoal black coffee tumbler found on stone bench.",
    dateFound: "2026-12-04",
    claimLocation: "Main Gate Guard House",
    imageUrl: "",
    claimedStatus: false,
    vector: [1, 0, 0, 0, 1, 0, 0, 0, 1]
  }
];