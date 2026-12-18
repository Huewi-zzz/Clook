/**
 * ============================================================================
 * HANAPCAMPUS - MANUAL LINEAR ALGEBRA ENGINE (PHASE 1 UPGRADE)
 * Course: Linear Algebra with Software Simulation (Long Exam 2)
 * ============================================================================
 * All vector and matrix operations below are written manually using basic
 * JavaScript arrays, for-loops, and arithmetic (zero black-box math libraries).
 *
 * Vocabulary: 26 unified labeled features across 5 groups (Option B).
 * Modes:
 *   - "basic"    : Unweighted Cosine Similarity, s = F_hat * q_hat
 *   - "weighted" : Dynamic IDF Rarity Weighted Cosine Similarity:
 *                  w_j = ln((N + 1) / (n_j + 1)) + 1
 *                  cos(theta) = sum(w_j * q_j * f_j) /
 *                               (sqrt(sum(w_j * q_j^2)) * sqrt(sum(w_j * f_j^2)))
 *                  Implemented as matrix-vector product via S_w = diag(sqrt(w_j)):
 *                  F_w = F * S_w,  q_w = S_w * q,  s = F_w_hat * q_w_hat
 */

// ----------------------------------------------------------------------------
// 1. UNIFIED 26-DIMENSION FEATURE VOCABULARY
// ----------------------------------------------------------------------------
export const FEATURE_VOCABULARY = [
  // Group 1: Type (indices 0 - 5)
  { index: 0, id: "Tumbler", group: "Type", label: "Tumbler / Water Bottle", shortLabel: "Tumb" },
  { index: 1, id: "Umbrella", group: "Type", label: "Umbrella / Payong", shortLabel: "Umbr" },
  { index: 2, id: "Calculator", group: "Type", label: "Scientific Calculator", shortLabel: "Calc" },
  { index: 3, id: "ID/Wallet", group: "Type", label: "ID Lace / Wallet", shortLabel: "ID/Wl" },
  { index: 4, id: "Electronics", group: "Type", label: "Electronics / Gadgets", shortLabel: "Elec" },
  { index: 5, id: "Bag", group: "Type", label: "Bag / Pouch", shortLabel: "Bag" },

  // Group 2: Color (indices 6 - 10)
  { index: 6, id: "Black", group: "Color", label: "Black / Dark", shortLabel: "Blk" },
  { index: 7, id: "Blue", group: "Color", label: "Blue", shortLabel: "Blue" },
  { index: 8, id: "Red", group: "Color", label: "Red / Maroon", shortLabel: "Red" },
  { index: 9, id: "Silver/Gray", group: "Color", label: "Silver / Gray", shortLabel: "Slv" },
  { index: 10, id: "Other Color", group: "Color", label: "Other Color (White / Pink / Yellow / Brown)", shortLabel: "OthC" },

  // Group 3: Marks (indices 11 - 15)
  { index: 11, id: "Stickers", group: "Marks", label: "Stickers / Decals", shortLabel: "Stkr" },
  { index: 12, id: "Scratches", group: "Marks", label: "Scratches", shortLabel: "Scrt" },
  { index: 13, id: "Name Tag", group: "Marks", label: "Name Tag / Label", shortLabel: "Name" },
  { index: 14, id: "Strap", group: "Marks", label: "Strap / Lanyard / Pin", shortLabel: "Strp" },
  { index: 15, id: "Dent", group: "Marks", label: "Dent", shortLabel: "Dent" },

  // Group 4: Location (indices 16 - 21)
  { index: 16, id: "Main Library", group: "Location", label: "Main Library / Study Area", shortLabel: "Lib" },
  { index: 17, id: "College Canteen", group: "Location", label: "College Canteen", shortLabel: "Cant" },
  { index: 18, id: "Gymnasium", group: "Location", label: "Gymnasium", shortLabel: "Gym" },
  { index: 19, id: "Admin Bldg", group: "Location", label: "Admin Bldg / OSA", shortLabel: "Admn" },
  { index: 20, id: "Engineering Bldg", group: "Location", label: "Engineering Bldg / Classrooms", shortLabel: "Engg" },
  { index: 21, id: "Main Gate / Grounds", group: "Location", label: "Main Gate / Campus Grounds", shortLabel: "Gate" },

  // Group 5: Brand (indices 22 - 25)
  { index: 22, id: "Aquaflask", group: "Brand", label: "Aquaflask", shortLabel: "Aqfl" },
  { index: 23, id: "Hydro Flask", group: "Brand", label: "Hydro Flask", shortLabel: "Hydr" },
  { index: 24, id: "Casio", group: "Brand", label: "Casio", shortLabel: "Casi" },
  { index: 25, id: "Generic", group: "Brand", label: "Generic / Other Brand", shortLabel: "Genr" }
];

export const VECTOR_DIMENSION = FEATURE_VOCABULARY.length; // 26
export const FEATURE_GROUPS = ["Type", "Color", "Marks", "Location", "Brand"];

// Lookup map from feature id -> index
export const FEATURE_ID_TO_INDEX = {};
for (let i = 0; i < FEATURE_VOCABULARY.length; i++) {
  FEATURE_ID_TO_INDEX[FEATURE_VOCABULARY[i].id] = FEATURE_VOCABULARY[i].index;
}

// ----------------------------------------------------------------------------
// 2. VECTORIZATION & LEGACY MIGRATION
// ----------------------------------------------------------------------------

/**
 * Converts either an array of feature IDs (e.g. ["Tumbler", "Black", "Aquaflask"])
 * OR a boolean map ({ Tumbler: true, Black: true }) into a 26-dim vector.
 * @param {string[] | Object} input
 * @returns {number[]}
 */
export function vectorizeItem(input) {
  const vector = [];
  for (let i = 0; i < VECTOR_DIMENSION; i++) {
    vector.push(0);
  }

  if (!input) return vector;

  if (Array.isArray(input)) {
    for (let i = 0; i < input.length; i++) {
      const idx = FEATURE_ID_TO_INDEX[input[i]];
      if (typeof idx === "number") {
        vector[idx] = 1;
      }
    }
    return vector;
  }

  if (typeof input === "object") {
    const keys = Object.keys(input);
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const val = input[key];
      const idx = FEATURE_ID_TO_INDEX[key];
      if (typeof idx === "number" && val) {
        vector[idx] = typeof val === "number" ? val : 1;
      }
    }
  }

  return vector;
}

/**
 * Extracts active feature IDs from a 26-dim vector.
 * @param {number[]} vector
 * @returns {string[]}
 */
export function vectorToAttributeIds(vector) {
  const ids = [];
  if (!Array.isArray(vector)) return ids;
  const limit = Math.min(vector.length, VECTOR_DIMENSION);
  for (let i = 0; i < limit; i++) {
    if (vector[i] > 0) {
      ids.push(FEATURE_VOCABULARY[i].id);
    }
  }
  return ids;
}

/**
 * Safely migrates any old 9-dimension item saved in LocalStorage to the
 * unified 26-dimension vocabulary so old browser data never crashes the app.
 * @param {Object} item
 * @returns {Object}
 */
export function migrateLegacyItem(item) {
  if (!item || typeof item !== "object") return null;

  // Already a valid 26-dim item
  if (Array.isArray(item.vector) && item.vector.length === VECTOR_DIMENSION) {
    return {
      ...item,
      attributes: Array.isArray(item.attributes) && item.attributes.length > 0
        ? item.attributes
        : vectorToAttributeIds(item.vector)
    };
  }

  // Infer 26-dim attributes from legacy text fields
  const attrs = [];
  const textBlob = [
    item.title || "",
    item.type || "",
    item.color || "",
    item.marks || "",
    item.location || "",
    item.locationCategory || "",
    item.brandDescription || ""
  ]
    .join(" ")
    .toLowerCase();

  // Type
  if (textBlob.includes("bag") || textBlob.includes("pouch")) attrs.push("Bag");
  else if (textBlob.includes("tumbler") || textBlob.includes("bottle") || textBlob.includes("flask")) attrs.push("Tumbler");
  else if (textBlob.includes("umbrella") || textBlob.includes("payong")) attrs.push("Umbrella");
  else if (textBlob.includes("calculator") || textBlob.includes("calc")) attrs.push("Calculator");
  else if (textBlob.includes("earbud") || textBlob.includes("powerbank") || textBlob.includes("charger") || textBlob.includes("electronic")) attrs.push("Electronics");
  else attrs.push("ID/Wallet");

  // Color
  if (textBlob.includes("black") || textBlob.includes("charcoal") || textBlob.includes("dark")) attrs.push("Black");
  else if (textBlob.includes("blue") || textBlob.includes("navy")) attrs.push("Blue");
  else if (textBlob.includes("red") || textBlob.includes("maroon")) attrs.push("Red");
  else if (textBlob.includes("silver") || textBlob.includes("gray") || textBlob.includes("grey")) attrs.push("Silver/Gray");
  else attrs.push("Other Color");

  // Marks
  const marksLower = (item.marks || "").toLowerCase();
  if (marksLower && marksLower !== "none") {
    if (marksLower.includes("sticker") || marksLower.includes("decal")) attrs.push("Stickers");
    if (marksLower.includes("scratch")) attrs.push("Scratches");
    if (marksLower.includes("name") || marksLower.includes("tag") || marksLower.includes("initial")) attrs.push("Name Tag");
    if (marksLower.includes("strap") || marksLower.includes("lanyard") || marksLower.includes("pin") || marksLower.includes("keychain")) attrs.push("Strap");
    if (marksLower.includes("dent")) attrs.push("Dent");
  }

  // Location
  if (textBlob.includes("library") || textBlob.includes("study") || textBlob.includes("gazebo")) attrs.push("Main Library");
  else if (textBlob.includes("canteen") || textBlob.includes("lagoon")) attrs.push("College Canteen");
  else if (textBlob.includes("gym")) attrs.push("Gymnasium");
  else if (textBlob.includes("admin") || textBlob.includes("osa")) attrs.push("Admin Bldg");
  else if (textBlob.includes("engg") || textBlob.includes("engineering") || textBlob.includes("room")) attrs.push("Engineering Bldg");
  else attrs.push("Main Gate / Grounds");

  // Brand
  if (textBlob.includes("aquaflask")) attrs.push("Aquaflask");
  else if (textBlob.includes("hydro flask") || textBlob.includes("hydroflask")) attrs.push("Hydro Flask");
  else if (textBlob.includes("casio")) attrs.push("Casio");
  else attrs.push("Generic");

  // Deduplicate attributes
  const uniqueAttrs = [];
  for (let i = 0; i < attrs.length; i++) {
    if (uniqueAttrs.indexOf(attrs[i]) === -1) {
      uniqueAttrs.push(attrs[i]);
    }
  }

  return {
    ...item,
    attributes: uniqueAttrs,
    brand: uniqueAttrs.find((a) => ["Aquaflask", "Hydro Flask", "Casio", "Generic"].includes(a)) || "Generic",
    vector: vectorizeItem(uniqueAttrs)
  };
}

/**
 * Checks if a vector has all zero entries.
 * @param {number[]} v
 * @returns {boolean}
 */
export function isZeroVector(v) {
  if (!Array.isArray(v) || v.length === 0) return true;
  for (let i = 0; i < v.length; i++) {
    if (v[i] !== 0) return false;
  }
  return true;
}

// ----------------------------------------------------------------------------
// 3. CORE MANUAL LINEAR ALGEBRA PRIMITIVES (READABLE LOOPS)
// ----------------------------------------------------------------------------

/**
 * Dot Product: v1 · v2 = sum_{j=0}^{n-1} (v1[j] * v2[j])
 * @param {number[]} v1
 * @param {number[]} v2
 * @returns {number}
 */
export function computeDotProduct(v1, v2) {
  let sum = 0;
  const len = Math.min(v1.length, v2.length);
  for (let j = 0; j < len; j++) {
    sum += v1[j] * v2[j];
  }
  return sum;
}

/**
 * Euclidean (L2) Norm: ||v|| = sqrt( sum_{j=0}^{n-1} v[j]^2 )
 * @param {number[]} v
 * @returns {number}
 */
export function computeMagnitude(v) {
  let sumOfSquares = 0;
  for (let j = 0; j < v.length; j++) {
    sumOfSquares += v[j] * v[j];
  }
  return Math.sqrt(sumOfSquares);
}

/**
 * Normalizes a vector to unit length: v_hat = v / ||v||
 * Returns a zero vector safely if ||v|| === 0 (never produces NaN).
 * @param {number[]} v
 * @returns {number[]}
 */
export function normalizeVector(v) {
  const norm = computeMagnitude(v);
  const unit = [];
  for (let j = 0; j < v.length; j++) {
    unit.push(norm === 0 ? 0 : v[j] / norm);
  }
  return unit;
}

/**
 * Matrix Transpose: M^T swaps rows and columns.
 * If M is (m x n), M^T is (n x m).
 * @param {number[][]} M
 * @returns {number[][]}
 */
export function transposeMatrix(M) {
  if (!Array.isArray(M) || M.length === 0) return [];
  const rows = M.length;
  const cols = M[0].length;
  const result = [];

  for (let c = 0; c < cols; c++) {
    const newRow = [];
    for (let r = 0; r < rows; r++) {
      newRow.push(M[r][c]);
    }
    result.push(newRow);
  }

  return result;
}

/**
 * Matrix-Matrix Multiplication: C = A * B
 * Requires A to be (m x k) and B to be (k x n); returns (m x n).
 * @param {number[][]} A
 * @param {number[][]} B
 * @returns {number[][]}
 */
export function matrixMultiply(A, B) {
  if (!A.length || !B.length) return [];
  const rowsA = A.length;
  const colsA = A[0].length;
  const rowsB = B.length;
  const colsB = B[0].length;

  if (colsA !== rowsB) {
    throw new Error(`Matrix dimension mismatch: (${rowsA}x${colsA}) cannot multiply (${rowsB}x${colsB})`);
  }

  const C = [];
  for (let i = 0; i < rowsA; i++) {
    const row = [];
    for (let j = 0; j < colsB; j++) {
      let sum = 0;
      for (let k = 0; k < colsA; k++) {
        sum += A[i][k] * B[k][j];
      }
      row.push(sum);
    }
    C.push(row);
  }

  return C;
}

/**
 * Matrix-Vector Multiplication: y = M * v
 * Requires M to be (m x n) and v to be length n; returns vector of length m.
 * @param {number[][]} M
 * @param {number[]} v
 * @returns {number[]}
 */
export function matrixVectorMultiply(M, v) {
  const result = [];
  for (let i = 0; i < M.length; i++) {
    result.push(computeDotProduct(M[i], v));
  }
  return result;
}

/**
 * Row-normalizes every row of a matrix M so each non-zero row has norm 1.
 * @param {number[][]} M
 * @returns {number[][]}
 */
export function normalizeMatrixRows(M) {
  const normalized = [];
  for (let i = 0; i < M.length; i++) {
    normalized.push(normalizeVector(M[i]));
  }
  return normalized;
}

/**
 * Builds an n x n Diagonal Matrix from a 1D diagonal array.
 * @param {number[]} diagValues
 * @returns {number[][]}
 */
export function buildDiagonalMatrix(diagValues) {
  const n = diagValues.length;
  const D = [];
  for (let r = 0; r < n; r++) {
    const row = [];
    for (let c = 0; c < n; c++) {
      row.push(r === c ? diagValues[r] : 0);
    }
    D.push(row);
  }
  return D;
}

// ----------------------------------------------------------------------------
// 4. DYNAMIC IDF RARITY WEIGHTS (PHASE 3 FORMULA)
// w_j = ln((N + 1) / (n_j + 1)) + 1
// ----------------------------------------------------------------------------

/**
 * Computes rarity weights dynamically from the active unclaimed dataset.
 * @param {Array} items - Found items (typically all unclaimed items)
 * @returns {Object} { N, counts, weights, sqrtWeights }
 */
export function computeRarityWeights(items) {
  const activeItems = [];
  for (let i = 0; i < items.length; i++) {
    if (!items[i].claimedStatus) {
      activeItems.push(items[i]);
    }
  }

  const N = activeItems.length;
  const counts = [];
  const weights = [];
  const sqrtWeights = [];

  for (let j = 0; j < VECTOR_DIMENSION; j++) {
    let n_j = 0;
    for (let i = 0; i < N; i++) {
      const vec = activeItems[i].vector;
      if (Array.isArray(vec) && vec[j] > 0) {
        n_j += 1;
      }
    }
    const w_j = Math.log((N + 1) / (n_j + 1)) + 1;
    counts.push(n_j);
    weights.push(w_j);
    sqrtWeights.push(Math.sqrt(w_j));
  }

  return { N, counts, weights, sqrtWeights };
}

/**
 * Returns an all-ones weight array for Basic (Unweighted) Mode.
 */
export function getBasicWeights() {
  const weights = [];
  const sqrtWeights = [];
  for (let j = 0; j < VECTOR_DIMENSION; j++) {
    weights.push(1);
    sqrtWeights.push(1);
  }
  return { weights, sqrtWeights };
}

// ----------------------------------------------------------------------------
// 5. MATRIX-VECTOR SCORING ENGINE (SCORES ALL ITEMS AT ONCE)
// Formula: scores = F_hat * q_hat
// ----------------------------------------------------------------------------

/**
 * Builds the m x 26 feature matrix F from an array of items.
 * @param {Array} items
 * @param {boolean} unclaimedOnly
 * @returns {Object} { rows, cols, matrix, labels, ids }
 */
export function buildFeatureMatrix(items, unclaimedOnly = true) {
  const matrix = [];
  const labels = [];
  const ids = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!unclaimedOnly || !item.claimedStatus) {
      matrix.push(item.vector);
      labels.push(item.title);
      ids.push(item.id);
    }
  }

  return {
    rows: matrix.length,
    cols: VECTOR_DIMENSION,
    matrix,
    labels,
    ids
  };
}

/**
 * Scores ALL provided items in one matrix-vector multiplication:
 *   Basic mode   : s = normalizeRows(F) * normalize(q)
 *   Weighted mode: s = normalizeRows(F * S_w) * normalize(S_w * q)
 *                  where S_w = diag(sqrt(w_0), ..., sqrt(w_25))
 *
 * Also builds transparent step-by-step math breakdowns for every item
 * using the exact same weights and vectors (nothing hardcoded).
 *
 * @param {Array} targetItems - Items to score and display
 * @param {number[]} queryVector - 26-dim query vector
 * @param {Object} options - { mode: "basic" | "weighted", corpusItems?: Array }
 */
export function scoreAllItems(targetItems, queryVector, options = {}) {
  const mode = options.mode === "weighted" ? "weighted" : "basic";
  const corpusItems = Array.isArray(options.corpusItems) ? options.corpusItems : targetItems;

  const rarityInfo = computeRarityWeights(corpusItems);
  const activeWeights = mode === "weighted" ? rarityInfo.weights : getBasicWeights().weights;
  const activeSqrtWeights = mode === "weighted" ? rarityInfo.sqrtWeights : getBasicWeights().sqrtWeights;

  // Guard: Empty / Zero Query Vector
  if (isZeroVector(queryVector)) {
    return {
      isZeroQuery: true,
      mode,
      weights: activeWeights,
      rarityInfo,
      normalizedMatrix: [],
      normalizedQuery: [],
      scoredItems: []
    };
  }

  // Build m x 26 Matrix F for targetItems
  const F = [];
  for (let i = 0; i < targetItems.length; i++) {
    F.push(targetItems[i].vector);
  }

  // Step 1: Apply S_w = diag(sqrt(w_j)) so (sqrt(w_j)*q_j)*(sqrt(w_j)*f_j) = w_j*q_j*f_j
  const S_w = buildDiagonalMatrix(activeSqrtWeights);
  const F_scaled = F.length > 0 ? matrixMultiply(F, S_w) : [];
  const q_scaled = matrixVectorMultiply(S_w, queryVector);

  // Step 2: Normalize rows of F_scaled and normalize q_scaled
  const F_hat = normalizeMatrixRows(F_scaled);
  const q_hat = normalizeVector(q_scaled);

  // Step 3: SINGLE MATRIX-VECTOR PRODUCT SCORES ALL ITEMS AT ONCE!
  const rawScores = F_hat.length > 0 ? matrixVectorMultiply(F_hat, q_hat) : [];

  const normQ = computeMagnitude(q_scaled);

  // Step 4: Build transparent per-item math breakdown
  const scoredItems = [];
  for (let i = 0; i < targetItems.length; i++) {
    const item = targetItems[i];
    const f = item.vector;
    const f_scaled = F_scaled[i];
    const normF = computeMagnitude(f_scaled);

    // Clamp tiny floating-point overflow (e.g. 1.0000000000000002 -> 1)
    let score = rawScores[i] || 0;
    if (score > 1) score = 1;
    if (score < 0) score = 0;

    const percentage = Number((score * 100).toFixed(1));
    const dotProduct = computeDotProduct(q_scaled, f_scaled);
    const denominator = normQ * normF;

    const termDetails = [];
    const matchedFeatures = [];
    const dotTerms = [];

    for (let j = 0; j < VECTOR_DIMENSION; j++) {
      const w_j = activeWeights[j];
      const q_j = queryVector[j];
      const f_j = f[j];
      const weightedProd = w_j * q_j * f_j;
      const weightedQ2 = w_j * q_j * q_j;
      const weightedF2 = w_j * f_j * f_j;
      const isMatched = q_j > 0 && f_j > 0;

      if (isMatched) {
        matchedFeatures.push({
          index: j,
          id: FEATURE_VOCABULARY[j].id,
          group: FEATURE_VOCABULARY[j].group,
          label: FEATURE_VOCABULARY[j].label,
          weight: w_j,
          countInCorpus: rarityInfo.counts[j]
        });
        dotTerms.push(
          mode === "weighted"
            ? `(${w_j.toFixed(3)}×${q_j}×${f_j})`
            : `(${q_j}×${f_j})`
        );
      }

      termDetails.push({
        index: j,
        id: FEATURE_VOCABULARY[j].id,
        group: FEATURE_VOCABULARY[j].group,
        label: FEATURE_VOCABULARY[j].label,
        shortLabel: FEATURE_VOCABULARY[j].shortLabel,
        countInCorpus: rarityInfo.counts[j],
        weight: w_j,
        sqrtWeight: activeSqrtWeights[j],
        qVal: q_j,
        fVal: f_j,
        qwVal: q_scaled[j],
        fwVal: f_scaled[j],
        weightedProduct: weightedProd,
        weightedQ2,
        weightedF2,
        isMatched
      });
    }

    const modeTitle =
      mode === "weighted"
        ? "IDF RARITY WEIGHTED COSINE SIMILARITY"
        : "BASIC (UNWEIGHTED) COSINE SIMILARITY";

    const stepsString = [
      `=== ${modeTitle} ===`,
      `Item: ${item.title}`,
      `Matched Features (${matchedFeatures.length}): ${
        matchedFeatures.length > 0
          ? matchedFeatures.map((m) => m.id).join(", ")
          : "None"
      }`,
      ``,
      `Query Vector q (26-dim) = [${queryVector.join(", ")}]`,
      `Found Vector f (26-dim) = [${f.join(", ")}]`,
      mode === "weighted"
        ? `Rarity Weight Formula   : w_j = ln((N + 1) / (n_j + 1)) + 1   (N = ${rarityInfo.N})`
        : `Weight Mode             : Basic (all w_j = 1.0)`,
      ``,
      `STEP 1: Numerator (Weighted Dot Product)`,
      `  Numerator = ${dotTerms.length > 0 ? dotTerms.join(" + ") : "0"} = ${dotProduct.toFixed(4)}`,
      ``,
      `STEP 2: Vector Norms`,
      `  ||q_w|| = sqrt(sum(w_j * q_j^2)) = ${normQ.toFixed(4)}`,
      `  ||f_w|| = sqrt(sum(w_j * f_j^2)) = ${normF.toFixed(4)}`,
      ``,
      `STEP 3: Matrix-Vector Product Check (F_hat · q_hat)_${i + 1}`,
      denominator === 0
        ? `  cos(theta) = 0 (Zero-norm guard triggered)`
        : `  cos(theta) = ${dotProduct.toFixed(4)} / (${normQ.toFixed(4)} × ${normF.toFixed(4)}) = ${dotProduct.toFixed(4)} / ${denominator.toFixed(4)} = ${score.toFixed(4)}`,
      ``,
      `FINAL MATCH PERCENTAGE: ${percentage.toFixed(1)}%`
    ].join("\n");

    scoredItems.push({
      item,
      mathResult: {
        mode,
        score: Number(score.toFixed(6)),
        percentage,
        dotProduct: Number(dotProduct.toFixed(4)),
        normQ: Number(normQ.toFixed(4)),
        normF: Number(normF.toFixed(4)),
        denominator: Number(denominator.toFixed(4)),
        N: rarityInfo.N,
        matchedFeatures,
        termDetails,
        stepsString
      }
    });
  }

  return {
    isZeroQuery: false,
    mode,
    weights: activeWeights,
    rarityInfo,
    normalizedMatrix: F_hat,
    normalizedQuery: q_hat,
    scoredItems
  };
}

/**
 * Convenience single-pair helper (calls the exact same scoring engine).
 */
export function computeCosineSimilarity(q, f, mode = "basic") {
  const dummyItem = { id: "single", title: "Comparison", vector: f, claimedStatus: false };
  const out = scoreAllItems([dummyItem], q, { mode, corpusItems: [dummyItem] });
  if (out.isZeroQuery || out.scoredItems.length === 0) {
    return { score: 0, percentage: 0, dotProduct: 0, normQ: 0, normF: 0, denominator: 0 };
  }
  return out.scoredItems[0].mathResult;
}

/**
 * Formats a vector nicely as "[1, 0, 0, ...]".
 */
export function formatVector(v) {
  if (!Array.isArray(v)) return "[]";
  return `[${v.join(", ")}]`;
}