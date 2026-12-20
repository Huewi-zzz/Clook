# Clook — Campus Lost & Found Smart Matcher
> **Every clue brings it back.**

**Clook** *(formerly HanapCampus)* is a web-based Campus Lost & Found application built for **Linear Algebra with Software Simulation (Long Exam 2)** by **Group 8**.

It solves the everyday campus problem of scattered lost-and-found posts by turning item clues (type, color, marks, location, and brand) into **26-dimensional vectors** and ranking the closest found items using **manual Linear Algebra**—no black-box math libraries required.

---

## Live Demo
- **Deployed App (Vercel):** `https://your-clook-link.vercel.app` *(Replace with your live Vercel URL once deployed)*

---

## What Clook Does (Current Revised Features)

### 1. Clean, Student-Friendly Interface (Zero Math Intimidation)
- **Find Item (Smart Matcher):** Students simply tap the clues they remember (e.g., *Tumbler*, *Black*, *Stickers*, *Main Library*, *Aquaflask*) and choose between **Smart Rarity** or **Standard Match**. Clook ranks all found items from highest to lowest match and shows plain-English *"Matching clues"* chips.
- **Found Board:** Browse all turned-in campus items with a quick keyword search bar (supports searching by item name, brand, location, or description) and an option to include or hide returned items.
- **Report Found Item:** Easy form for students and staff to log newly found items. Submitting automatically encodes the item into a 26-dimension vector and adds it to the board.
- **Claim Details Modal:** Clearly shows where the item was found, which campus desk holds it, and how officers can mark it as returned.

### 2. Dedicated **Math Lab** Tab (For Grading & Transparency)
To keep the main experience friendly for everyday students, **all Linear Algebra formulas, vectors, and matrices are organized inside one dedicated `Math Lab` tab**:
- **Matrix Inspector (`MatrixViewModal`):** View the full Binary Feature Matrix **F** (`m × 26`), the Row-Normalized Matrix **F̂**, and the dynamic **IDF Rarity Weight Table** side by side.
- **Step-by-Step Math Proof (`MathExplanationModal`):** Click **View Full Proof** on any ranked item to inspect the query vector **q**, found vector **f**, feature-by-feature table, dot product, Euclidean norms, final `cos(θ)` score, and a one-click **Copy Steps** exam proof.
- **1-Click Defense Test Query:** Loads the standard test query `{Tumbler, Black, Stickers, Main Library, Aquaflask}` inside the Math Lab for quick live demonstration.

### 3. Manual Linear Algebra Engine (`lib/linearAlgebra.js`)
Every mathematical operation is written from scratch using standard JavaScript arrays and `for` loops:
- **Core Primitives:** `computeDotProduct`, `computeMagnitude` (Euclidean L2 norm), `normalizeVector`, `transposeMatrix`, `matrixMultiply`, `matrixVectorMultiply`, `normalizeMatrixRows`, and `buildDiagonalMatrix`.
- **Single Matrix-Vector Scoring:** All unclaimed items are scored simultaneously via `s = F̂ · q̂`.
- **Dual Scoring Modes:**
  - **Basic Mode (Unweighted Cosine Similarity):** Treats all features equally (`w_j = 1`).
  - **Weighted Mode (Dynamic IDF Rarity):** Automatically gives higher weight to rarer campus clues using:
    `w_j = ln((N + 1) / (n_j + 1)) + 1`
    and computes `cos(θ) = Σ(w_j · q_j · f_j) / (√Σ(w_j · q_j²) × √Σ(w_j · f_j²))`.
- **Edge-Case Safety:** Blocks empty/zero queries with a friendly warning (never produces `NaN`), displays 0% matches gracefully, and breaks ties by most recent date found.

### 4. Unified 26-Dimension Feature Vocabulary
Every item is encoded into `{0, 1}^26` across 5 standardized groups:

| Group | Indices | Included Labels |
| :--- | :--- | :--- |
| **Type** (6) | `0–5` | Tumbler, Umbrella, Calculator, ID/Wallet, Electronics, Bag |
| **Color** (5) | `6–10` | Black, Blue, Red, Silver/Gray, Other Color |
| **Marks** (5) | `11–15` | Stickers, Scratches, Name Tag, Strap, Dent |
| **Location** (6) | `16–21` | Main Library, College Canteen, Gymnasium, Admin Bldg, Engineering Bldg, Main Gate / Grounds |
| **Brand** (4) | `22–25` | Aquaflask, Hydro Flask, Casio, Generic |

### 5. Security, Privacy & Data Reliability
- **Server-Only Officer Passcode:** Marking an item as returned is verified through a Next.js server route (`app/api/admin/verify/route.js`) that reads `ADMIN_PASSCODE` from environment variables (never exposed to the browser), uses constant-time SHA-256 comparison, and rate-limits failed attempts (max 5 tries per 15 minutes).
- **RA 10173 Privacy-Safe Sample Data:** Pre-loaded with 15 realistic Philippine campus items containing zero real student names, ID numbers, or personal details.
- **Zero-Crash Storage Fallback & Migration:** Uses browser `LocalStorage` automatically when Supabase keys are not set, and safely migrates older 9-dimension saved items (`v1`) to the new 26-dimension format (`v2`).

---

## Tech Stack
- **Framework:** Next.js (App Router, JavaScript) & React
- **Styling & Icons:** Tailwind CSS, Lucide React
- **Math Engine:** 100% Manual JavaScript (`lib/linearAlgebra.js`)
- **Data Layer:** LocalStorage Demo Mode + Supabase Client Ready (`lib/supabase.js`)
- **Deployment:** Vercel

---

## Project Folder Structure

```text
hanapcampus/
├── app/
│   ├── api/admin/verify/
│   │   └── route.js               # Server-side officer passcode check + rate limiter
│   ├── globals.css                # Tailwind CSS styles
│   ├── layout.js                  # Root layout & browser tab title
│   └── page.js                    # Main Clook UI (Find Item, Found Board, Report, Math Lab)
├── components/
│   ├── MathExplanationModal.jsx   # Step-by-step Cosine Similarity proof modal
│   └── MatrixViewModal.jsx        # Matrix F, Normalized F̂, and IDF Weights modal
├── data/
│   └── sampleItems.js             # 15 sanitized Philippine campus items (auto-vectorized)
├── lib/
│   ├── linearAlgebra.js           # Manual 26-dim Linear Algebra engine
│   └── supabase.js                # Data CRUD + legacy LocalStorage migration
├── scripts/
│   └── verifyMath.mjs             # Independent automated math checker
├── .env.example                   # Safe template for environment variables
└── README.md                      # Project documentation (this file)
```

---

## How to Run Locally (For Groupmates & Graders)

### Prerequisites
- [Node.js (LTS)](https://nodejs.org/) installed on your computer.

### 1. Clone the repository & install packages
```bash
git clone [https://github.com/YOUR-USERNAME/hanapcampus.git](https://github.com/YOUR-USERNAME/hanapcampus.git)
cd hanapcampus
npm install
```

### 2. Set up your local environment variables
Create `.env.local` in the main `hanapcampus` folder and add your officer passcode. To use Supabase for shared data and photos, also add your Supabase project URL and publishable/anon key:
```env
ADMIN_PASSCODE=YourStrongOfficerPasscode2026
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-publishable-or-anon-key
```
*(Never commit `.env.local` to GitHub—it is ignored automatically by `.gitignore`.)*

### 3. Set up shared photo uploads in Supabase
Create a **public** Storage bucket named `found-item-photos`, set its file limit to **5 MiB**, and allow `image/jpeg`, `image/png`, and `image/webp`. In the Supabase SQL Editor, run this policy once to allow anonymous uploads:
```sql
create policy "Allow anonymous photo uploads"
on storage.objects
for insert
to anon
with check (bucket_id = 'found-item-photos');
```
Anyone can view photos in this public bucket, and this policy allows anyone to upload. A per-file limit does not limit total storage or costs; add authentication and abuse protections before using this setup for a public production site.

### 4. Set up the shared found-items table
Run this in the Supabase SQL Editor if `public.found_items` does not already exist. These policies allow anonymous visitors to view and report items:
```sql
create table if not exists public.found_items (
  id text primary key,
  title text not null,
  type text not null,
  color text not null,
  marks text not null default 'None',
  location text not null,
  location_category text not null,
  brand_description text not null default '',
  date_found text not null,
  claim_location text not null,
  image_url text not null default '',
  claimed_status boolean not null default false,
  vector integer[] not null,
  created_at timestamptz not null default now()
);

alter table public.found_items enable row level security;
grant select, insert on public.found_items to anon;

create policy "Anon can read found items"
on public.found_items for select to anon
using (true);

create policy "Anon can insert found items"
on public.found_items for insert to anon
with check (true);
```

To let anonymous visitors add a photo to an item that has none, grant updates to the `image_url` column only:
```sql
revoke update on public.found_items from anon;
grant update (image_url) on public.found_items to anon;

create policy "Anon can add photo to unpictured items"
on public.found_items for update to anon
using (image_url = '')
with check (image_url <> '');
```
This allows one photo to be added to an item, but does not allow anonymous updates to other item fields.

### 5. Verify the Linear Algebra math engine
Run the independent verification script to confirm all Basic Mode test cases (`100.0%`, `44.7%`, `51.6%`, `22.4%`, empty-query guard) and IDF Weighted checks pass:
```bash
node scripts/verifyMath.mjs
```

### 6. Start the development server
```bash
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## Deploying to Vercel
1. Push your branch to GitHub and import the repository on [vercel.com](https://vercel.com).
2. In Vercel's **Environment Variables** section, add:
   - **Key:** `ADMIN_PASSCODE`
   - **Value:** *(your chosen officer passcode)*
   - **Keys:** `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` *(when using Supabase)*
3. Click **Deploy**. Always run `npm run build` locally before pushing major updates.

---

## Group 8 Credits
- **[Member 1 Name]** — Role *(e.g., Lead Developer / Linear Algebra Engine)*
- **[Member 2 Name]** — Role
- **[Member 3 Name]** — Role
- **[Member 4 Name]** — Role

*Built for Linear Algebra with Software Simulation (December 2026). AI coding assistance was used for UI scaffolding, debugging, and documentation drafting, with all mathematical formulas and test outputs independently verified.*
