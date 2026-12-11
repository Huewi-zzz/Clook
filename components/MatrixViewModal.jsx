"use client";

import React, { useState } from "react";
import { X, Grid3X3, Info } from "lucide-react";
import {
  FEATURE_META,
  WEIGHT_MATRIX_9X9,
  buildFeatureMatrix
} from "../lib/linearAlgebra";

export default function MatrixViewModal({ isOpen, onClose, items, queryVector }) {
  const [activeMatrixTab, setActiveMatrixTab] = useState("matrixF");

  if (!isOpen) return null;

  const { rows, cols, matrix, labels } = buildFeatureMatrix(items);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-[#7B1113] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37]">
              <Grid3X3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight">
                Linear Algebra Matrix Representation
              </h2>
              <p className="text-xs text-red-100">
                Active Unclaimed Dataset Matrix <strong>F</strong> ({rows} × {cols}) &amp;
                Diagonal Weight Matrix <strong>W</strong> (9 × 9)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
            aria-label="Close Matrix View"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="px-6 pt-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveMatrixTab("matrixF")}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-t-lg border-b-2 transition-colors ${
                activeMatrixTab === "matrixF"
                  ? "border-[#7B1113] text-[#7B1113] bg-white"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              Found Items Matrix [ F ] ({rows} × {cols})
            </button>
            <button
              onClick={() => setActiveMatrixTab("matrixW")}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-t-lg border-b-2 transition-colors ${
                activeMatrixTab === "matrixW"
                  ? "border-[#7B1113] text-[#7B1113] bg-white"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              Diagonal Weight Matrix [ W ] (9 × 9)
            </button>
          </div>
          <div className="text-xs text-slate-500 pb-2">
            Dimensions: <span className="font-mono font-bold text-[#7B1113]">m = {rows}</span>{" "}
            unclaimed rows, <span className="font-mono font-bold text-[#7B1113]">n = 9</span>{" "}
            features
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {activeMatrixTab === "matrixF" ? (
            <>
              <div className="bg-amber-50/70 border border-[#D4AF37]/40 rounded-xl p-3.5 text-xs text-slate-700 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#7B1113] shrink-0 mt-0.5" />
                <div>
                  Each row <strong>f<sub>i</sub></strong> in Matrix <strong>F</strong>{" "}
                  represents one unclaimed campus item encoded as a binary vector in{" "}
                  <code className="font-mono font-bold">{"{0, 1}^9"}</code>. When you report a
                  new found item, a new row is appended to <strong>F</strong>.
                </div>
              </div>

              {/* Matrix F Bracket Display */}
              <div className="overflow-x-auto pb-2">
                <div className="inline-block min-w-full">
                  <div className="flex items-stretch">
                    {/* Left Label: F = */}
                    <div className="flex items-center pr-3 font-mono font-extrabold text-xl text-[#7B1113] shrink-0">
                      F =
                    </div>

                    {/* Left Mathematical Bracket */}
                    <div className="w-3 border-l-4 border-t-4 border-b-4 border-slate-800 rounded-l-md shrink-0" />

                    {/* Matrix Grid */}
                    <div className="px-2 py-2 flex-1">
                      <table className="w-full text-xs font-mono border-collapse">
                        <thead>
                          {/* Group Header Row */}
                          <tr className="text-[10px] font-sans uppercase tracking-wider text-slate-500">
                            <th className="py-1 px-2 text-left">Item Row (fᵢ)</th>
                            <th
                              colSpan={4}
                              className="py-1 px-1 text-center bg-red-50 text-[#7B1113] rounded-t"
                            >
                              Item Type (w=3.5)
                            </th>
                            <th
                              colSpan={2}
                              className="py-1 px-1 text-center bg-amber-50 text-amber-800"
                            >
                              Color (w=1.5)
                            </th>
                            <th className="py-1 px-1 text-center bg-emerald-50 text-emerald-800">
                              Mark (2.0)
                            </th>
                            <th
                              colSpan={2}
                              className="py-1 px-1 text-center bg-blue-50 text-blue-800 rounded-t"
                            >
                              Loc (w=1.0)
                            </th>
                          </tr>
                          {/* Column Labels */}
                          <tr className="border-b-2 border-slate-200 text-slate-700">
                            <th className="py-2 px-2 text-left font-sans font-semibold">
                              Row Label
                            </th>
                            {FEATURE_META.map((feat) => (
                              <th
                                key={feat.index}
                                title={feat.label}
                                className="py-2 px-2 text-center font-bold"
                              >
                                <div>c{feat.index}</div>
                                <div className="text-[10px] font-sans font-normal text-slate-500">
                                  {feat.shortLabel}
                                </div>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {matrix.length === 0 ? (
                            <tr>
                              <td
                                colSpan={10}
                                className="py-8 text-center font-sans text-slate-500"
                              >
                                Matrix F is currently empty (all items have been claimed).
                              </td>
                            </tr>
                          ) : (
                            matrix.map((rowVec, rowIdx) => (
                              <tr key={rowIdx} className="hover:bg-slate-50">
                                <td className="py-2 px-2 font-sans text-slate-700 max-w-[210px] truncate">
                                  <span className="font-mono font-bold text-[#7B1113] mr-1.5">
                                    f{rowIdx + 1}
                                  </span>
                                  <span title={labels[rowIdx]}>{labels[rowIdx]}</span>
                                </td>
                                {rowVec.map((val, colIdx) => (
                                  <td key={colIdx} className="py-1.5 px-2 text-center">
                                    <span
                                      className={`inline-flex items-center justify-center w-6 h-6 rounded-md font-bold ${
                                        val === 1
                                          ? "bg-[#7B1113] text-[#D4AF37] shadow-sm"
                                          : "bg-slate-100 text-slate-400"
                                      }`}
                                    >
                                      {val}
                                    </span>
                                  </td>
                                ))}
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Right Mathematical Bracket */}
                    <div className="w-3 border-r-4 border-t-4 border-b-4 border-slate-800 rounded-r-md shrink-0" />
                  </div>

                  {/* Dimension subscript */}
                  <div className="text-right font-mono text-xs font-bold text-slate-600 mt-1 pr-1">
                    size(F) = {rows} × {cols}
                  </div>
                </div>
              </div>

              {/* Active Query Vector Preview */}
              {queryVector && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700">
                    Current Lost Query Vector (qᵀ):
                  </span>
                  <code className="font-mono text-xs sm:text-sm font-bold text-[#7B1113] bg-white px-3 py-1 rounded border border-slate-200">
                    q = [{queryVector.join(", ")}]
                  </code>
                </div>
              )}
            </>
          ) : (
            /* Diagonal Weight Matrix W View */
            <>
              <div className="bg-amber-50/70 border border-[#D4AF37]/40 rounded-xl p-3.5 text-xs text-slate-700 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#7B1113] shrink-0 mt-0.5" />
                <div>
                  The 9×9 Diagonal Matrix <strong>W</strong> scales each feature dimension by
                  its priority weight. All off-diagonal entries are <strong>0</strong>, so{" "}
                  <code className="font-mono font-bold">q_w = W · q</code> multiplies each
                  feature by its corresponding diagonal weight.
                </div>
              </div>

              <div className="overflow-x-auto pb-2">
                <div className="inline-flex items-stretch min-w-[620px]">
                  <div className="flex items-center pr-3 font-mono font-extrabold text-xl text-[#7B1113]">
                    W =
                  </div>
                  <div className="w-3 border-l-4 border-t-4 border-b-4 border-slate-800 rounded-l-md" />
                  <div className="px-3 py-2">
                    <table className="font-mono text-xs border-collapse">
                      <thead>
                        <tr className="text-slate-500">
                          <th className="p-1.5"></th>
                          {FEATURE_META.map((f) => (
                            <th key={f.index} className="p-1.5 text-center font-semibold">
                              {f.shortLabel}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {WEIGHT_MATRIX_9X9.map((row, rIdx) => (
                          <tr key={rIdx}>
                            <td className="p-1.5 pr-3 font-semibold text-slate-500">
                              {FEATURE_META[rIdx].shortLabel}
                            </td>
                            {row.map((val, cIdx) => (
                              <td key={cIdx} className="p-1 text-center">
                                <span
                                  className={`inline-flex items-center justify-center w-10 h-7 rounded font-bold ${
                                    rIdx === cIdx
                                      ? "bg-[#D4AF37]/25 text-[#7B1113] border border-[#D4AF37]"
                                      : "text-slate-300"
                                  }`}
                                >
                                  {rIdx === cIdx ? val.toFixed(1) : "0"}
                                </span>
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="w-3 border-r-4 border-t-4 border-b-4 border-slate-800 rounded-r-md" />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-[#7B1113] hover:bg-[#5f0c0e] text-white text-sm font-semibold transition-colors"
          >
            Close Matrix View
          </button>
        </div>
      </div>
    </div>
  );
}