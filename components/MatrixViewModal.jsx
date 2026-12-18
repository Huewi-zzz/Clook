"use client";

import React, { useState } from "react";
import { X, Grid3X3, Info } from "lucide-react";
import {
  FEATURE_VOCABULARY,
  buildFeatureMatrix,
  computeRarityWeights,
  normalizeMatrixRows
} from "../lib/linearAlgebra";

export default function MatrixViewModal({
  isOpen,
  onClose,
  items,
  queryVector,
  scoringMode
}) {
  const [activeTab, setActiveTab] = useState("matrixF");

  if (!isOpen) return null;

  const { rows, cols, matrix, labels } = buildFeatureMatrix(items, true);
  const normalizedF = normalizeMatrixRows(matrix);
  const rarity = computeRarityWeights(items);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F191A]/75 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FAF8F5] rounded-3xl shadow-2xl border border-stone-200 w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-[#7B1113] text-white px-6 py-4 flex items-center justify-between border-b-4 border-[#D4AF37]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37]">
              <Grid3X3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight">
                Clook Math Lab — Matrix Inspector ({rows} × {cols})
              </h2>
              <p className="text-xs text-red-100">
                Active Mode:{" "}
                <strong className="text-[#D4AF37]">
                  {scoringMode === "weighted"
                    ? "Weighted (IDF Rarity)"
                    : "Basic (Unweighted)"}
                </strong>{" "}
                • Scoring Operation: <strong>s = F̂ · q̂</strong>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/15 transition-colors"
            aria-label="Close Matrix Inspector"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="px-6 pt-4 bg-white border-b border-stone-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveTab("matrixF")}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-t-xl border-b-2 transition-colors ${
                activeTab === "matrixF"
                  ? "border-[#7B1113] text-[#7B1113] bg-[#FAF8F5]"
                  : "border-transparent text-stone-500 hover:text-stone-900"
              }`}
            >
              Binary Matrix [ F ] ({rows} × {cols})
            </button>
            <button
              onClick={() => setActiveTab("normalizedF")}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-t-xl border-b-2 transition-colors ${
                activeTab === "normalizedF"
                  ? "border-[#7B1113] text-[#7B1113] bg-[#FAF8F5]"
                  : "border-transparent text-stone-500 hover:text-stone-900"
              }`}
            >
              Row-Normalized [ F̂ ]
            </button>
            <button
              onClick={() => setActiveTab("weights")}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-t-xl border-b-2 transition-colors ${
                activeTab === "weights"
                  ? "border-[#7B1113] text-[#7B1113] bg-[#FAF8F5]"
                  : "border-transparent text-stone-500 hover:text-stone-900"
              }`}
            >
              IDF Rarity Weights [ W ]
            </button>
          </div>
          <div className="text-xs text-stone-500 pb-2">
            Scroll sideways to view all {cols} feature columns
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {activeTab === "weights" ? (
            <>
              <div className="bg-amber-50/90 border border-[#D4AF37]/50 rounded-2xl p-4 text-xs text-stone-700 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#7B1113] shrink-0 mt-0.5" />
                <div>
                  Each feature&apos;s rarity weight is computed dynamically from the{" "}
                  <strong>N = {rarity.N}</strong> active unclaimed items using{" "}
                  <code className="font-mono font-bold text-[#7B1113]">
                    wⱼ = ln((N + 1) / (nⱼ + 1)) + 1
                  </code>
                  . Rare clues (smaller <strong>nⱼ</strong>) automatically carry higher weight
                  than common campus items.
                </div>
              </div>

              <div className="overflow-x-auto bg-white border border-stone-200 rounded-2xl shadow-sm">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-stone-100 text-stone-700 font-semibold">
                    <tr>
                      <th className="py-2.5 px-3 border-b">Idx</th>
                      <th className="py-2.5 px-3 border-b">Group</th>
                      <th className="py-2.5 px-3 border-b">Feature Label</th>
                      <th className="py-2.5 px-3 border-b text-center">Frequency (nⱼ / N)</th>
                      <th className="py-2.5 px-3 border-b text-right">IDF Weight (wⱼ)</th>
                      <th className="py-2.5 px-3 border-b text-right">√wⱼ (S_w diagonal)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 font-mono">
                    {FEATURE_VOCABULARY.map((feat) => (
                      <tr key={feat.id} className="hover:bg-stone-50">
                        <td className="py-2 px-3 text-stone-400">[{feat.index}]</td>
                        <td className="py-2 px-3 font-sans font-semibold text-stone-500">
                          {feat.group}
                        </td>
                        <td className="py-2 px-3 font-sans font-bold text-stone-800">
                          {feat.id}
                        </td>
                        <td className="py-2 px-3 text-center text-stone-600">
                          {rarity.counts[feat.index]} / {rarity.N}
                        </td>
                        <td className="py-2 px-3 text-right font-extrabold text-[#7B1113]">
                          {rarity.weights[feat.index].toFixed(4)}
                        </td>
                        <td className="py-2 px-3 text-right text-stone-600">
                          {rarity.sqrtWeights[feat.index].toFixed(4)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <>
              <div className="bg-amber-50/90 border border-[#D4AF37]/50 rounded-2xl p-4 text-xs text-stone-700 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#7B1113] shrink-0 mt-0.5" />
                <div>
                  {activeTab === "matrixF"
                    ? `Binary Matrix F stacks all ${rows} unclaimed found items as rows across ${cols} standardized features (1 = feature present, 0 = absent).`
                    : `Row-Normalized Matrix F̂ divides each row by its Euclidean L2 norm so every row has unit length (‖f̂ᵢ‖ = 1). One matrix-vector multiplication (F̂ · q̂) scores all ${rows} items simultaneously.`}
                </div>
              </div>

              <div className="overflow-x-auto bg-white border border-stone-200 rounded-2xl p-4 shadow-sm">
                <div className="inline-flex items-stretch min-w-full">
                  <div className="flex items-center pr-3 font-mono font-extrabold text-lg text-[#7B1113] shrink-0">
                    {activeTab === "matrixF" ? "F =" : "F̂ ="}
                  </div>
                  <div className="w-2.5 border-l-4 border-t-4 border-b-4 border-stone-800 rounded-l-md shrink-0" />
                  <div className="px-2 py-1 flex-1">
                    <table className="w-full text-[11px] font-mono border-collapse">
                      <thead>
                        <tr className="border-b-2 border-stone-200 text-stone-700">
                          <th className="py-2 px-2 text-left font-sans font-semibold sticky left-0 bg-white">
                            Item Row
                          </th>
                          {FEATURE_VOCABULARY.map((feat) => (
                            <th
                              key={feat.index}
                              title={`${feat.group}: ${feat.label}`}
                              className="py-1.5 px-1.5 text-center font-bold"
                            >
                              <div>{feat.index}</div>
                              <div className="text-[9px] font-sans font-normal text-stone-500">
                                {feat.shortLabel}
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {matrix.length === 0 ? (
                          <tr>
                            <td
                              colSpan={cols + 1}
                              className="py-8 text-center font-sans text-stone-500"
                            >
                              No unclaimed items currently in Matrix F.
                            </td>
                          </tr>
                        ) : (
                          (activeTab === "matrixF" ? matrix : normalizedF).map(
                            (rowVec, rowIdx) => (
                              <tr key={rowIdx} className="hover:bg-stone-50">
                                <td className="py-1.5 px-2 font-sans text-stone-700 max-w-[190px] truncate sticky left-0 bg-white">
                                  <span className="font-mono font-bold text-[#7B1113] mr-1.5">
                                    f{rowIdx + 1}
                                  </span>
                                  <span title={labels[rowIdx]}>{labels[rowIdx]}</span>
                                </td>
                                {rowVec.map((val, colIdx) => (
                                  <td key={colIdx} className="py-1 px-1 text-center">
                                    {activeTab === "matrixF" ? (
                                      <span
                                        className={`inline-flex items-center justify-center w-5 h-5 rounded font-bold ${
                                          val === 1
                                            ? "bg-[#7B1113] text-[#D4AF37]"
                                            : "bg-stone-100 text-stone-400"
                                        }`}
                                      >
                                        {val}
                                      </span>
                                    ) : (
                                      <span
                                        className={
                                          val > 0
                                            ? "font-bold text-[#7B1113]"
                                            : "text-stone-300"
                                        }
                                      >
                                        {val > 0 ? val.toFixed(2) : "0"}
                                      </span>
                                    )}
                                  </td>
                                ))}
                              </tr>
                            )
                          )
                        )}
                      </tbody>
                    </table>
                  </div>
                  <div className="w-2.5 border-r-4 border-t-4 border-b-4 border-stone-800 rounded-r-md shrink-0" />
                </div>
              </div>

              {queryVector && (
                <div className="bg-white border border-stone-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-stone-700">
                    Current Query Vector q ({cols}-dim):
                  </span>
                  <code className="font-mono font-bold text-[#7B1113] bg-stone-50 px-3 py-1 rounded-lg border border-stone-200 overflow-x-auto">
                    [{queryVector.join(", ")}]
                  </code>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-white border-t border-stone-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#7B1113] hover:bg-[#5e0c0e] text-white text-sm font-bold transition-colors"
          >
            Close Matrix Inspector
          </button>
        </div>
      </div>
    </div>
  );
}