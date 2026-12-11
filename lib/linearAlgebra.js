/**
 * ============================================================================
 * HANAPCAMPUS - MANUAL LINEAR ALGEBRA ENGINE
 * Course: Linear Algebra with Software Simulation (Long Exam 2)
 * ============================================================================
 * All vector and matrix operations below use basic JavaScript arrays, loops,
 * and standard arithmetic (no black-box math libraries) for 100% transparency.
 */

// ----------------------------------------------------------------------------
// 1. FEATURE VECTOR MAPPING (n = 9 dimensions)
// Each item is represented as a binary column vector in {0, 1}^9
// ----------------------------------------------------------------------------
export const FEATURE_INDEX = {
  TYPE_TUMBLER: 0,       // Tumbler / Water Bottle
  TYPE_UMBRELLA: 1,      // Umbrella / Payong
  TYPE_CALCULATOR: 2,    // Scientific Calculator
  TYPE_ID_WALLET_BAG: 3, // ID Lace / Wallet / Bag
  COLOR_BLACK_DARK: 4,   // Black / Dark
  COLOR_NON_BLACK: 5,    // Non-Black (Bright / Colored / Silver)
  MARK_SPECIAL: 6,       // Stickers, Decals, Dents, Name tag
  LOC_LIBRARY_STUDY: 7,  // Main Library / Study Area / Classroom
  LOC_CANTEEN_GROUNDS: 8 // College Canteen / Campus Grounds / Gate / Gym
};

export const FEATURE_META = [
  {
    index: 0,
    key: "typeTumbler",
    group: "Item Type",
    label: "Tumbler / Water Bottle",
    shortLabel: "Tumb",
    weight: 3.5
  },
  {
    index: 1,
    key: "typeUmbrella",
    group: "Item Type",
    label: "Umbrella / Payong",
    shortLabel: "Payg",
    weight: 3.5
  },
  {
    index: 2,
    key: "typeCalculator",
    group: "Item Type",
    label: "Scientific Calculator",
    shortLabel: "Calc",
    weight: 3.5
  },
  {
    index: 3,
    key: "typeIdWalletBag",
    group: "Item Type",
    label: "ID Lace / Wallet / Bag",
    shortLabel: "ID/Wl",
    weight: 3.5
  },
  {
    index: 4,
    key: "colorBlack",
    group: "Color",
    label: "Black / Dark",
    shortLabel: "Dark",
    weight: 1.5
  },
  {
    index: 5,
    key: "colorNonBlack",
    group: "Color",
    label: "Non-Black (Bright / Colored / Silver)",
    shortLabel: "Clr",
    weight: 1.5
  },
  {
    index: 6,
    key: "markSpecial",
    group: "Special Mark",
    label: "Stickers, Decals, Dents, or Name Tag",
    shortLabel: "Mark",
    weight: 2.0
  },
  {
    index: 7,
    key: "locLibrary",
    group: "Location",
    label: "Main Library / Study Area",
    shortLabel: "Lib",
    weight: 1.0
  },
  {
    index: 8,
    key: "locCanteen",
    group: "Location",
    label: "College Canteen / Campus Grounds",
    shortLabel: "Cant",
    weight: 1.0
  }
];

// ----------------------------------------------------------------------------
// 2. EXPLICIT DIAGONAL WEIGHT MATRIX W (Size 9 x 9)
// Weights:
//   - Item Types (indices 0-3) = 3.5 (Most important: a tumbler is not a payong)
//   - Color      (indices 4-5) = 1.5
//   - Marks      (index 6)     = 2.0 (Stickers/name tags strongly identify items)
//   - Location   (indices 7-8) = 1.0 (Items can be moved, so lowest weight)
// ----------------------------------------------------------------------------
export const W_DIAGONAL = [3.5, 3.5, 3.5, 3.5, 1.5, 1.5, 2.0, 1.0, 1.0];

/**
 * Builds the explicit 9x9 diagonal matrix W using nested for-loops.
 * W[i][j] = W_DIAGONAL[i] if i === j, otherwise 0.
 * @returns {number[][]} 9x9 Diagonal Weight Matrix
 */
export function buildDiagonalWeightMatrix() {
  const n = W_DIAGONAL.length;
  const W = [];

  for (let row = 0; row < n; row++) {
    const currentRow = [];
    for (let col = 0; col < n; col++) {
      if (row === col) {
        currentRow.push(W_DIAGONAL[row]);
      } else {
        currentRow.push(0);
      }
    }
    W.push(currentRow);
  }

  return W;
}

export const WEIGHT_MATRIX_9X9 = buildDiagonalWeightMatrix();

// ----------------------------------------------------------------------------
// 3. VECTORIZATION FUNCTION
// Converts user form inputs into a 9-dimensional binary vector in {0, 1}^9
// ----------------------------------------------------------------------------
/**
 * Converts either checkbox state booleans OR categorical form fields
 * into a 9-element binary array [x0, x1, ..., x8].
 * @param {Object} itemData
 * @returns {number[]} 9-dimensional binary vector
 */
export function vectorizeItem(itemData) {
  const vector = [0, 0, 0, 0, 0, 0, 0, 0, 0];

  if (!itemData) {
    return vector;
  }

  // Case A: Direct boolean checkboxes (used in the Smart Matcher query form)
  if (itemData.typeTumbler) vector[FEATURE_INDEX.TYPE_TUMBLER] = 1;
  if (itemData.typeUmbrella) vector[FEATURE_INDEX.TYPE_UMBRELLA] = 1;
  if (itemData.typeCalculator) vector[FEATURE_INDEX.TYPE_CALCULATOR] = 1;
  if (itemData.typeIdWalletBag) vector[FEATURE_INDEX.TYPE_ID_WALLET_BAG] = 1;
  if (itemData.colorBlack) vector[FEATURE_INDEX.COLOR_BLACK_DARK] = 1;
  if (itemData.colorNonBlack) vector[FEATURE_INDEX.COLOR_NON_BLACK] = 1;
  if (itemData.markSpecial) vector[FEATURE_INDEX.MARK_SPECIAL] = 1;
  if (itemData.locLibrary) vector[FEATURE_INDEX.LOC_LIBRARY_STUDY] = 1;
  if (itemData.locCanteen) vector[FEATURE_INDEX.LOC_CANTEEN_GROUNDS] = 1;

  // Case B: Categorical dropdown values (used in the Report Found Item form)
  if (typeof itemData.type === "string") {
    const t = itemData.type.toLowerCase();
    if (t.includes("tumbler") || t.includes("bottle")) {
      vector[FEATURE_INDEX.TYPE_TUMBLER] = 1;
    } else if (t.includes("umbrella") || t.includes("payong")) {
      vector[FEATURE_INDEX.TYPE_UMBRELLA] = 1;
    } else if (t.includes("calculator") || t.includes("calc")) {
      vector[FEATURE_INDEX.TYPE_CALCULATOR] = 1;
    } else if (
      t.includes("id") ||
      t.includes("wallet") ||
      t.includes("bag") ||
      t.includes("lanyard")
    ) {
      vector[FEATURE_INDEX.TYPE_ID_WALLET_BAG] = 1;
    }
  }

  if (typeof itemData.color === "string") {
    const c = itemData.color.toLowerCase();
    if (c === "black/dark" || c === "black" || c === "dark") {
      vector[FEATURE_INDEX.COLOR_BLACK_DARK] = 1;
    } else if (c.length > 0) {
      vector[FEATURE_INDEX.COLOR_NON_BLACK] = 1;
    }
  }

  if (typeof itemData.hasMarks === "boolean" && itemData.hasMarks) {
    vector[FEATURE_INDEX.MARK_SPECIAL] = 1;
  } else if (
    typeof itemData.marks === "string" &&
    itemData.marks.trim() !== "" &&
    itemData.marks.toLowerCase() !== "none"
  ) {
    vector[FEATURE_INDEX.MARK_SPECIAL] = 1;
  }

  if (typeof itemData.locationCategory === "string") {
    const loc = itemData.locationCategory.toLowerCase();
    if (loc.includes("library") || loc.includes("study") || loc.includes("room")) {
      vector[FEATURE_INDEX.LOC_LIBRARY_STUDY] = 1;
    } else if (
      loc.includes("canteen") ||
      loc.includes("grounds") ||
      loc.includes("gate") ||
      loc.includes("gym")
    ) {
      vector[FEATURE_INDEX.LOC_CANTEEN_GROUNDS] = 1;
    }
  }

  return vector;
}

/**
 * Checks if a vector is the Zero Vector [0, 0, 0, 0, 0, 0, 0, 0, 0].
 * @param {number[]} v
 * @returns {boolean}
 */
export function isZeroVector(v) {
  if (!Array.isArray(v) || v.length === 0) return true;
  for (let i = 0; i < v.length; i++) {
    if (v[i] !== 0) {
      return false;
    }
  }
  return true;
}

// ----------------------------------------------------------------------------
// 4. MATRIX-VECTOR MULTIPLICATION: v_w = W * v
// ----------------------------------------------------------------------------
/**
 * Multiplies the 9x9 Diagonal Weight Matrix W by a 9-dim vector v.
 * Formula: (W * v)_i = sum_{j=0}^{8} W[i][j] * v[j]
 * @param {number[]} v - Raw 9-dim binary vector
 * @returns {number[]} Weighted 9-dim vector
 */
export function applyWeightMatrix(v) {
  const n = WEIGHT_MATRIX_9X9.length;
  const weighted = [];

  for (let row = 0; row < n; row++) {
    let rowSum = 0;
    for (let col = 0; col < n; col++) {
      rowSum += WEIGHT_MATRIX_9X9[row][col] * (v[col] || 0);
    }
    // Round to 4 decimal places to avoid floating-point noise like 1.5000000001
    weighted.push(Number(rowSum.toFixed(4)));
  }

  return weighted;
}

// ----------------------------------------------------------------------------
// 5. DOT PRODUCT: v1 · v2 = Σ (v1[j] * v2[j])
// ----------------------------------------------------------------------------
/**
 * Manually computes the Euclidean Dot Product of two equal-length vectors.
 * @param {number[]} v1
 * @param {number[]} v2
 * @returns {number}
 */
export function computeDotProduct(v1, v2) {
  let sum = 0;
  const length = Math.min(v1.length, v2.length);

  for (let j = 0; j < length; j++) {
    sum += v1[j] * v2[j];
  }

  return Number(sum.toFixed(6));
}

// ----------------------------------------------------------------------------
// 6. VECTOR MAGNITUDE (EUCLIDEAN / L2 NORM): ||v|| = √( Σ v[j]^2 )
// ----------------------------------------------------------------------------
/**
 * Manually computes the Euclidean Norm (magnitude/length) of a vector.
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

// ----------------------------------------------------------------------------
// 7. WEIGHTED COSINE SIMILARITY
// Formula: cos(θ) = (q_w · f_w) / ( ||q_w|| * ||f_w|| )
// ----------------------------------------------------------------------------
/**
 * Computes Weighted Cosine Similarity between raw lost query vector q
 * and raw found item vector f, returning all intermediate values and a
 * human-readable step-by-step proof string for grading.
 *
 * @param {number[]} q - Lost item query vector in {0, 1}^9
 * @param {number[]} f - Found item vector in {0, 1}^9
 * @returns {Object} { score, percentage, dotProduct, normQ, normF, qw, fw, termDetails, stepsString }
 */
export function computeCosineSimilarity(q, f) {
  // Step 1: Apply Diagonal Weight Matrix W (q_w = W * q, f_w = W * f)
  const qw = applyWeightMatrix(q);
  const fw = applyWeightMatrix(f);

  // Step 2: Compute Dot Product (q_w · f_w)
  const dotProduct = computeDotProduct(qw, fw);

  // Step 3: Compute Magnitudes (||q_w|| and ||f_w||)
  const normQ = computeMagnitude(qw);
  const normF = computeMagnitude(fw);

  // Step 4: Safe Cosine Similarity Division (Prevent Division-by-Zero / NaN)
  let score = 0;
  const denominator = normQ * normF;

  if (normQ === 0 || normF === 0 || denominator === 0) {
    score = 0;
  } else {
    score = dotProduct / denominator;
    // Clamp minor floating-point overflow (e.g., 1.0000000000000002 -> 1.0)
    if (score > 1) score = 1;
    if (score < 0) score = 0;
  }

  const percentage = Number((score * 100).toFixed(1));

  // Build detailed per-feature breakdown for UI modal and grading
  const termDetails = [];
  const dotTermsText = [];
  const normQTermsText = [];
  const normFTermsText = [];

  for (let j = 0; j < 9; j++) {
    const product = Number((qw[j] * fw[j]).toFixed(4));
    const qwSq = Number((qw[j] * qw[j]).toFixed(4));
    const fwSq = Number((fw[j] * fw[j]).toFixed(4));

    termDetails.push({
      index: j,
      label: FEATURE_META[j].label,
      shortLabel: FEATURE_META[j].shortLabel,
      weight: W_DIAGONAL[j],
      qVal: q[j],
      fVal: f[j],
      qwVal: qw[j],
      fwVal: fw[j],
      product: product,
      qwSquared: qwSq,
      fwSquared: fwSq,
      isMatched: q[j] === 1 && f[j] === 1
    });

    dotTermsText.push(`(${qw[j]} × ${fw[j]})`);
    normQTermsText.push(`${qw[j]}²`);
    normFTermsText.push(`${fw[j]}²`);
  }

  // Construct transparent plain-text step-by-step proof
  const stepsString = [
    `=== WEIGHTED COSINE SIMILARITY BREAKDOWN ===`,
    `Raw Query Vector (q)     = [${q.join(", ")}]`,
    `Raw Found Vector (f)     = [${f.join(", ")}]`,
    `Diagonal Weights (W)     = [${W_DIAGONAL.join(", ")}]`,
    ``,
    `STEP 1: Matrix-Vector Multiplication (q_w = W·q, f_w = W·f)`,
    `  q_w = [${qw.join(", ")}]`,
    `  f_w = [${fw.join(", ")}]`,
    ``,
    `STEP 2: Dot Product (q_w · f_w)`,
    `  q_w · f_w = ${dotTermsText.join(" + ")}`,
    `  q_w · f_w = ${dotProduct.toFixed(4)}`,
    ``,
    `STEP 3: Euclidean Norms (||q_w|| and ||f_w||)`,
    `  ||q_w|| = √( ${normQTermsText.join(" + ")} ) = √(${(normQ * normQ).toFixed(4)}) = ${normQ.toFixed(4)}`,
    `  ||f_w|| = √( ${normFTermsText.join(" + ")} ) = √(${(normF * normF).toFixed(4)}) = ${normF.toFixed(4)}`,
    ``,
    `STEP 4: Cosine Similarity cos(θ) = (q_w · f_w) / (||q_w|| × ||f_w||)`,
    denominator === 0
      ? `  cos(θ) = 0 (Zero-vector guard triggered to prevent division by zero)`
      : `  cos(θ) = ${dotProduct.toFixed(4)} / (${normQ.toFixed(4)} × ${normF.toFixed(4)}) = ${dotProduct.toFixed(4)} / ${denominator.toFixed(4)} = ${score.toFixed(4)}`,
    ``,
    `FINAL MATCH SCORE: ${percentage}%`
  ].join("\n");

  return {
    score: Number(score.toFixed(6)),
    percentage,
    dotProduct: Number(dotProduct.toFixed(4)),
    normQ: Number(normQ.toFixed(4)),
    normF: Number(normF.toFixed(4)),
    denominator: Number(denominator.toFixed(4)),
    qw,
    fw,
    termDetails,
    stepsString
  };
}

// ----------------------------------------------------------------------------
// 8. MATRIX F BUILDER (Stacks all unclaimed found items into an m x 9 Matrix)
// ----------------------------------------------------------------------------
/**
 * Builds Matrix F (dimensions m x 9) from an array of found items.
 * Only unclaimed items are included by default.
 * @param {Array} items
 * @returns {Object} { rows: m, cols: 9, matrix: number[][], labels: string[] }
 */
export function buildFeatureMatrix(items) {
  const matrix = [];
  const labels = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item.claimedStatus) {
      matrix.push(item.vector);
      labels.push(item.title);
    }
  }

  return {
    rows: matrix.length,
    cols: 9,
    matrix,
    labels
  };
}

/**
 * Formats a vector nicely as "[1, 0, 0, 0, 1, 0, 1, 1, 0]".
 * @param {number[]} v
 * @returns {string}
 */
export function formatVector(v) {
  if (!Array.isArray(v)) return "[0, 0, 0, 0, 0, 0, 0, 0, 0]";
  return `[${v.join(", ")}]`;
}