"use client";

import React, { useState } from "react";
import { X, Grid3X3, Info } from "lucide-react";
import {
  buildActiveVocabulary,
  buildFeatureMatrix,
  computeRarityWeights,
  normalizeMatrixRows,
  vectorizeItem
} from "../lib/linearAlgebra";

export default function MatrixViewModal({
  isOpen,
  onClose,
  items,
  queryTags = [],
  scoringMode
}) {
  const [activeTab, setActiveTab] = useState("matrixF");

  if (!isOpen) return null;

  const activeVocabulary = buildActiveVocabulary(items, queryTags);
  const { rows, cols, matrix, labels } = buildFeatureMatrix(
    items,
    true,
    activeVocabulary
  );
  const normalizedF = normalizeMatrixRows(matrix);
  const rarity = computeRarityWeights(items, activeVocabulary);
  const queryVector = vectorizeItem(queryTags, activeVocabulary);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1F191A]/75 backdrop-blur-sm p-0 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FAF8F5] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-stone-200 w-full max-w-6xl max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-[#7B1113] text-white px-4 sm:px-6 py-4 flex items-center justify-between border-b-4 border-[#D4AF37] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37] shrink-0">
              <Grid3X3 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight truncate">
                Matrix Inspector ({rows} × {cols})
              </h2>
              <p className="text-xs text-red-100 truncate">
                <strong className="text-[#D4AF37]">
                  {scoringMode === "weighted"
                    ? "Weighted (IDF Rarity)"
                    : "Basic (Unweighted)"}
                </strong>{" "}
                • Scoring: <strong>s = F̂ · q̂</strong>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-white/15 transition-colors shrink-0"
            aria-label="Close Matrix Inspector"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="px-4 sm:px-6 pt-3 bg-white border-b border-stone-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <button
              onClick={() => setActiveTab("matrixF")}
              className={`px-3.5 py-2 text-xs sm:text-sm font-bold rounded-t-xl border-b-2 whitespace-nowrap transition-colors ${
                activeTab === "matrixF"
                  ? "border-[#7B1113] text-[#7B1113] bg-[#FAF8F5]"
                  : "border-transparent text-stone-500 hover:text-stone-900"
              }`}
            >
              Binary [ F ] ({rows}×{cols})
            </button>
            <button
              onClick={() => setActiveTab("normalizedF")}
              className={`px-3.5 py-2 text-xs sm:text-sm font-bold rounded-t-xl border-b-2 whitespace-nowrap transition-colors ${
                activeTab === "normalizedF"
                  ? "border-[#7B1113] text-[#7B1113] bg-[#FAF8F5]"
                  : "border-transparent text-stone-500 hover:text-stone-900"
              }`}
            >
              Normalized [ F̂ ]
            </button>
            <button
              onClick={() => setActiveTab("weights")}
              className={`px-3.5 py-2 text-xs sm:text-sm font-bold rounded-t-xl border-b-2 whitespace-nowrap transition-colors ${
                activeTab === "weights"
                  ? "border-[#7B1113] text-[#7B1113] bg-[#FAF8F5]"
                  : "border-transparent text-stone-500 hover:text-stone-900"
              }`}
            >
              IDF Weights [ W ]
            </button>
          </div>
          <div className="text-[11px] text-stone-500 pb-2 hidden sm:block">
            Swipe/scroll horizontally to view all {cols} columns
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {activeTab === "weights" ? (
            <>
              <div className="bg-amber-50/90 border border-[#D4AF37]/50 rounded-2xl p-3.5 text-xs text-stone-700 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#7B1113] shrink-0 mt-0.5" />
                <div>
                  Rarity weights adapt dynamically across all{" "}
                  <strong>{cols} active dimensions</strong> (including custom user tags) using{" "}
                  <code className="font-mono font-bold text-[#7B1113]">
                    wⱼ = ln((N + 1) / (nⱼ + 1)) + 1
                  </code>{" "}
                  with <strong>N = {rarity.N}</strong> unclaimed items.
                </div>
              </div>

              <div className="overflow-x-auto bg-white border border-stone-200 rounded-2xl shadow-sm">
                <table className="w-full text-xs text-left border-collapse min-w-[520px]">
                  <thead className="bg-stone-100 text-stone-700 font-semibold">
                    <tr>
                      <th className="py-2.5 px-3 border-b">Idx</th>
                      <th className="py-2.5 px-3 border-b">Group</th>
                      <th className="py-2.5 px-3 border-b">Feature Label</th>
                      <th className="py-2.5 px-3 border-b text-center">nⱼ / N</th>
                      <th className="py-2.5 px-3 border-b text-right">wⱼ</th>
                      <th className="py-2.5 px-3 border-b text-right">√wⱼ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 font-mono">
                    {activeVocabulary.map((feat) => (
                      <tr key={`${feat.index}-${feat.id}`} className="hover:bg-stone-50">
                        <td className="py-2 px-3 text-stone-400">[{feat.index}]</td>
                        <td className="py-2 px-3 font-sans font-semibold text-stone-500">
                          {feat.group}
                        </td>
                        <td className="py-2 px-3 font-sans font-bold text-stone-800 flex items-center gap-1.5">
                          <span>{feat.id}</span>
                          {feat.isCustom && (
                            <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                              Custom
                            </span>
                          )}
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
              <div className="bg-amber-50/90 border border-[#D4AF37]/50 rounded-2xl p-3.5 text-xs text-stone-700 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#7B1113] shrink-0 mt-0.5" />
                <div>
                  {activeTab === "matrixF"
                    ? `Binary Matrix F stacks all ${rows} unclaimed items across ${cols} dimensions (26 base + ${Math.max(0, cols - 26)} custom tags).`
                    : `Row-Normalized Matrix F̂ scales each row to unit length (‖f̂ᵢ‖ = 1). One matrix-vector product (F̂ · q̂) scores all ${rows} items at once.`}
                </div>
              </div>

              <div className="overflow-x-auto bg-white border border-stone-200 rounded-2xl p-3 sm:p-4 shadow-sm">
                <div className="inline-flex items-stretch min-w-full">
                  <div className="flex items-center pr-2.5 font-mono font-extrabold text-base sm:text-lg text-[#7B1113] shrink-0">
                    {activeTab === "matrixF" ? "F =" : "F̂ ="}
                  </div>
                  <div className="w-2 border-l-4 border-t-4 border-b-4 border-stone-800 rounded-l-md shrink-0" />
                  <div className="px-2 py-1 flex-1">
                    <table className="w-full text-[11px] font-mono border-collapse">
                      <thead>
                        <tr className="border-b-2 border-stone-200 text-stone-700">
                          <th className="py-2 px-2 text-left font-sans font-semibold sticky left-0 bg-white">
                            Item Row
                          </th>
                          {activeVocabulary.map((feat) => (
                            <th
                              key={feat.index}
                              title={`${feat.group}: ${feat.label}`}
                              className={`py-1.5 px-1.5 text-center font-bold ${
                                feat.isCustom ? "bg-amber-50/70" : ""
                              }`}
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
                                <td className="py-1.5 px-2 font-sans text-stone-700 max-w-[140px] sm:max-w-[190px] truncate sticky left-0 bg-white">
                                  <span className="font-mono font-bold text-[#7B1113] mr-1">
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
                  <div className="w-2 border-r-4 border-t-4 border-b-4 border-stone-800 rounded-r-md shrink-0" />
                </div>
              </div>

              <div className="bg-white border border-stone-200 rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                <span className="font-bold text-stone-700 shrink-0">
                  Query Vector q ({cols}-dim):
                </span>
                <code className="font-mono font-bold text-[#7B1113] bg-stone-50 px-3 py-1.5 rounded-lg border border-stone-200 overflow-x-auto break-all">
                  [{queryVector.join(", ")}]
                </code>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3.5 bg-white border-t border-stone-200 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#7B1113] hover:bg-[#5e0c0e] text-white text-sm font-bold"
          >
            Close Matrix Inspector
          </button>
        </div>
      </div>
    </div>
  );
}