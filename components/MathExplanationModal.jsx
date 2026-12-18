"use client";

import React, { useState } from "react";
import { X, Calculator, CheckCircle2, Copy, Check, Sigma } from "lucide-react";
import { formatVector } from "../lib/linearAlgebra";

export default function MathExplanationModal({
  isOpen,
  onClose,
  item,
  queryVector,
  mathResult
}) {
  const [copied, setCopied] = useState(false);
  const [showAllRows, setShowAllRows] = useState(false);

  if (!isOpen || !item || !mathResult) return null;

  const isWeighted = mathResult.mode === "weighted";
  const activeDim = mathResult.dimension || mathResult.termDetails.length;
  const displayQueryVec = mathResult.queryVector || queryVector || [];
  const displayFoundVec = mathResult.foundVector || item.vector || [];

  const visibleRows = showAllRows
    ? mathResult.termDetails
    : mathResult.termDetails.filter((r) => r.qVal > 0 || r.fVal > 0);

  const handleCopyProof = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(mathResult.stepsString);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1F191A]/75 backdrop-blur-sm p-0 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-stone-200 w-full max-w-4xl max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-[#7B1113] text-white px-4 sm:px-6 py-4 flex items-center justify-between border-b-4 border-[#D4AF37] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37] shrink-0">
              <Calculator className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight truncate">
                Step-by-Step Linear Algebra Proof
              </h2>
              <p className="text-xs text-red-100 truncate">
                <strong className="text-[#D4AF37]">
                  {isWeighted ? "Weighted (IDF Rarity)" : "Basic (Unweighted)"}
                </strong>{" "}
                • {item.title}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-white/15 transition-colors shrink-0"
            aria-label="Close Math Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-stone-800">
          {/* Core Formula Banner */}
          <div className="bg-amber-50/80 border border-[#D4AF37]/50 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-[#7B1113] flex items-center gap-1.5">
                <Sigma className="w-4 h-4 shrink-0" />
                {isWeighted
                  ? "IDF Rarity Weighted Cosine Similarity"
                  : "Basic (Unweighted) Cosine Similarity"}
              </span>
              <div className="mt-1.5 font-mono text-xs sm:text-base font-bold text-stone-900 break-words">
                {isWeighted
                  ? "cos(θ) = Σ(wⱼ · qⱼ · fⱼ) / (√Σ(wⱼ · qⱼ²) × √Σ(wⱼ · fⱼ²))"
                  : "cos(θ) = (q · f) / (‖q‖ × ‖f‖) = (F̂ · q̂)ᵢ"}
              </div>
              <p className="text-xs text-stone-600 mt-1">
                Active vector space: <strong>ℝ^{activeDim}</strong> (26 base +{" "}
                {Math.max(0, activeDim - 26)} custom tag dimensions).
                {isWeighted && ` Rarity weight wⱼ = ln((N + 1) / (nⱼ + 1)) + 1 with N = ${mathResult.N}.`}
              </p>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <div className="text-xs uppercase font-semibold text-stone-500">
                Computed Match
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-[#7B1113]">
                {mathResult.percentage.toFixed(1)}%
              </div>
              <div className="text-xs font-mono text-stone-500">
                cos(θ) = {mathResult.score.toFixed(4)}
              </div>
            </div>
          </div>

          {/* Raw Vectors */}
          <div className="bg-[#FAF8F5] border border-stone-200 rounded-2xl p-3.5 sm:p-4 space-y-2 font-mono text-[11px] sm:text-xs overflow-x-auto">
            <div className="break-all">
              <span className="font-sans font-bold text-stone-700 mr-2">
                Query Vector q ({activeDim}-dim):
              </span>
              <code className="text-[#7B1113] font-bold">
                {formatVector(displayQueryVec)}
              </code>
            </div>
            <div className="break-all">
              <span className="font-sans font-bold text-stone-700 mr-2">
                Found Vector f ({activeDim}-dim):
              </span>
              <code className="text-stone-900 font-bold">
                {formatVector(displayFoundVec)}
              </code>
            </div>
          </div>

          {/* Step 1: Feature-by-Feature Table */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h3 className="text-xs sm:text-sm font-bold text-[#7B1113] uppercase tracking-wider">
                Step 1: Feature Comparison ({visibleRows.length} of {activeDim} shown)
              </h3>
              <button
                onClick={() => setShowAllRows((prev) => !prev)}
                className="text-xs font-bold px-3 py-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-stone-700"
              >
                {showAllRows ? "Active Only" : `Show All ${activeDim}`}
              </button>
            </div>

            <div className="overflow-x-auto border border-stone-200 rounded-2xl">
              <table className="w-full text-xs text-left border-collapse min-w-[500px]">
                <thead className="bg-stone-100 text-stone-700 font-semibold">
                  <tr>
                    <th className="py-2 px-2.5 border-b">Idx</th>
                    <th className="py-2 px-2.5 border-b">Feature</th>
                    <th className="py-2 px-2 border-b text-center">nⱼ/N</th>
                    <th className="py-2 px-2 border-b text-center">wⱼ</th>
                    <th className="py-2 px-2 border-b text-center">qⱼ</th>
                    <th className="py-2 px-2 border-b text-center">fⱼ</th>
                    <th className="py-2 px-2.5 border-b text-right bg-amber-50/70">
                      wⱼ·qⱼ·fⱼ
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 font-mono">
                  {visibleRows.map((row) => (
                    <tr
                      key={row.index}
                      className={
                        row.isMatched
                          ? "bg-emerald-50/70"
                          : "bg-white hover:bg-stone-50/70"
                      }
                    >
                      <td className="py-2 px-2.5 text-stone-500">[{row.index}]</td>
                      <td className="py-2 px-2.5 font-sans text-stone-800 flex items-center gap-1.5">
                        {row.isMatched && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        )}
                        <span className="font-semibold">{row.id}</span>
                        <span className="text-[10px] text-stone-400">({row.group})</span>
                        {row.isCustom && (
                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                            Custom
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-2 text-center text-stone-500">
                        {row.countInCorpus}/{mathResult.N}
                      </td>
                      <td className="py-2 px-2 text-center text-amber-800 font-semibold">
                        {row.weight.toFixed(3)}
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-[#7B1113]">
                        {row.qVal}
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-stone-900">
                        {row.fVal}
                      </td>
                      <td className="py-2 px-2.5 text-right font-bold text-stone-900 bg-amber-50/40">
                        {row.weightedProduct.toFixed(3)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Steps 2, 3, 4 Arithmetic Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className="bg-[#FAF8F5] border border-stone-200 rounded-2xl p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#7B1113]">
                Step 2: Dot Product
              </div>
              <div className="text-xs font-mono text-stone-600 mt-2">
                {isWeighted ? "Σ (wⱼ · qⱼ · fⱼ)" : "q · f = Σ (qⱼ · fⱼ)"}
              </div>
              <div className="text-xs font-mono text-stone-500 mt-1.5 break-words">
                ={" "}
                {mathResult.termDetails
                  .filter((t) => t.weightedProduct > 0)
                  .map((t) => t.weightedProduct.toFixed(3))
                  .join(" + ") || "0"}
              </div>
              <div className="mt-3 pt-2 border-t border-stone-200 font-mono text-lg font-extrabold text-stone-900">
                = {mathResult.dotProduct.toFixed(4)}
              </div>
            </div>

            <div className="bg-[#FAF8F5] border border-stone-200 rounded-2xl p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#7B1113]">
                Step 3: Euclidean Norms
              </div>
              <div className="mt-2 space-y-2 text-xs font-mono">
                <div className="break-words">
                  <span className="font-bold text-stone-800">
                    {isWeighted ? "‖q_w‖" : "‖q‖"}
                  </span>{" "}
                  = √(
                  {mathResult.termDetails
                    .filter((t) => t.weightedQ2 > 0)
                    .map((t) => t.weightedQ2.toFixed(2))
                    .join(" + ") || "0"}
                  )
                  <div className="text-sm font-bold text-[#7B1113]">
                    = {mathResult.normQ.toFixed(4)}
                  </div>
                </div>
                <div className="pt-1 border-t border-stone-200 break-words">
                  <span className="font-bold text-stone-800">
                    {isWeighted ? "‖f_w‖" : "‖f‖"}
                  </span>{" "}
                  = √(
                  {mathResult.termDetails
                    .filter((t) => t.weightedF2 > 0)
                    .map((t) => t.weightedF2.toFixed(2))
                    .join(" + ") || "0"}
                  )
                  <div className="text-sm font-bold text-stone-900">
                    = {mathResult.normF.toFixed(4)}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#7B1113]/5 border border-[#7B1113]/25 rounded-2xl p-4 flex flex-col justify-between">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#7B1113]">
                  Step 4: Cosine Similarity
                </div>
                <div className="mt-2 text-xs font-mono text-stone-700">
                  {mathResult.denominator === 0 ? (
                    <span className="text-red-700 font-semibold">
                      Denominator is 0 → Safe return 0
                    </span>
                  ) : (
                    <>
                      <div>
                        = {mathResult.dotProduct.toFixed(4)} / ({mathResult.normQ.toFixed(4)} ×{" "}
                        {mathResult.normF.toFixed(4)})
                      </div>
                      <div className="mt-1">
                        = {mathResult.dotProduct.toFixed(4)} /{" "}
                        {mathResult.denominator.toFixed(4)}
                      </div>
                    </>
                  )}
                </div>
              </div>
              <div className="mt-3 pt-2 border-t border-[#7B1113]/20">
                <div className="font-mono text-sm font-bold text-stone-700">
                  cos(θ) = {mathResult.score.toFixed(4)}
                </div>
                <div className="text-xl font-extrabold text-[#7B1113]">
                  {mathResult.percentage.toFixed(1)}% Match
                </div>
              </div>
            </div>
          </div>

          {/* Copyable Proof */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Plain-Text Exam Proof
              </span>
              <button
                onClick={handleCopyProof}
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy Steps
                  </>
                )}
              </button>
            </div>
            <pre className="bg-[#1F191A] text-emerald-300 text-[11px] sm:text-xs p-3.5 sm:p-4 rounded-2xl overflow-x-auto leading-relaxed font-mono">
              {mathResult.stepsString}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3.5 bg-stone-50 border-t border-stone-200 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#7B1113] hover:bg-[#5f0c0e] text-white text-sm font-bold"
          >
            Close Breakdown
          </button>
        </div>
      </div>
    </div>
  );
}