"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  Search,
  Calculator,
  Grid3X3,
  PlusCircle,
  MapPin,
  Calendar,
  Tag,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Umbrella,
  GlassWater,
  Wallet,
  Sparkles,
  Eye,
  X,
  Database,
  HardDrive,
  Lock
} from "lucide-react";

import {
  FEATURE_META,
  vectorizeItem,
  isZeroVector,
  computeCosineSimilarity,
  formatVector
} from "../lib/linearAlgebra";
import {
  fetchFoundItems,
  insertFoundItem,
  markItemAsClaimed,
  isSupabaseConfigured
} from "../lib/supabase";
import MathExplanationModal from "../components/MathExplanationModal";
import MatrixViewModal from "../components/MatrixViewModal";

// Admin passcode required to mark an item as claimed (no public deletion allowed)
const ADMIN_PASSCODE = "Group4LinearAlg";

const INITIAL_QUERY_CHECKS = {
  typeTumbler: false,
  typeUmbrella: false,
  typeCalculator: false,
  typeIdWalletBag: false,
  colorBlack: false,
  colorNonBlack: false,
  markSpecial: false,
  locLibrary: false,
  locCanteen: false
};

const INITIAL_REPORT_FORM = {
  title: "",
  type: "Tumbler / Water Bottle",
  color: "Black / Dark",
  hasMarks: false,
  marks: "",
  locationCategory: "Main Library / Study Area",
  location: "",
  brandDescription: "",
  claimLocation: "Main Gate Guard House",
  dateFound: new Date().toISOString().split("T")[0],
  imageUrl: ""
};

export default function HanapCampusPage() {
  // Core Data State
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dataSource, setDataSource] = useState("local");

  // Navigation Tabs: "matcher" | "browse" | "report"
  const [activeTab, setActiveTab] = useState("matcher");
  const [showClaimedItems, setShowClaimedItems] = useState(false);

  // Smart Matcher Query State
  const [queryChecks, setQueryChecks] = useState(INITIAL_QUERY_CHECKS);
  const [activeQueryVector, setActiveQueryVector] = useState(null);
  const [zeroVectorWarning, setZeroVectorWarning] = useState("");

  // Modals State
  const [isMatrixModalOpen, setIsMatrixModalOpen] = useState(false);
  const [mathModalData, setMathModalData] = useState({
    isOpen: false,
    item: null,
    mathResult: null
  });
  const [claimModalItem, setClaimModalItem] = useState(null);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [claimError, setClaimError] = useState("");
  const [isClaiming, setIsClaiming] = useState(false);

  // Report Found Item Form State
  const [reportForm, setReportForm] = useState(INITIAL_REPORT_FORM);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportFeedback, setReportFeedback] = useState("");

  // Load items on mount (Supabase or LocalStorage fallback)
  useEffect(() => {
    let mounted = true;
    async function loadItems() {
      setIsLoading(true);
      const { items: loadedItems, source } = await fetchFoundItems();
      if (mounted) {
        setItems(loadedItems);
        setDataSource(source);
        setIsLoading(false);
      }
    }
    loadItems();
    return () => {
      mounted = false;
    };
  }, []);

  // Live query vector preview: q = [x0, x1, ..., x8]
  const liveQueryVector = useMemo(() => {
    return vectorizeItem(queryChecks);
  }, [queryChecks]);

  // Live report form vector preview
  const liveReportVector = useMemo(() => {
    return vectorizeItem(reportForm);
  }, [reportForm]);

  // Toggle query checkbox
  const handleToggleQueryCheck = (key) => {
    setZeroVectorWarning("");
    setQueryChecks((prev) => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  // Run Weighted Cosine Similarity Search
  const handleRunMatcher = (e) => {
    e.preventDefault();
    const q = vectorizeItem(queryChecks);

    // EDGE CASE 1: Zero Vector Guard
    if (isZeroVector(q)) {
      setZeroVectorWarning(
        "Please select at least one feature to run the Linear Algebra matcher."
      );
      setActiveQueryVector(null);
      return;
    }

    setZeroVectorWarning("");
    setActiveQueryVector(q);
    setActiveTab("matcher");
  };

  // Clear Query
  const handleResetQuery = () => {
    setQueryChecks(INITIAL_QUERY_CHECKS);
    setActiveQueryVector(null);
    setZeroVectorWarning("");
  };

  // Compute displayed items list (Default or Sorted Cosine Similarity Matches)
  const displayedItems = useMemo(() => {
    const filtered = items.filter((item) =>
      showClaimedItems ? true : !item.claimedStatus
    );

    // Default state (no active search or Browse Board tab)
    if (!activeQueryVector || activeTab === "browse") {
      return [...filtered]
        .sort((a, b) => new Date(b.dateFound) - new Date(a.dateFound))
        .map((item) => ({
          item,
          mathResult: null
        }));
    }

    // Active search state: Compute Cosine Similarity for every item
    const scored = filtered.map((item) => {
      const mathResult = computeCosineSimilarity(activeQueryVector, item.vector);
      return { item, mathResult };
    });

    // EDGE CASE 3: Sort by Match Percentage DESC, then by Date Found DESC on ties
    scored.sort((a, b) => {
      if (b.mathResult.score !== a.mathResult.score) {
        return b.mathResult.score - a.mathResult.score;
      }
      return new Date(b.item.dateFound) - new Date(a.item.dateFound);
    });

    return scored;
  }, [items, activeQueryVector, activeTab, showClaimedItems]);

  // Submit New Found Item
  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingReport) return; // EDGE CASE 4: Prevent duplicate submission

    if (!reportForm.title.trim() || !reportForm.location.trim()) {
      setReportFeedback("Please enter both the Item Title and Specific Location Found.");
      return;
    }

    setIsSubmittingReport(true);
    setReportFeedback("");

    const generatedVector = vectorizeItem(reportForm);
    const newItemPayload = {
      id: `item-${Date.now()}`,
      title: reportForm.title.trim(),
      type: reportForm.type,
      color: reportForm.color,
      marks: reportForm.hasMarks
        ? reportForm.marks.trim() || "Has stickers / special marks"
        : "None",
      location: reportForm.location.trim(),
      locationCategory: reportForm.locationCategory,
      brandDescription:
        reportForm.brandDescription.trim() || "Reported via HanapCampus student portal.",
      dateFound: reportForm.dateFound || new Date().toISOString().split("T")[0],
      claimLocation: reportForm.claimLocation.trim() || "Main Gate Guard House",
      imageUrl: reportForm.imageUrl.trim(),
      claimedStatus: false,
      vector: generatedVector
    };

    try {
      const savedItem = await insertFoundItem(newItemPayload);
      setItems((prev) => [savedItem, ...prev]);
      setReportForm(INITIAL_REPORT_FORM);
      setReportFeedback("SUCCESS");
      setTimeout(() => {
        setReportFeedback("");
        setActiveTab("matcher");
      }, 1400);
    } catch (err) {
      console.error("Failed to save found item:", err);
      setReportFeedback("Could not save item. Please try again.");
    } finally {
      setIsSubmittingReport(false);
    }
  };

  // EDGE CASE 5: Admin-Protected Claim Status Update (No Public Delete)
  const handleConfirmClaim = async (e) => {
    e.preventDefault();
    if (!claimModalItem || isClaiming) return;

    if (passcodeInput.trim() !== ADMIN_PASSCODE) {
      setClaimError("Incorrect Admin Passcode. Only authorized officers can mark items claimed.");
      return;
    }

    setIsClaiming(true);
    setClaimError("");

    try {
      await markItemAsClaimed(claimModalItem.id);
      setItems((prev) =>
        prev.map((it) =>
          it.id === claimModalItem.id ? { ...it, claimedStatus: true } : it
        )
      );
      setClaimModalItem(null);
      setPasscodeInput("");
    } catch (err) {
      console.error("Failed to mark claimed:", err);
      setClaimError("Failed to update status. Try again.");
    } finally {
      setIsClaiming(false);
    }
  };

  // Helper: Pick clean category icon for cards
  const renderItemIcon = (type) => {
    const t = (type || "").toLowerCase();
    if (t.includes("tumbler") || t.includes("bottle")) {
      return <GlassWater className="w-8 h-8 text-[#7B1113]" />;
    }
    if (t.includes("umbrella") || t.includes("payong")) {
      return <Umbrella className="w-8 h-8 text-[#7B1113]" />;
    }
    if (t.includes("calculator")) {
      return <Calculator className="w-8 h-8 text-[#7B1113]" />;
    }
    return <Wallet className="w-8 h-8 text-[#7B1113]" />;
  };

  // Helper: Match Badge Color Logic
  const renderMatchBadge = (mathResult) => {
    if (!mathResult) return null;

    // EDGE CASE 2: 0% Match / Zero Dot Product
    if (mathResult.dotProduct === 0 || mathResult.percentage === 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-300">
          0% Match - No shared features
        </span>
      );
    }

    if (mathResult.percentage >= 75) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
          <Sparkles className="w-3.5 h-3.5" />
          {mathResult.percentage.toFixed(1)}% Match
        </span>
      );
    }

    if (mathResult.percentage >= 45) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
          {mathResult.percentage.toFixed(1)}% Match
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-orange-50 text-orange-800 border border-orange-200">
        {mathResult.percentage.toFixed(1)}% Match
      </span>
    );
  };

  const unclaimedCount = items.filter((i) => !i.claimedStatus).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col">
      {/* ===================================================================== */}
      {/* TOP NAVBAR                                                            */}
      {/* ===================================================================== */}
      <header className="sticky top-0 z-30 bg-[#7B1113] text-white shadow-md border-b-4 border-[#D4AF37]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between py-3 gap-3">
            {/* Brand Title */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#D4AF37] text-[#7B1113] flex items-center justify-center font-black text-xl shadow-inner">
                HC
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-extrabold tracking-tight leading-none">
                    HanapCampus
                  </h1>
                  <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded bg-white/15 text-[#D4AF37] border border-[#D4AF37]/40">
                    Group 4 • Linear Algebra
                  </span>
                </div>
                <p className="text-xs text-red-100 mt-0.5">
                  Philippine State University • Vector-Based Lost &amp; Found System
                </p>
              </div>
            </div>

            {/* Navigation Tabs */}
            <nav className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setActiveTab("browse")}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                  activeTab === "browse"
                    ? "bg-[#D4AF37] text-[#7B1113] shadow-sm"
                    : "text-red-100 hover:bg-white/10"
                }`}
              >
                Browse Board
              </button>
              <button
                onClick={() => setActiveTab("matcher")}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                  activeTab === "matcher"
                    ? "bg-[#D4AF37] text-[#7B1113] shadow-sm"
                    : "text-red-100 hover:bg-white/10"
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                Smart Matcher
              </button>
              <button
                onClick={() => setActiveTab("report")}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                  activeTab === "report"
                    ? "bg-[#D4AF37] text-[#7B1113] shadow-sm"
                    : "text-red-100 hover:bg-white/10"
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Report Found Item
              </button>
              <button
                onClick={() => setIsMatrixModalOpen(true)}
                className="px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-colors flex items-center gap-1.5"
              >
                <Grid3X3 className="w-3.5 h-3.5 text-[#D4AF37]" />
                Matrix View
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* HERO BANNER                                                           */}
      {/* ===================================================================== */}
      <section className="bg-gradient-to-r from-[#5e0c0e] via-[#7B1113] to-[#8f181b] text-white py-7 px-4 sm:px-6 lg:px-8 border-b border-red-900">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#D4AF37] uppercase tracking-wider mb-1">
              <Calculator className="w-4 h-4" />
              Linear Algebra with Software Simulation • Long Exam 2
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Campus Lost &amp; Found Smart Matcher
            </h2>
            <p className="text-sm text-red-100 mt-1 max-w-2xl">
              Describe your lost tumbler, payong, scientific calculator, or ID lace. Our
              transparent 9-dimensional Weighted Cosine Similarity engine ranks every found
              item on campus and exposes the complete vector math.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-xl px-4 py-2.5">
              <div className="text-[11px] uppercase tracking-wider text-red-200">
                Active Matrix F
              </div>
              <div className="text-lg font-mono font-extrabold text-[#D4AF37]">
                {unclaimedCount} × 9
              </div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-xl px-4 py-2.5">
              <div className="text-[11px] uppercase tracking-wider text-red-200">
                Storage Mode
              </div>
              <div className="text-sm font-bold text-white flex items-center gap-1.5 mt-0.5">
                {dataSource === "supabase" ? (
                  <>
                    <Database className="w-4 h-4 text-emerald-300" /> Supabase Live
                  </>
                ) : (
                  <>
                    <HardDrive className="w-4 h-4 text-[#D4AF37]" /> LocalStorage Demo
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* MAIN CONTENT AREA                                                     */}
      {/* ===================================================================== */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7">
        {/* ------------------------------------------------------------------- */}
        {/* VIEW 1: REPORT FOUND ITEM TAB                                       */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === "report" ? (
          <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-[#7B1113]">
                  Report a Found Campus Item
                </h3>
                <p className="text-xs text-slate-600">
                  Submitting automatically converts the item into a 9-dim vector and appends
                  it as a new row in Matrix F.
                </p>
              </div>
              <button
                onClick={() => setActiveTab("matcher")}
                className="text-xs font-semibold text-slate-600 hover:text-[#7B1113]"
              >
                ← Back to Matcher
              </button>
            </div>

            <form onSubmit={handleReportSubmit} className="p-6 space-y-5">
              {reportFeedback === "SUCCESS" && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-sm font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5" />
                  Item logged and appended to Matrix F! Redirecting to matcher...
                </div>
              )}
              {reportFeedback && reportFeedback !== "SUCCESS" && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-300 text-red-800 text-sm font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" />
                  {reportFeedback}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                    Item Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Black Aquaflask 22oz with K-pop stickers"
                    value={reportForm.title}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, title: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                    Item Type (Weight: 3.5)
                  </label>
                  <select
                    value={reportForm.type}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, type: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                  >
                    <option value="Tumbler / Water Bottle">Tumbler / Water Bottle</option>
                    <option value="Umbrella / Payong">Umbrella / Payong</option>
                    <option value="Scientific Calculator">Scientific Calculator</option>
                    <option value="ID Lace / Wallet / Bag">ID Lace / Wallet / Bag</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                    Primary Color (Weight: 1.5)
                  </label>
                  <select
                    value={reportForm.color}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, color: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                  >
                    <option value="Black / Dark">Black / Dark</option>
                    <option value="Non-Black">Non-Black (Bright / Colored / Silver)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                    Location Zone (Weight: 1.0)
                  </label>
                  <select
                    value={reportForm.locationCategory}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, locationCategory: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                  >
                    <option value="Main Library / Study Area">
                      Main Library / Study Area / Classroom
                    </option>
                    <option value="College Canteen / Campus Grounds">
                      College Canteen / Campus Grounds / Gate / Gym
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                    Exact Spot Found *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Engg Room 302 or Lagoon Bench"
                    value={reportForm.location}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, location: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                  />
                </div>

                <div className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reportForm.hasMarks}
                      onChange={(e) =>
                        setReportForm({ ...reportForm, hasMarks: e.target.checked })
                      }
                      className="w-4 h-4 accent-[#7B1113] rounded"
                    />
                    <span className="text-sm font-bold text-slate-800">
                      Has Special Marks (Stickers, Decals, Dents, Name Tag) — Weight: 2.0
                    </span>
                  </label>
                  {reportForm.hasMarks && (
                    <input
                      type="text"
                      placeholder="Describe the sticker, dent, or name tag..."
                      value={reportForm.marks}
                      onChange={(e) =>
                        setReportForm({ ...reportForm, marks: e.target.value })
                      }
                      className="mt-2.5 w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                    Claim Location (Where it was turned over)
                  </label>
                  <input
                    type="text"
                    value={reportForm.claimLocation}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, claimLocation: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                    Date Found
                  </label>
                  <input
                    type="date"
                    value={reportForm.dateFound}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, dateFound: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                    Brand / Extra Description
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Optional brand, model number, or extra details..."
                    value={reportForm.brandDescription}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, brandDescription: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                    Optional Photo URL
                  </label>
                  <input
                    type="url"
                    placeholder="https://... (leave blank to use clean category icon)"
                    value={reportForm.imageUrl}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, imageUrl: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                  />
                </div>
              </div>

              {/* Live Generated Vector Preview */}
              <div className="bg-amber-50 border border-[#D4AF37]/60 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <div className="text-xs font-bold uppercase text-[#7B1113]">
                    Auto-Generated Feature Vector (f_new)
                  </div>
                  <div className="text-xs text-slate-600">
                    Will be appended as Row #{unclaimedCount + 1} in Matrix F
                  </div>
                </div>
                <code className="font-mono text-sm font-extrabold text-[#7B1113] bg-white px-3 py-1.5 rounded-lg border border-[#D4AF37]/50">
                  f = {formatVector(liveReportVector)}
                </code>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("matcher")}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReport}
                  className="px-6 py-2.5 rounded-lg bg-[#7B1113] hover:bg-[#5e0c0e] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold shadow-sm transition-colors"
                >
                  {isSubmittingReport ? "Saving to Matrix F..." : "Save Found Item"}
                </button>
              </div>
            </form>
          </div>
        ) : (
          /* ----------------------------------------------------------------- */
          /* VIEW 2: SPLIT DASHBOARD (SMART MATCHER + BROWSE BOARD)            */
          /* ----------------------------------------------------------------- */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT PANEL: QUERY INPUT FORM (Shown in Smart Matcher tab) */}
            {activeTab === "matcher" && (
              <aside className="lg:col-span-4 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden lg:sticky lg:top-24">
                <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-extrabold text-[#7B1113]">
                      Describe Your Lost Item
                    </h3>
                    <p className="text-xs text-slate-500">
                      Check features to construct query vector <strong>q</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetQuery}
                    className="text-xs font-semibold text-slate-500 hover:text-[#7B1113] inline-flex items-center gap-1"
                    title="Clear all checkboxes"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reset
                  </button>
                </div>

                <form onSubmit={handleRunMatcher} className="p-5 space-y-5">
                  {/* Group 1: Item Type */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                        1. Item Type
                      </span>
                      <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-red-50 text-[#7B1113]">
                        Weight: 3.5
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {FEATURE_META.slice(0, 4).map((feat) => (
                        <label
                          key={feat.key}
                          className={`flex items-center justify-between px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                            queryChecks[feat.key]
                              ? "bg-[#7B1113]/5 border-[#7B1113] text-[#7B1113] font-semibold"
                              : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 text-sm">
                            <input
                              type="checkbox"
                              checked={queryChecks[feat.key]}
                              onChange={() => handleToggleQueryCheck(feat.key)}
                              className="w-4 h-4 accent-[#7B1113] rounded"
                            />
                            {feat.label}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            q[{feat.index}]
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Group 2: Color */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                        2. Color
                      </span>
                      <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800">
                        Weight: 1.5
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {FEATURE_META.slice(4, 6).map((feat) => (
                        <label
                          key={feat.key}
                          className={`flex items-center justify-between px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                            queryChecks[feat.key]
                              ? "bg-[#7B1113]/5 border-[#7B1113] text-[#7B1113] font-semibold"
                              : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 text-sm">
                            <input
                              type="checkbox"
                              checked={queryChecks[feat.key]}
                              onChange={() => handleToggleQueryCheck(feat.key)}
                              className="w-4 h-4 accent-[#7B1113] rounded"
                            />
                            {feat.label}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            q[{feat.index}]
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Group 3: Special Mark */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                        3. Special Marks
                      </span>
                      <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800">
                        Weight: 2.0
                      </span>
                    </div>
                    {FEATURE_META.slice(6, 7).map((feat) => (
                      <label
                        key={feat.key}
                        className={`flex items-center justify-between px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                          queryChecks[feat.key]
                            ? "bg-[#7B1113]/5 border-[#7B1113] text-[#7B1113] font-semibold"
                            : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 text-sm">
                          <input
                            type="checkbox"
                            checked={queryChecks[feat.key]}
                            onChange={() => handleToggleQueryCheck(feat.key)}
                            className="w-4 h-4 accent-[#7B1113] rounded"
                          />
                          {feat.label}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          q[{feat.index}]
                        </span>
                      </label>
                    ))}
                  </div>

                  {/* Group 4: Location */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                        4. Last Seen Location
                      </span>
                      <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-800">
                        Weight: 1.0
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {FEATURE_META.slice(7, 9).map((feat) => (
                        <label
                          key={feat.key}
                          className={`flex items-center justify-between px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                            queryChecks[feat.key]
                              ? "bg-[#7B1113]/5 border-[#7B1113] text-[#7B1113] font-semibold"
                              : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 text-sm">
                            <input
                              type="checkbox"
                              checked={queryChecks[feat.key]}
                              onChange={() => handleToggleQueryCheck(feat.key)}
                              className="w-4 h-4 accent-[#7B1113] rounded"
                            />
                            {feat.label}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            q[{feat.index}]
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Live Query Vector Preview */}
                  <div className="bg-slate-900 text-white rounded-xl p-3.5">
                    <div className="text-[10px] uppercase tracking-wider text-[#D4AF37] font-bold">
                      Live Query Vector Preview (9-Dim)
                    </div>
                    <div className="font-mono text-sm font-bold mt-1 tracking-wide">
                      q = {formatVector(liveQueryVector)}
                    </div>
                  </div>

                  {/* Zero Vector Warning */}
                  {zeroVectorWarning && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-800 text-xs font-semibold flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{zeroVectorWarning}</span>
                    </div>
                  )}

                  {/* Big Maroon & Gold CTA Button */}
                  <button
                    type="submit"
                    className="w-full py-3.5 px-4 rounded-xl bg-[#7B1113] hover:bg-[#5f0c0e] text-white font-extrabold text-sm shadow-md border-b-4 border-[#D4AF37] active:translate-y-0.5 transition-all flex items-center justify-center gap-2"
                  >
                    <Calculator className="w-4 h-4 text-[#D4AF37]" />
                    Calculate Cosine Similarity Matches
                  </button>
                </form>
              </aside>
            )}

            {/* RIGHT PANEL: MATCHING RESULTS / FOUND ITEMS BOARD */}
            <section
              className={
                activeTab === "matcher" ? "lg:col-span-8 space-y-4" : "lg:col-span-12 space-y-4"
              }
            >
              {/* Status / Active Query Banner */}
              {activeTab === "matcher" && activeQueryVector ? (
                <div className="bg-amber-50 border-2 border-[#D4AF37] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#7B1113] flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      Active Cosine Similarity Ranking
                    </div>
                    <div className="text-xs sm:text-sm text-slate-700 mt-1">
                      Query Vector:{" "}
                      <code className="font-mono font-bold text-[#7B1113] bg-white px-2 py-0.5 rounded border border-amber-200">
                        q = {formatVector(activeQueryVector)}
                      </code>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Sorted by Match % (DESC), then Date Found (DESC). Click{" "}
                      <strong>&ldquo;View Math Steps&rdquo;</strong> on any card to inspect the
                      exact arithmetic.
                    </p>
                  </div>
                  <button
                    onClick={handleResetQuery}
                    className="px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-xs font-bold text-slate-700 shrink-0"
                  >
                    Clear Search
                  </button>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      {activeTab === "browse"
                        ? "Campus Found Items Board"
                        : "All Unclaimed Found Items"}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Showing {displayedItems.length} item(s). Select features on the left to
                      rank matches by Cosine Similarity.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showClaimedItems}
                      onChange={(e) => setShowClaimedItems(e.target.checked)}
                      className="w-4 h-4 accent-[#7B1113] rounded"
                    />
                    Include Claimed Items
                  </label>
                </div>
              )}

              {/* Loading Skeleton */}
              {isLoading ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
                  Loading campus found items...
                </div>
              ) : displayedItems.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
                  No unclaimed found items available right now.
                </div>
              ) : (
                /* Item Cards Grid */
                <div
                  className={
                    activeTab === "browse"
                      ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
                      : "grid grid-cols-1 gap-4"
                  }
                >
                  {displayedItems.map(({ item, mathResult }) => (
                    <article
                      key={item.id}
                      className={`bg-white rounded-2xl border shadow-sm transition-all overflow-hidden ${
                        item.claimedStatus
                          ? "border-slate-200 opacity-75"
                          : mathResult && mathResult.percentage >= 75
                          ? "border-emerald-300 ring-1 ring-emerald-200"
                          : "border-slate-200 hover:border-[#7B1113]/40"
                      }`}
                    >
                      <div className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4">
                        {/* Thumbnail / Clean Category Icon */}
                        <div className="w-full sm:w-24 h-24 rounded-xl bg-gradient-to-br from-red-50 to-amber-50 border border-amber-200/70 flex items-center justify-center shrink-0 overflow-hidden">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="flex flex-col items-center gap-1">
                              {renderItemIcon(item.type)}
                              <span className="text-[10px] font-bold uppercase text-slate-500">
                                {item.type.split(" ")[0]}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Item Details */}
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="text-base font-extrabold text-slate-900">
                                  {item.title}
                                </h4>
                                {item.claimedStatus && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-200 text-slate-700">
                                    Claimed
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-600 mt-0.5">
                                {item.brandDescription}
                              </p>
                            </div>
                            {/* Match Score Badge */}
                            {renderMatchBadge(mathResult)}
                          </div>

                          {/* Metadata Chips */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-600 pt-1">
                            <div className="flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-[#7B1113] shrink-0" />
                              <span className="truncate">
                                <strong>Found:</strong> {item.location}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                              <span className="truncate">
                                <strong>Claim at:</strong> {item.claimLocation}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Tag className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                              <span className="truncate">
                                <strong>Marks:</strong> {item.marks}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                              <span>
                                <strong>Date:</strong> {item.dateFound}
                              </span>
                            </div>
                          </div>

                          {/* Feature Vector Bar + Action Buttons */}
                          <div className="pt-2.5 mt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                            <code className="text-[11px] font-mono bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md border border-slate-200">
                              f = {formatVector(item.vector)}
                            </code>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                onClick={() => {
                                  setClaimModalItem(item);
                                  setPasscodeInput("");
                                  setClaimError("");
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700 transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                View Claim Details
                              </button>

                              {mathResult && (
                                <button
                                  onClick={() =>
                                    setMathModalData({
                                      isOpen: true,
                                      item,
                                      mathResult
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#7B1113] hover:bg-[#5e0c0e] text-white text-xs font-bold shadow-sm transition-colors"
                                >
                                  <Calculator className="w-3.5 h-3.5 text-[#D4AF37]" />
                                  View Math Steps
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* ===================================================================== */}
      {/* FOOTER                                                                */}
      {/* ===================================================================== */}
      <footer className="bg-white border-t border-slate-200 py-5 px-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            <strong className="text-[#7B1113]">HanapCampus</strong> • Philippine State
            University Lost &amp; Found Smart Matcher
          </div>
          <div>
            Group 4 • Linear Algebra with Software Simulation (Weighted Cosine Similarity)
          </div>
        </div>
      </footer>

      {/* ===================================================================== */}
      {/* MODALS                                                                */}
      {/* ===================================================================== */}
      <MathExplanationModal
        isOpen={mathModalData.isOpen}
        onClose={() => setMathModalData({ isOpen: false, item: null, mathResult: null })}
        item={mathModalData.item}
        queryVector={activeQueryVector}
        mathResult={mathModalData.mathResult}
      />

      <MatrixViewModal
        isOpen={isMatrixModalOpen}
        onClose={() => setIsMatrixModalOpen(false)}
        items={items}
        queryVector={activeQueryVector || liveQueryVector}
      />

      {/* Claim Details & Admin-Protected Mark as Claimed Modal */}
      {claimModalItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="bg-[#7B1113] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="font-bold text-base">Claim Instructions &amp; Verification</h3>
              <button
                onClick={() => setClaimModalItem(null)}
                className="p-1 rounded hover:bg-white/15"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm text-slate-700">
              <div>
                <h4 className="font-extrabold text-lg text-slate-900">
                  {claimModalItem.title}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  {claimModalItem.brandDescription}
                </p>
              </div>

              <div className="bg-amber-50 border border-[#D4AF37]/60 rounded-xl p-4 space-y-2 text-xs">
                <div>
                  <span className="font-bold text-[#7B1113] uppercase">
                    Where to Claim:
                  </span>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    {claimModalItem.claimLocation}
                  </div>
                </div>
                <div>
                  <span className="font-bold text-slate-600">Location Found:</span>{" "}
                  {claimModalItem.location}
                </div>
                <div>
                  <span className="font-bold text-slate-600">Date Found:</span>{" "}
                  {claimModalItem.dateFound}
                </div>
                <div>
                  <span className="font-bold text-slate-600">Special Marks:</span>{" "}
                  {claimModalItem.marks}
                </div>
                <p className="pt-2 border-t border-amber-200 text-slate-600">
                  <strong>Note for Students:</strong> Please bring your valid University ID
                  and describe any hidden details inside/on the item to verify ownership.
                </p>
              </div>

              {/* Admin Mark as Claimed Section */}
              {claimModalItem.claimedStatus ? (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  This item has already been officially claimed by its owner.
                </div>
              ) : (
                <form
                  onSubmit={handleConfirmClaim}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <Lock className="w-3.5 h-3.5 text-[#7B1113]" />
                    Officer / Admin Action: Mark as Claimed
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Public deletion is disabled. Enter the officer passcode (demo default:{" "}
                    <code className="font-mono font-bold text-slate-700">
                      Group4LinearAlg
                    </code>
                    ) to mark this item claimed and remove it from active Matrix F.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      placeholder="Enter Admin Passcode..."
                      value={passcodeInput}
                      onChange={(e) => {
                        setPasscodeInput(e.target.value);
                        setClaimError("");
                      }}
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                    />
                    <button
                      type="submit"
                      disabled={isClaiming}
                      className="px-4 py-2 rounded-lg bg-[#7B1113] hover:bg-[#5e0c0e] disabled:opacity-50 text-white text-xs font-bold transition-colors"
                    >
                      {isClaiming ? "Updating..." : "Mark Claimed"}
                    </button>
                  </div>
                  {claimError && (
                    <div className="text-xs font-semibold text-red-700">{claimError}</div>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}