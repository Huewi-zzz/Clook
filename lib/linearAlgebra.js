/**
 * ============================================================================
 * CLOOK - MANUAL LINEAR ALGEBRA ENGINE (DYNAMIC VOCABULARY + IDF RARITY)
 * Course: Linear Algebra with Software Simulation (Long Exam 2)
 * ============================================================================
 * Supports BOTH:
 *   1. The 26 standardized campus base features (indices 0 - 25)
 *   2. Unlimited user-entered custom tags across Type, Color, Marks, Location,
 *      and Brand — dynamically expanding the vector space R^n (n >= 26) so
 *      Matrix F (m x n) and query vector q (n x 1) always align cleanly.
 *
 * All math primitives (dot product, Euclidean norm, transpose, matrix multiply,
 * row normalization, matrix-vector scoring) use readable manual for-loops.
 */

// ----------------------------------------------------------------------------
// 1. BASE 26-DIMENSION FEATURE VOCABULARY
// ----------------------------------------------------------------------------
export const FEATURE_VOCABULARY = [
  // Group 1: Type (indices 0 - 5)
  { index: 0, id: "Tumbler", group: "Type", label: "Tumbler / Water Bottle", shortLabel: "Tumb", isCustom: false },
  { index: 1, id: "Umbrella", group: "Type", label: "Umbrella / Payong", shortLabel: "Umbr", isCustom: false },
  { index: 2, id: "Calculator", group: "Type", label: "Scientific Calculator", shortLabel: "Calc", isCustom: false },
  { index: 3, id: "ID/Wallet", group: "Type", label: "ID Lace / Wallet", shortLabel: "ID/Wl", isCustom: false },
  { index: 4, id: "Electronics", group: "Type", label: "Electronics / Gadgets", shortLabel: "Elec", isCustom: false },
  { index: 5, id: "Bag", group: "Type", label: "Bag / Pouch", shortLabel: "Bag", isCustom: false },

  // Group 2: Color (indices 6 - 10)
  { index: 6, id: "Black", group: "Color", label: "Black / Dark", shortLabel: "Blk", isCustom: false },
  { index: 7, id: "Blue", group: "Color", label: "Blue", shortLabel: "Blue", isCustom: false },
  { index: 8, id: "Red", group: "Color", label: "Red / Maroon", shortLabel: "Red", isCustom: false },
  { index: 9, id: "Silver/Gray", group: "Color", label: "Silver / Gray", shortLabel: "Slv", isCustom: false },
  { index: 10, id: "Other Color", group: "Color", label: "Other Color", shortLabel: "OthC", isCustom: false },

  // Group 3: Marks (indices 11 - 15)
  { index: 11, id: "Stickers", group: "Marks", label: "Stickers / Decals", shortLabel: "Stkr", isCustom: false },
  { index: 12, id: "Scratches", group: "Marks", label: "Scratches", shortLabel: "Scrt", isCustom: false },
  { index: 13, id: "Name Tag", group: "Marks", label: "Name Tag / Label", shortLabel: "Name", isCustom: false },
  { index: 14, id: "Strap", group: "Marks", label: "Strap / Lanyard / Pin", shortLabel: "Strp", isCustom: false },
  { index: 15, id: "Dent", group: "Marks", label: "Dent", shortLabel: "Dent", isCustom: false },

  // Group 4: Location (indices 16 - 21)
  { index: 16, id: "Main Library", group: "Location", label: "Main Library / Study Area", shortLabel: "Lib", isCustom: false },
  { index: 17, id: "College Canteen", group: "Location", label: "College Canteen", shortLabel: "Cant", isCustom: false },
  { index: 18, id: "Gymnasium", group: "Location", label: "Gymnasium", shortLabel: "Gym", isCustom: false },
  { index: 19, id: "Admin Bldg", group: "Location", label: "Admin Bldg / OSA", shortLabel: "Admn", isCustom: false },
  { index: 20, id: "Engineering Bldg", group: "Location", label: "Engineering Bldg", shortLabel: "Engg", isCustom: false },
  { index: 21, id: "Main Gate / Grounds", group: "Location", label: "Main Gate / Grounds", shortLabel: "Gate", isCustom: false },

  // Group 5: Brand (indices 22 - 25)
  { index: 22, id: "Aquaflask", group: "Brand", label: "Aquaflask", shortLabel: "Aqfl", isCustom: false },
  { index: 23, id: "Hydro Flask", group: "Brand", label: "Hydro Flask", shortLabel: "Hydr", isCustom: false },
  { index: 24, id: "Casio", group: "Brand", label: "Casio", shortLabel: "Casi", isCustom: false },
  { index: 25, id: "Generic", group: "Brand", label: "Generic / Other Brand", shortLabel: "Genr", isCustom: false }
];

export const VECTOR_DIMENSION = FEATURE_VOCABULARY.length; // Base 26 dimensions
export const FEATURE_GROUPS = ["Type", "Color", "Marks", "Location", "Brand"];

export const FEATURE_ID_TO_INDEX = {};
for (let i = 0; i < FEATURE_VOCABULARY.length; i++) {
  FEATURE_ID_TO_INDEX[FEATURE_VOCABULARY[i].id] = FEATURE_VOCABULARY[i].index;
}

// ----------------------------------------------------------------------------
// 2. TAG NORMALIZATION & DYNAMIC VOCABULARY BUILDER
// ----------------------------------------------------------------------------

/**
 * Cleans user-typed tag text (trims outer whitespace & collapses extra spaces).
 */
export function normalizeTagLabel(raw) {
  if (typeof raw !== "string") return "";
  return raw.trim().replace(/\s+/g, " ");
}

/**
 * Case-insensitive comparison key so "jisulife" and "Jisulife" match the same column.
 */
export function normalizeTagKey(raw) {
  return normalizeTagLabel(raw).toLowerCase();
}

/**
 * Builds the active feature vocabulary (base 26 + any custom tags found in
 * campus items or the user's current query).
 * @param {Array} items - Found items on the board
 * @param {Array} queryTags - Optional array of strings or { label, group } objects
 * @returns {Array} Ordered vocabulary array
 */
export function buildActiveVocabulary(items = [], queryTags = []) {
  const vocab = [];
  const seenKeys = {};

  // Start with the 26 base features
  for (let i = 0; i < FEATURE_VOCABULARY.length; i++) {
    const base = FEATURE_VOCABULARY[i];
    vocab.push({ ...base });
    seenKeys[normalizeTagKey(base.id)] = base.index;
  }

  const addTagIfNew = (rawLabel, groupHint = "Custom") => {
    const label = normalizeTagLabel(rawLabel);
    const key = normalizeTagKey(label);
    if (!key || typeof seenKeys[key] === "number") return;

    const newIndex = vocab.length;
    const shortLabel = label.length > 6 ? label.slice(0, 5) + "." : label;

    vocab.push({
      index: newIndex,
      id: label,
      group: groupHint || "Custom",
      label,
      shortLabel,
      isCustom: true
    });
    seenKeys[key] = newIndex;
  };

  // Append custom tags from stored items
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item || !Array.isArray(item.attributes)) continue;
    const groupMap = item.tagGroups || {};
    for (let j = 0; j < item.attributes.length; j++) {
      const attr = item.attributes[j];
      const key = normalizeTagKey(attr);
      addTagIfNew(attr, groupMap[key] || "Custom");
    }
  }

  // Append custom tags from the current query
  if (Array.isArray(queryTags)) {
    for (let i = 0; i < queryTags.length; i++) {
      const entry = queryTags[i];
      if (typeof entry === "string") {
        addTagIfNew(entry, "Custom");
      } else if (entry && typeof entry === "object") {
        addTagIfNew(entry.label || entry.id || "", entry.group || "Custom");
      }
    }
  }

  return vocab;
}

// ----------------------------------------------------------------------------
// 3. VECTORIZATION & LEGACY MIGRATION
// ----------------------------------------------------------------------------

/**
 * Converts an array of tag strings / { label, group } objects OR a boolean map
 * into a binary vector aligned to the given vocabulary (defaults to base 26).
 */
export function vectorizeItem(input, vocabulary = FEATURE_VOCABULARY) {
  const dim = vocabulary.length;
  const vector = [];
  const keyToIndex = {};

  for (let i = 0; i < dim; i++) {
    vector.push(0);
    keyToIndex[normalizeTagKey(vocabulary[i].id)] = i;
  }

  if (!input) return vector;

  if (Array.isArray(input)) {
    for (let i = 0; i < input.length; i++) {
      const entry = input[i];
      const raw =
        typeof entry === "string"
          ? entry
          : entry && typeof entry === "object"
          ? entry.label || entry.id || ""
          : "";
      const key = normalizeTagKey(raw);
      const idx = keyToIndex[key];
      if (typeof idx === "number") {
        vector[idx] = 1;
      }
    }
    return vector;
  }

  if (typeof input === "object") {
    const keys = Object.keys(input);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const val = input[k];
      const idx = keyToIndex[normalizeTagKey(k)];
      if (typeof idx === "number" && val) {
        vector[idx] = typeof val === "number" ? val : 1;
      }
    }
  }

  return vector;
}

/**
 * Extracts active feature labels from a binary vector.
 */
export function vectorToAttributeIds(vector, vocabulary = FEATURE_VOCABULARY) {
  const ids = [];
  if (!Array.isArray(vector)) return ids;
  const limit = Math.min(vector.length, vocabulary.length);
  for (let i = 0; i < limit; i++) {
    if (vector[i] > 0) {
      ids.push(vocabulary[i].id);
    }
  }
  return ids;
}

/**
 * Safely migrates legacy 9-dim items while preserving any custom attributes
 * added in the dynamic vocabulary version.
 */
export function migrateLegacyItem(item) {
  if (!item || typeof item !== "object") return null;

  // Preserve items that already have valid attributes (including custom tags!)
  if (Array.isArray(item.attributes) && item.attributes.length > 0) {
    const cleanedAttrs = [];
    const seen = {};
    for (let i = 0; i < item.attributes.length; i++) {
      const label = normalizeTagLabel(item.attributes[i]);
      const key = normalizeTagKey(label);
      if (key && !seen[key]) {
        cleanedAttrs.push(label);
        seen[key] = true;
      }
    }
    return {
      ...item,
      attributes: cleanedAttrs,
      tagGroups: item.tagGroups || {},
      vector:
        Array.isArray(item.vector) && item.vector.length >= VECTOR_DIMENSION
          ? item.vector
          : vectorizeItem(cleanedAttrs, FEATURE_VOCABULARY)
    };
  }

  // Already a valid 26-dim item missing its attributes array
  if (Array.isArray(item.vector) && item.vector.length === VECTOR_DIMENSION) {
    return {
      ...item,
      attributes: vectorToAttributeIds(item.vector, FEATURE_VOCABULARY),
      tagGroups: item.tagGroups || {}
    };
  }

  // Migrate legacy 9-dim LocalStorage items from text fields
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

  if (textBlob.includes("bag") || textBlob.includes("pouch")) attrs.push("Bag");
  else if (textBlob.includes("tumbler") || textBlob.includes("bottle") || textBlob.includes("flask")) attrs.push("Tumbler");
  else if (textBlob.includes("umbrella") || textBlob.includes("payong")) attrs.push("Umbrella");
  else if (textBlob.includes("calculator") || textBlob.includes("calc")) attrs.push("Calculator");
  else if (textBlob.includes("earbud") || textBlob.includes("powerbank") || textBlob.includes("charger") || textBlob.includes("electronic")) attrs.push("Electronics");
  else attrs.push("ID/Wallet");

  if (textBlob.includes("black") || textBlob.includes("charcoal") || textBlob.includes("dark")) attrs.push("Black");
  else if (textBlob.includes("blue") || textBlob.includes("navy")) attrs.push("Blue");
  else if (textBlob.includes("red") || textBlob.includes("maroon")) attrs.push("Red");
  else if (textBlob.includes("silver") || textBlob.includes("gray") || textBlob.includes("grey")) attrs.push("Silver/Gray");
  else attrs.push("Other Color");

  const marksLower = (item.marks || "").toLowerCase();
  if (marksLower && marksLower !== "none") {
    if (marksLower.includes("sticker") || marksLower.includes("decal")) attrs.push("Stickers");
    if (marksLower.includes("scratch")) attrs.push("Scratches");
    if (marksLower.includes("name") || marksLower.includes("tag") || marksLower.includes("initial")) attrs.push("Name Tag");
    if (marksLower.includes("strap") || marksLower.includes("lanyard") || marksLower.includes("pin") || marksLower.includes("keychain")) attrs.push("Strap");
    if (marksLower.includes("dent")) attrs.push("Dent");
  }

  if (textBlob.includes("library") || textBlob.includes("study") || textBlob.includes("gazebo")) attrs.push("Main Library");
  else if (textBlob.includes("canteen") || textBlob.includes("lagoon")) attrs.push("College Canteen");
  else if (textBlob.includes("gym")) attrs.push("Gymnasium");
  else if (textBlob.includes("admin") || textBlob.includes("osa")) attrs.push("Admin Bldg");
  else if (textBlob.includes("engg") || textBlob.includes("engineering") || textBlob.includes("room")) attrs.push("Engineering Bldg");
  else attrs.push("Main Gate / Grounds");

  if (textBlob.includes("aquaflask")) attrs.push("Aquaflask");
  else if (textBlob.includes("hydro flask") || textBlob.includes("hydroflask")) attrs.push("Hydro Flask");
  else if (textBlob.includes("casio")) attrs.push("Casio");
  else attrs.push("Generic");

  const uniqueAttrs = [];
  for (let i = 0; i < attrs.length; i++) {
    if (uniqueAttrs.indexOf(attrs[i]) === -1) uniqueAttrs.push(attrs[i]);
  }

  return {
    ...item,
    attributes: uniqueAttrs,
    tagGroups: {},
    brand:
      uniqueAttrs.find((a) => ["Aquaflask", "Hydro Flask", "Casio", "Generic"].includes(a)) ||
      "Generic",
    vector: vectorizeItem(uniqueAttrs, FEATURE_VOCABULARY)
  };
}

export function isZeroVector(v) {
  if (!Array.isArray(v) || v.length === 0) return true;
  for (let i = 0; i < v.length; i++) {
    if (v[i] !== 0) return false;
  }
  return true;
}

// ----------------------------------------------------------------------------
// 4. CORE MANUAL LINEAR ALGEBRA PRIMITIVES (READABLE LOOPS)
// ----------------------------------------------------------------------------

export function computeDotProduct(v1, v2) {
  let sum = 0;
  const len = Math.min(v1.length, v2.length);
  for (let j = 0; j < len; j++) {
    sum += v1[j] * v2[j];
  }
  return sum;
}

export function computeMagnitude(v) {
  let sumOfSquares = 0;
  for (let j = 0; j < v.length; j++) {
    sumOfSquares += v[j] * v[j];
  }
  return Math.sqrt(sumOfSquares);
}

export function normalizeVector(v) {
  const norm = computeMagnitude(v);
  const unit = [];
  for (let j = 0; j < v.length; j++) {
    unit.push(norm === 0 ? 0 : v[j] / norm);
  }
  return unit;
}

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

export function matrixVectorMultiply(M, v) {
  const result = [];
  for (let i = 0; i < M.length; i++) {
    result.push(computeDotProduct(M[i], v));
  }
  return result;
}

export function normalizeMatrixRows(M) {
  const normalized = [];
  for (let i = 0; i < M.length; i++) {
    normalized.push(normalizeVector(M[i]));
  }
  return normalized;
}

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

// Helper: Resolve an item's vector against any active vocabulary
function resolveItemVector(item, vocabulary) {
  if (Array.isArray(item.attributes) && item.attributes.length > 0) {
    return vectorizeItem(item.attributes, vocabulary);
  }
  if (Array.isArray(item.vector)) {
    if (item.vector.length === vocabulary.length) {
      return item.vector;
    }
    // Pad or map from base vocabulary
    const padded = [];
    for (let j = 0; j < vocabulary.length; j++) {
      padded.push(j < item.vector.length ? item.vector[j] : 0);
    }
    return padded;
  }
  return vectorizeItem([], vocabulary);
}

// ----------------------------------------------------------------------------
// 5. DYNAMIC IDF RARITY WEIGHTS: w_j = ln((N + 1) / (n_j + 1)) + 1
// ----------------------------------------------------------------------------

export function computeRarityWeights(items, vocabulary = FEATURE_VOCABULARY) {
  const activeItems = [];
  for (let i = 0; i < items.length; i++) {
    if (!items[i].claimedStatus) {
      activeItems.push(items[i]);
    }
  }

  const N = activeItems.length;
  const dim = vocabulary.length;
  const activeVectors = [];
  for (let i = 0; i < N; i++) {
    activeVectors.push(resolveItemVector(activeItems[i], vocabulary));
  }

  const counts = [];
  const weights = [];
  const sqrtWeights = [];

  for (let j = 0; j < dim; j++) {
    let n_j = 0;
    for (let i = 0; i < N; i++) {
      if (activeVectors[i][j] > 0) {
        n_j += 1;
      }
    }
    const w_j = Math.log((N + 1) / (n_j + 1)) + 1;
    counts.push(n_j);
    weights.push(w_j);
    sqrtWeights.push(Math.sqrt(w_j));
  }

  return { N, dimension: dim, counts, weights, sqrtWeights };
}

export function getBasicWeights(dimension = VECTOR_DIMENSION) {
  const weights = [];
  const sqrtWeights = [];
  for (let j = 0; j < dimension; j++) {
    weights.push(1);
    sqrtWeights.push(1);
  }
  return { weights, sqrtWeights };
}

// ----------------------------------------------------------------------------
// 6. MATRIX F BUILDER & MATRIX-VECTOR SCORING ENGINE (s = F_hat * q_hat)
// ----------------------------------------------------------------------------

export function buildFeatureMatrix(
  items,
  unclaimedOnly = true,
  vocabulary = FEATURE_VOCABULARY
) {
  const matrix = [];
  const labels = [];
  const ids = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!unclaimedOnly || !item.claimedStatus) {
      matrix.push(resolveItemVector(item, vocabulary));
      labels.push(item.title);
      ids.push(item.id);
    }
  }

  return {
    rows: matrix.length,
    cols: vocabulary.length,
    matrix,
    labels,
    ids,
    vocabulary
  };
}

/**
 * Scores ALL targetItems simultaneously via normalized matrix-vector product.
 * Accepts EITHER:
 *   - queryInput as a numeric binary vector (backward-compatible with verifyMath.mjs)
 *   - queryInput as an array of tag strings or { label, group } objects (dynamic custom tags)
 */
export function scoreAllItems(targetItems, queryInput, options = {}) {
  const mode = options.mode === "weighted" ? "weighted" : "basic";
  const corpusItems = Array.isArray(options.corpusItems) ? options.corpusItems : targetItems;

  const isNumericQuery =
    Array.isArray(queryInput) &&
    queryInput.length > 0 &&
    typeof queryInput[0] === "number";

  const vocabulary = isNumericQuery
    ? options.vocabulary || FEATURE_VOCABULARY
    : options.vocabulary || buildActiveVocabulary(corpusItems, queryInput);

  const dim = vocabulary.length;
  const queryVector = isNumericQuery
    ? queryInput
    : vectorizeItem(queryInput, vocabulary);

  const rarityInfo = computeRarityWeights(corpusItems, vocabulary);
  const activeWeights =
    mode === "weighted" ? rarityInfo.weights : getBasicWeights(dim).weights;
  const activeSqrtWeights =
    mode === "weighted" ? rarityInfo.sqrtWeights : getBasicWeights(dim).sqrtWeights;

  // Guard: Empty / Zero Query Vector
  if (isZeroVector(queryVector)) {
    return {
      isZeroQuery: true,
      mode,
      dimension: dim,
      vocabulary,
      queryVector,
      weights: activeWeights,
      rarityInfo,
      normalizedMatrix: [],
      normalizedQuery: [],
      scoredItems: []
    };
  }

  // Build m x n Matrix F dynamically aligned to active vocabulary
  const F = [];
  for (let i = 0; i < targetItems.length; i++) {
    F.push(resolveItemVector(targetItems[i], vocabulary));
  }

  // Step 1: Apply S_w = diag(sqrt(w_j))
  const S_w = buildDiagonalMatrix(activeSqrtWeights);
  const F_scaled = F.length > 0 ? matrixMultiply(F, S_w) : [];
  const q_scaled = matrixVectorMultiply(S_w, queryVector);

  // Step 2: Row-normalize F_scaled and normalize q_scaled
  const F_hat = normalizeMatrixRows(F_scaled);
  const q_hat = normalizeVector(q_scaled);

  // Step 3: SINGLE MATRIX-VECTOR PRODUCT SCORES ALL ITEMS AT ONCE
  const rawScores = F_hat.length > 0 ? matrixVectorMultiply(F_hat, q_hat) : [];
  const normQ = computeMagnitude(q_scaled);

  // Step 4: Build transparent per-item math breakdown
  const scoredItems = [];
  for (let i = 0; i < targetItems.length; i++) {
    const item = targetItems[i];
    const f = F[i];
    const f_scaled = F_scaled[i];
    const normF = computeMagnitude(f_scaled);

    let score = rawScores[i] || 0;
    if (score > 1) score = 1;
    if (score < 0) score = 0;

    const percentage = Number((score * 100).toFixed(1));
    const dotProduct = computeDotProduct(q_scaled, f_scaled);
    const denominator = normQ * normF;

    const termDetails = [];
    const matchedFeatures = [];
    const dotTerms = [];

    for (let j = 0; j < dim; j++) {
      const feat = vocabulary[j];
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
          id: feat.id,
          group: feat.group,
          label: feat.label,
          isCustom: Boolean(feat.isCustom),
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
        id: feat.id,
        group: feat.group,
        label: feat.label,
        shortLabel: feat.shortLabel,
        isCustom: Boolean(feat.isCustom),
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
      `Active Vector Space: R^${dim} (26 base + ${Math.max(0, dim - VECTOR_DIMENSION)} custom tag dimensions)`,
      `Matched Features (${matchedFeatures.length}): ${
        matchedFeatures.length > 0
          ? matchedFeatures.map((m) => m.id).join(", ")
          : "None"
      }`,
      ``,
      `Query Vector q (${dim}-dim) = [${queryVector.join(", ")}]`,
      `Found Vector f (${dim}-dim) = [${f.join(", ")}]`,
      mode === "weighted"
        ? `Rarity Weight Formula : w_j = ln((N + 1) / (n_j + 1)) + 1   (N = ${rarityInfo.N})`
        : `Weight Mode           : Basic (all w_j = 1.0)`,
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
        dimension: dim,
        queryVector,
        foundVector: f,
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
    dimension: dim,
    vocabulary,
    queryVector,
    weights: activeWeights,
    rarityInfo,
    normalizedMatrix: F_hat,
    normalizedQuery: q_hat,
    scoredItems
  };
}

export function computeCosineSimilarity(q, f, mode = "basic") {
  const dummyItem = { id: "single", title: "Comparison", vector: f, claimedStatus: false };
  const out = scoreAllItems([dummyItem], q, { mode, corpusItems: [dummyItem] });
  if (out.isZeroQuery || out.scoredItems.length === 0) {
    return { score: 0, percentage: 0, dotProduct: 0, normQ: 0, normF: 0, denominator: 0 };
  }
  return out.scoredItems[0].mathResult;
}

export function formatVector(v) {
  if (!Array.isArray(v)) return "[]";
  return `[${v.join(", ")}]`;
}