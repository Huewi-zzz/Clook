"use client";

import React, { useState } from "react";
import { X, Calculator, CheckCircle2, Copy, Check, Sigma } from "lucide-react";
import { W_DIAGONAL, formatVector } from "../lib/linearAlgebra";

export default function MathExplanationModal({
  isOpen,
  onClose,
  item,
  queryVector,
  mathResult
}) {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !item || !mathResult) return null;

  const handleCopyProof = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(mathResult.stepsString);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="bg-[#7B1113] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37]">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight">
                Step-by-Step Linear Algebra Breakdown
              </h2>
              <p className="text-xs text-red-100">
                Comparing Query Vector <strong>q</strong> vs. Found Item:{" "}
                <span className="text-[#D4AF37] font-semibold">{item.title}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
            aria-label="Close Math Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 text-slate-800">
          {/* Core Formula Banner */}
          <div className="bg-amber-50/80 border border-[#D4AF37]/50 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#7B1113] flex items-center gap-1.5">
                <Sigma className="w-4 h-4" /> Weighted Cosine Similarity Formula
              </span>
              <div className="mt-1.5 font-mono text-base sm:text-lg font-bold text-slate-900">
                cos(θ) = (q<sub>w</sub> · f<sub>w</sub>) / (‖q<sub>w</sub>‖ × ‖f<sub>w</sub>‖)
              </div>
              <p className="text-xs text-slate-600 mt-1">
                where <strong>q<sub>w</sub> = W · q</strong> and{" "}
                <strong>f<sub>w</sub> = W · f<sub>i</sub></strong> using the 9×9 Diagonal Weight Matrix <strong>W</strong>.
              </p>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <div className="text-xs uppercase font-semibold text-slate-500">
                Computed Match
              </div>
              <div className="text-3xl font-extrabold text-[#7B1113]">
                {mathResult.percentage.toFixed(1)}%
              </div>
              <div className="text-xs font-mono text-slate-500">
                cos(θ) = {mathResult.score.toFixed(4)}
              </div>
            </div>
          </div>

          {/* Input Vectors & Weight Matrix Diagonal */}
          <div className="grid grid-cols-1 gap-3">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5 font-mono text-xs sm:text-sm">
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                <span className="w-40 font-sans font-bold text-slate-700 shrink-0">
                  Query Vector (q):
                </span>
                <code className="bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-[#7B1113] font-bold">
                  {formatVector(queryVector)}
                </code>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                <span className="w-40 font-sans font-bold text-slate-700 shrink-0">
                  Found Vector (f):
                </span>
                <code className="bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-slate-900 font-bold">
                  {formatVector(item.vector)}
                </code>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                <span className="w-40 font-sans font-bold text-slate-700 shrink-0">
                  Diagonal Weights (W):
                </span>
                <code className="bg-white px-3 py-1.5 rounded-lg border border-amber-200 text-amber-800 font-bold">
                  {formatVector(W_DIAGONAL)}
                </code>
              </div>
            </div>
          </div>

          {/* Step 1: Element-by-Element Weighted Table */}
          <div>
            <h3 className="text-sm font-bold text-[#7B1113] uppercase tracking-wider mb-2">
              Step 1: Weighted Vectors (q<sub>w</sub> = W·q, f<sub>w</sub> = W·f) &amp; Component Products
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs sm:text-sm text-left border-collapse">
                <thead className="bg-slate-100 text-slate-700 font-semibold">
                  <tr>
                    <th className="py-2.5 px-3 border-b">Idx</th>
                    <th className="py-2.5 px-3 border-b">Feature Dimension</th>
                    <th className="py-2.5 px-2.5 border-b text-center">w<sub>j</sub></th>
                    <th className="py-2.5 px-2.5 border-b text-center">q<sub>j</sub></th>
                    <th className="py-2.5 px-2.5 border-b text-center">f<sub>j</sub></th>
                    <th className="py-2.5 px-2.5 border-b text-center bg-red-50/70">
                      q<sub>w,j</sub>
                    </th>
                    <th className="py-2.5 px-2.5 border-b text-center bg-slate-50">
                      f<sub>w,j</sub>
                    </th>
                    <th className="py-2.5 px-3 border-b text-right bg-amber-50/70">
                      q<sub>w,j</sub> × f<sub>w,j</sub>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {mathResult.termDetails.map((row) => (
                    <tr
                      key={row.index}
                      className={
                        row.isMatched
                          ? "bg-emerald-50/60"
                          : "bg-white hover:bg-slate-50/70"
                      }
                    >
                      <td className="py-2 px-3 text-slate-500">[{row.index}]</td>
                      <td className="py-2 px-3 font-sans text-slate-800 flex items-center gap-1.5">
                        {row.isMatched && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        )}
                        <span>{row.label}</span>
                      </td>
                      <td className="py-2 px-2.5 text-center text-amber-800 font-semibold">
                        {row.weight.toFixed(1)}
                      </td>
                      <td className="py-2 px-2.5 text-center">{row.qVal}</td>
                      <td className="py-2 px-2.5 text-center">{row.fVal}</td>
                      <td className="py-2 px-2.5 text-center font-semibold text-[#7B1113] bg-red-50/40">
                        {row.qwVal}
                      </td>
                      <td className="py-2 px-2.5 text-center font-semibold text-slate-800 bg-slate-50/60">
                        {row.fwVal}
                      </td>
                      <td className="py-2 px-3 text-right font-bold text-slate-900 bg-amber-50/40">
                        {row.product.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
              <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <span className="font-bold text-[#7B1113]">q_w</span> ={" "}
                {formatVector(mathResult.qw)}
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <span className="font-bold text-slate-800">f_w</span> ={" "}
                {formatVector(mathResult.fw)}
              </div>
            </div>
          </div>

          {/* Steps 2, 3, 4 Arithmetic Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Step 2: Dot Product */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#7B1113]">
                Step 2: Dot Product
              </div>
              <div className="text-xs font-mono text-slate-600 mt-2 break-words">
                q<sub>w</sub> · f<sub>w</sub> = Σ (q<sub>w,j</sub> × f<sub>w,j</sub>)
              </div>
              <div className="text-xs font-mono text-slate-500 mt-1.5 break-words">
                ={" "}
                {mathResult.termDetails
                  .filter((t) => t.product > 0)
                  .map((t) => t.product.toFixed(2))
                  .join(" + ") || "0"}
              </div>
              <div className="mt-3 pt-2 border-t border-slate-200 font-mono text-lg font-extrabold text-slate-900">
                = {mathResult.dotProduct.toFixed(4)}
              </div>
            </div>

            {/* Step 3: Vector Magnitudes */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#7B1113]">
                Step 3: Euclidean Norms
              </div>
              <div className="mt-2 space-y-2 text-xs font-mono">
                <div>
                  <span className="font-bold text-slate-800">‖q_w‖</span> = √(
                  {mathResult.termDetails
                    .filter((t) => t.qwSquared > 0)
                    .map((t) => t.qwSquared.toFixed(2))
                    .join(" + ") || "0"}
                  )
                  <div className="text-sm font-bold text-[#7B1113]">
                    = {mathResult.normQ.toFixed(4)}
                  </div>
                </div>
                <div className="pt-1 border-t border-slate-200">
                  <span className="font-bold text-slate-800">‖f_w‖</span> = √(
                  {mathResult.termDetails
                    .filter((t) => t.fwSquared > 0)
                    .map((t) => t.fwSquared.toFixed(2))
                    .join(" + ") || "0"}
                  )
                  <div className="text-sm font-bold text-slate-900">
                    = {mathResult.normF.toFixed(4)}
                  </div>
                </div>
              </div>
            </div>

            {/* Step 4: Final Cosine Similarity */}
            <div className="bg-[#7B1113]/5 border border-[#7B1113]/25 rounded-xl p-4 flex flex-col justify-between">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#7B1113]">
                  Step 4: Cosine Similarity
                </div>
                <div className="mt-2 text-xs font-mono text-slate-700">
                  {mathResult.denominator === 0 ? (
                    <span className="text-red-700 font-semibold">
                      Denominator is 0 → Safe return 0 (avoids NaN)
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
                <div className="font-mono text-sm font-bold text-slate-700">
                  cos(θ) = {mathResult.score.toFixed(4)}
                </div>
                <div className="text-xl font-extrabold text-[#7B1113]">
                  {mathResult.percentage.toFixed(1)}% Match
                </div>
                {mathResult.dotProduct === 0 && (
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Orthogonal vectors (90° angle) — No shared features.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Plain-Text Exam Proof Box */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Complete Text Proof (Ready for Exam / Defense)
              </span>
              <button
                onClick={handleCopyProof}
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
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
            <pre className="bg-slate-900 text-emerald-300 text-xs p-4 rounded-xl overflow-x-auto leading-relaxed font-mono">
              {mathResult.stepsString}
            </pre>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-[#7B1113] hover:bg-[#5f0c0e] text-white text-sm font-semibold transition-colors"
          >
            Close Breakdown
          </button>
        </div>
      </div>
    </div>
  );
}