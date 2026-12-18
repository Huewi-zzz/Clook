/**
 * Independent Math Verification Script for Clook
 * Run in VS Code Command Prompt: node scripts/verifyMath.mjs
 */

import {
  vectorizeItem,
  scoreAllItems,
  transposeMatrix,
  matrixMultiply,
  computeRarityWeights
} from "../lib/linearAlgebra.js";

const queryAttrs = ["Tumbler", "Black", "Stickers", "Main Library", "Aquaflask"];
const q = vectorizeItem(queryAttrs);

const testItems = [
  {
    id: "t1",
    title: "Identical Item",
    claimedStatus: false,
    vector: vectorizeItem(["Tumbler", "Black", "Stickers", "Main Library", "Aquaflask"]),
    expected: 100.0
  },
  {
    id: "t2",
    title: "Tumbler, Black, College Canteen, Hydro Flask",
    claimedStatus: false,
    vector: vectorizeItem(["Tumbler", "Black", "College Canteen", "Hydro Flask"]),
    expected: 44.7
  },
  {
    id: "t3",
    title: "Umbrella, Black, Main Library",
    claimedStatus: false,
    vector: vectorizeItem(["Umbrella", "Black", "Main Library"]),
    expected: 51.6
  },
  {
    id: "t4",
    title: "Calculator, Black, Engineering Bldg, Casio",
    claimedStatus: false,
    vector: vectorizeItem(["Calculator", "Black", "Engineering Bldg", "Casio"]),
    expected: 22.4
  }
];

console.log("=== CLOOK BASIC MODE VERIFICATION ===");
const basicOut = scoreAllItems(testItems, q, { mode: "basic", corpusItems: testItems });
let allPassed = true;

for (let i = 0; i < basicOut.scoredItems.length; i++) {
  const { item, mathResult } = basicOut.scoredItems[i];
  const pass = mathResult.percentage === item.expected;
  if (!pass) allPassed = false;
  console.log(
    `[${pass ? "PASS" : "FAIL"}] ${item.title}: got ${mathResult.percentage.toFixed(1)}% (expected ${item.expected.toFixed(1)}%)`
  );
}

const emptyOut = scoreAllItems(testItems, vectorizeItem([]), { mode: "basic" });
const emptyPass = emptyOut.isZeroQuery === true;
if (!emptyPass) allPassed = false;
console.log(
  `[${emptyPass ? "PASS" : "FAIL"}] Empty query blocked safely (isZeroQuery=${emptyOut.isZeroQuery}, never NaN)`
);

const A = [
  [1, 2],
  [3, 4]
];
const prod = matrixMultiply(A, transposeMatrix(A));
const primPass =
  prod[0][0] === 5 && prod[0][1] === 11 && prod[1][0] === 11 && prod[1][1] === 25;
if (!primPass) allPassed = false;
console.log(`[${primPass ? "PASS" : "FAIL"}] Manual transposeMatrix & matrixMultiply check`);

const weightedOut = scoreAllItems(testItems, q, {
  mode: "weighted",
  corpusItems: testItems
});
const weightedIdenticalPass = weightedOut.scoredItems[0].mathResult.percentage === 100.0;
const rarity = computeRarityWeights(testItems);
if (!weightedIdenticalPass) allPassed = false;
console.log(
  `[${weightedIdenticalPass ? "PASS" : "FAIL"}] IDF Weighted identical item = ${weightedOut.scoredItems[0].mathResult.percentage.toFixed(1)}% (N=${rarity.N})`
);

console.log(
  allPassed
    ? "\nALL MATH CHECKS PASSED!"
    : "\nSOME CHECKS FAILED — please inspect output above."
);