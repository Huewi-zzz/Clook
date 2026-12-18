"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  Search,
  Compass,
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
  Calculator,
  Wallet,
  Laptop,
  ShoppingBag,
  Sparkles,
  Eye,
  X,
  Lock,
  FlaskConical,
  Grid3X3,
  SlidersHorizontal,
  ArrowRight
} from "lucide-react";

import {
  FEATURE_VOCABULARY,
  FEATURE_GROUPS,
  VECTOR_DIMENSION,
  vectorizeItem,
  isZeroVector,
  scoreAllItems,
  formatVector,
  computeRarityWeights
} from "../lib/linearAlgebra";
import {
  fetchFoundItems,
  insertFoundItem,
  saveFoundItemPhoto,
  markItemAsClaimed,
  isSupabaseConfigured,
  uploadFoundItemPhoto,
  validateFoundItemPhoto,
  MAX_FOUND_ITEM_PHOTO_SIZE_BYTES
} from "../lib/supabase";
import MathExplanationModal from "../components/MathExplanationModal";
import MatrixViewModal from "../components/MatrixViewModal";

/* ============================================================================
 * EDIT YOUR APP NAME, TAGLINE & DESCRIPTION HERE (from your attached file)
 * ========================================================================== */
const BRAND = {
  name: "Clook",
  tagline: "Every clue brings it back.",
  description:
    "Your campus lost-and-found companion. Pick the clues you remember about your missing item and let Clook surface the closest matches turned in around campus."
};

const INITIAL_REPORT_FORM = {
  title: "",
  type: "Tumbler",
  color: "Black",
  brand: "Generic",
  selectedMarks: [],
  marksNote: "",
  locationCategory: "Main Library",
  location: "",
  brandDescription: "",
  claimLocation: "Main Gate Guard House",
  dateFound: new Date().toISOString().split("T")[0],
  imageUrl: ""
};

export default function ClookPage() {
  // Core Data State
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Tabs: "finder" | "board" | "report" | "mathlab"
  const [activeTab, setActiveTab] = useState("finder");
  const [showClaimedItems, setShowClaimedItems] = useState(false);
  const [boardSearchText, setBoardSearchText] = useState("");

  // Scoring Mode: "basic" (Standard) | "weighted" (Smart Rarity / IDF)
  const [scoringMode, setScoringMode] = useState("weighted");

  // Clue Selection State (feature id -> boolean)
  const [clueMap, setClueMap] = useState({});
  const [activeQueryVector, setActiveQueryVector] = useState(null);
  const [emptyClueWarning, setEmptyClueWarning] = useState("");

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

  // Report Found Form State
  const [reportForm, setReportForm] = useState(INITIAL_REPORT_FORM);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportFeedback, setReportFeedback] = useState("");
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [photoError, setPhotoError] = useState("");
  const [uploadingBoardPhotoFor, setUploadingBoardPhotoFor] = useState(null);
  const [boardPhotoFeedback, setBoardPhotoFeedback] = useState(null);

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0] || null;
    setPhotoError("");

    if (!file) {
      setSelectedPhoto(null);
      return;
    }

    const validationError = validateFoundItemPhoto(file);
    if (validationError) {
      setSelectedPhoto(null);
      setPhotoError(validationError);
      event.target.value = "";
      return;
    }

    setSelectedPhoto(file);
    setReportForm((current) => ({ ...current, imageUrl: "" }));
  };

  // Attach a photo to an existing board item.
  const handleBoardItemPhotoChange = async (item, event) => {
    const file = event.target.files?.[0] || null;
    event.target.value = "";
    if (!file) return;

    const validationError = validateFoundItemPhoto(file);
    if (validationError) {
      setBoardPhotoFeedback({
        itemId: item.id,
        message: validationError,
        isError: true
      });
      return;
    }

    setUploadingBoardPhotoFor(item.id);
    setBoardPhotoFeedback({
      itemId: item.id,
      message: "Uploading photo...",
      isError: false
    });

    try {
      const imageUrl = await uploadFoundItemPhoto(file);
      const savedItem = await saveFoundItemPhoto(item, imageUrl);
      setItems((currentItems) =>
        currentItems.map((currentItem) =>
          currentItem.id === savedItem.id ? savedItem : currentItem
        )
      );
      setBoardPhotoFeedback({
        itemId: item.id,
        message: "Photo added.",
        isError: false
      });
    } catch (err) {
      const errorDetails =
        err && typeof err === "object"
          ? ["message", "details", "hint", "code"]
              .map((key) => err[key])
              .filter((value) => typeof value === "string" && value.trim())
              .join(" | ")
          : String(err || "");
      const reason = errorDetails || "Unknown error. Check the browser console.";

      console.error(`Failed to add a photo to found item ${item.id}: ${reason}`, err);
      setBoardPhotoFeedback({
        itemId: item.id,
        message: `Could not add photo: ${reason}`,
        isError: true
      });
    } finally {
      setUploadingBoardPhotoFor(null);
    }
  };

  // Load campus items on mount (with safe legacy 9-dimension migration)
  useEffect(() => {
    let mounted = true;
    async function loadItems() {
      setIsLoading(true);
      const { items: loadedItems } = await fetchFoundItems();
      if (mounted) {
        setItems(loadedItems);
        setIsLoading(false);
      }
    }
    loadItems();
    return () => {
      mounted = false;
    };
  }, []);

  // Group vocabulary by category
  const featuresByGroup = useMemo(() => {
    const grouped = {};
    for (let i = 0; i < FEATURE_GROUPS.length; i++) {
      grouped[FEATURE_GROUPS[i]] = [];
    }
    for (let i = 0; i < FEATURE_VOCABULARY.length; i++) {
      grouped[FEATURE_VOCABULARY[i].group].push(FEATURE_VOCABULARY[i]);
    }
    return grouped;
  }, []);

  const selectedClueIds = useMemo(() => {
    return Object.keys(clueMap).filter((k) => clueMap[k]);
  }, [clueMap]);

  const liveQueryVector = useMemo(() => vectorizeItem(clueMap), [clueMap]);

  const rarityStats = useMemo(() => computeRarityWeights(items), [items]);

  const handleToggleClue = (featureId) => {
    setEmptyClueWarning("");
    setClueMap((prev) => ({
      ...prev,
      [featureId]: !prev[featureId]
    }));
  };

  const handleFindMatches = (e) => {
    e.preventDefault();
    const q = vectorizeItem(clueMap);

    if (isZeroVector(q)) {
      setEmptyClueWarning(
        "Pick at least one clue (like item type, color, or location) to start searching."
      );
      setActiveQueryVector(null);
      return;
    }

    setEmptyClueWarning("");
    setActiveQueryVector(q);
  };

  const handleResetClues = () => {
    setClueMap({});
    setActiveQueryVector(null);
    setEmptyClueWarning("");
  };

  // Preset demo query for quick grading inside Math Lab
  const handleLoadDefenseSample = () => {
    const sampleClues = {
      Tumbler: true,
      Black: true,
      Stickers: true,
      "Main Library": true,
      Aquaflask: true
    };
    setClueMap(sampleClues);
    setActiveQueryVector(vectorizeItem(sampleClues));
    setEmptyClueWarning("");
  };

  // Active unclaimed items
  const visiblePool = useMemo(() => {
    return items.filter((item) => (showClaimedItems ? true : !item.claimedStatus));
  }, [items, showClaimedItems]);

  // Finder scored results
  const finderResults = useMemo(() => {
    if (!activeQueryVector) {
      return [...visiblePool]
        .sort((a, b) => new Date(b.dateFound) - new Date(a.dateFound))
        .map((item) => ({ item, mathResult: null }));
    }

    const { scoredItems } = scoreAllItems(visiblePool, activeQueryVector, {
      mode: scoringMode,
      corpusItems: items
    });

    return [...scoredItems].sort((a, b) => {
      if (b.mathResult.score !== a.mathResult.score) {
        return b.mathResult.score - a.mathResult.score;
      }
      return new Date(b.item.dateFound) - new Date(a.item.dateFound);
    });
  }, [visiblePool, activeQueryVector, scoringMode, items]);

  // Board filtered items (keyword search for browsing)
  const boardItems = useMemo(() => {
    const qText = boardSearchText.trim().toLowerCase();
    const sorted = [...visiblePool].sort(
      (a, b) => new Date(b.dateFound) - new Date(a.dateFound)
    );
    if (!qText) return sorted;

    return sorted.filter((item) => {
      const blob = [
        item.title,
        item.type,
        item.color,
        item.brand,
        item.location,
        item.marks,
        item.brandDescription
      ]
        .join(" ")
        .toLowerCase();
      return blob.includes(qText);
    });
  }, [visiblePool, boardSearchText]);

  // Math Lab scored list (always uses activeQueryVector or liveQueryVector if non-zero)
  const mathLabQuery = useMemo(() => {
    if (activeQueryVector && !isZeroVector(activeQueryVector)) return activeQueryVector;
    if (!isZeroVector(liveQueryVector)) return liveQueryVector;
    return null;
  }, [activeQueryVector, liveQueryVector]);

  const mathLabResults = useMemo(() => {
    if (!mathLabQuery) return [];
    const unclaimed = items.filter((i) => !i.claimedStatus);
    const { scoredItems } = scoreAllItems(unclaimed, mathLabQuery, {
      mode: scoringMode,
      corpusItems: items
    });
    return [...scoredItems].sort((a, b) => {
      if (b.mathResult.score !== a.mathResult.score) {
        return b.mathResult.score - a.mathResult.score;
      }
      return new Date(b.item.dateFound) - new Date(a.item.dateFound);
    });
  }, [items, mathLabQuery, scoringMode]);

  // Toggle mark chip on Report Found form
  const handleToggleReportMark = (markId) => {
    setReportForm((prev) => {
      const exists = prev.selectedMarks.includes(markId);
      return {
        ...prev,
        selectedMarks: exists
          ? prev.selectedMarks.filter((m) => m !== markId)
          : [...prev.selectedMarks, markId]
      };
    });
  };

  // Submit new Found Item
  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingReport) return;

    if (!reportForm.title.trim() || !reportForm.location.trim()) {
      setReportFeedback("Please enter both the Item Title and Exact Spot Found.");
      return;
    }

    if (selectedPhoto && !isSupabaseConfigured) {
      setReportFeedback("Photo uploads require Supabase to be configured.");
      return;
    }

    setIsSubmittingReport(true);
    setReportFeedback("");

    const attributes = [
      reportForm.type,
      reportForm.color,
      ...reportForm.selectedMarks,
      reportForm.locationCategory,
      reportForm.brand
    ];

    const newItemPayload = {
      id: `item-${Date.now()}`,
      title: reportForm.title.trim(),
      type: reportForm.type,
      color: reportForm.color,
      brand: reportForm.brand,
      marks:
        reportForm.marksNote.trim() ||
        (reportForm.selectedMarks.length > 0
          ? reportForm.selectedMarks.join(", ")
          : "None"),
      location: reportForm.location.trim(),
      locationCategory: reportForm.locationCategory,
      brandDescription:
        reportForm.brandDescription.trim() ||
        `${reportForm.brand} ${reportForm.type} reported on Clook.`,
      dateFound: reportForm.dateFound || new Date().toISOString().split("T")[0],
      claimLocation: reportForm.claimLocation.trim() || "Main Gate Guard House",
      imageUrl: reportForm.imageUrl.trim(),
      claimedStatus: false,
      attributes,
      vector: vectorizeItem(attributes)
    };

    let failedStep = selectedPhoto ? "upload the photo" : "save the item";
    try {
      if (selectedPhoto) {
        newItemPayload.imageUrl = await uploadFoundItemPhoto(selectedPhoto);
      }

      failedStep = "save the found item";
      const savedItem = await insertFoundItem(newItemPayload, {
        requireSupabase: Boolean(selectedPhoto)
      });
      setItems((prev) => [savedItem, ...prev]);
      setReportForm(INITIAL_REPORT_FORM);
      setSelectedPhoto(null);
      setPhotoError("");
      setReportFeedback("SUCCESS");
      setTimeout(() => {
        setReportFeedback("");
        setActiveTab("board");
      }, 1200);
    } catch (err) {
      const errorDetails =
        err && typeof err === "object"
          ? ["message", "details", "hint", "code"]
              .map((key) => err[key])
              .filter((value) => typeof value === "string" && value.trim())
              .join(" | ")
          : String(err || "");
      const reason = errorDetails || "Unknown error. Check the browser console.";

      console.error(`Failed to ${failedStep}: ${reason}`, err);
      setReportFeedback(`Could not ${failedStep}: ${reason}`);
    } finally {
      setIsSubmittingReport(false);
    }
  };

  // Officer Verification via Server API (/api/admin/verify)
  const handleConfirmClaim = async (e) => {
    e.preventDefault();
    if (!claimModalItem || isClaiming) return;

    if (!passcodeInput.trim()) {
      setClaimError("Please enter the officer passcode.");
      return;
    }

    setIsClaiming(true);
    setClaimError("");

    try {
      const res = await fetch("/api/admin/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: passcodeInput.trim() })
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        setClaimError(data.error || "Passcode verification failed.");
        setIsClaiming(false);
        return;
      }

      await markItemAsClaimed(claimModalItem.id);
      setItems((prev) =>
        prev.map((it) =>
          it.id === claimModalItem.id ? { ...it, claimedStatus: true } : it
        )
      );
      setClaimModalItem(null);
      setPasscodeInput("");
    } catch (err) {
      console.error("Claim verification error:", err);
      setClaimError("Network error while verifying passcode. Try again.");
    } finally {
      setIsClaiming(false);
    }
  };

  const renderItemIcon = (type) => {
    const t = (type || "").toLowerCase();
    if (t.includes("tumbler")) return <GlassWater className="w-7 h-7 text-[#7B1113]" />;
    if (t.includes("umbrella")) return <Umbrella className="w-7 h-7 text-[#7B1113]" />;
    if (t.includes("calculator")) return <Calculator className="w-7 h-7 text-[#7B1113]" />;
    if (t.includes("electronic")) return <Laptop className="w-7 h-7 text-[#7B1113]" />;
    if (t.includes("bag")) return <ShoppingBag className="w-7 h-7 text-[#7B1113]" />;
    return <Wallet className="w-7 h-7 text-[#7B1113]" />;
  };

  const renderFriendlyMatchBadge = (mathResult) => {
    if (!mathResult) return null;

    if (mathResult.dotProduct === 0 || mathResult.percentage === 0) {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-stone-100 text-stone-500 border border-stone-200">
          No matching clues
        </span>
      );
    }

    if (mathResult.percentage >= 75) {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200">
          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
          {mathResult.percentage.toFixed(1)}% Likely Match
        </span>
      );
    }

    if (mathResult.percentage >= 45) {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200">
          {mathResult.percentage.toFixed(1)}% Partial Match
        </span>
      );
    }

    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-stone-100 text-stone-600 border border-stone-200">
        {mathResult.percentage.toFixed(1)}% Low Match
      </span>
    );
  };

  const unclaimedCount = items.filter((i) => !i.claimedStatus).length;

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1F191A] flex flex-col">
      {/* =================================================================== */}
      {/* TOP NAVIGATION BAR                                                  */}
      {/* =================================================================== */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-stone-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between py-3.5 gap-3">
            {/* Clook Brand Logo */}
            <button
              onClick={() => setActiveTab("finder")}
              className="flex items-center gap-3 text-left group"
            >
              <div className="w-10 h-10 rounded-2xl bg-[#7B1113] text-[#D4AF37] flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-black tracking-tight text-[#7B1113]">
                    {BRAND.name}
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-[#7B1113] border border-[#D4AF37]/40">
                    Campus Lost &amp; Found
                  </span>
                </div>
                <p className="text-xs text-stone-500">{BRAND.tagline}</p>
              </div>
            </button>

            {/* Clean Navigation Pills */}
            <nav className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setActiveTab("finder")}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === "finder"
                    ? "bg-[#7B1113] text-white shadow-sm"
                    : "text-stone-600 hover:bg-stone-100"
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                Find Item
              </button>

              <button
                onClick={() => setActiveTab("board")}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  activeTab === "board"
                    ? "bg-[#7B1113] text-white shadow-sm"
                    : "text-stone-600 hover:bg-stone-100"
                }`}
              >
                Found Board ({unclaimedCount})
              </button>

              <button
                onClick={() => setActiveTab("report")}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === "report"
                    ? "bg-[#7B1113] text-white shadow-sm"
                    : "text-stone-600 hover:bg-stone-100"
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Report Found
              </button>

              <div className="h-5 w-px bg-stone-200 mx-1 hidden sm:block" />

              {/* Single Dedicated Linear Algebra Section */}
              <button
                onClick={() => setActiveTab("mathlab")}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 border ${
                  activeTab === "mathlab"
                    ? "bg-[#1F191A] text-[#D4AF37] border-[#1F191A] shadow-sm"
                    : "bg-amber-50/70 text-[#7B1113] border-[#D4AF37]/50 hover:bg-amber-100/70"
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5" />
                Math Lab
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* =================================================================== */}
      {/* EDITORIAL HERO SECTION (NO MATH JARGON)                             */}
      {/* =================================================================== */}
      {activeTab !== "mathlab" && (
        <section className="bg-gradient-to-br from-[#610D0F] via-[#7B1113] to-[#4A0A0B] text-white relative overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-11 relative z-10">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#D4AF37] bg-white/10 px-3 py-1 rounded-full border border-white/15 mb-3">
                  <Sparkles className="w-3.5 h-3.5" />
                  {BRAND.tagline}
                </span>
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
                  Lost something on campus?
                  <span className="block text-[#F3D77A]">
                    Let Clook follow the clues.
                  </span>
                </h1>
                <p className="text-sm sm:text-base text-red-100/90 mt-3 leading-relaxed">
                  {BRAND.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl px-4 py-3 min-w-[130px]">
                  <div className="text-[11px] uppercase tracking-wider text-red-200">
                    Waiting to Claim
                  </div>
                  <div className="text-2xl font-black text-[#F3D77A] mt-0.5">
                    {unclaimedCount} items
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab("report")}
                  className="bg-[#D4AF37] hover:bg-[#c59f2c] text-[#2A0607] font-extrabold text-sm px-5 py-3.5 rounded-2xl shadow-md transition-colors flex items-center gap-2"
                >
                  Found an Item?
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =================================================================== */}
      {/* MAIN CONTENT AREA                                                   */}
      {/* =================================================================== */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* ----------------------------------------------------------------- */}
        {/* TAB 1: SMART FINDER (FRIENDLY CLUE MATCHING — ZERO MATH CLUTTER)  */}
        {/* ----------------------------------------------------------------- */}
        {activeTab === "finder" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Left Clue Panel */}
            <aside className="lg:col-span-4 bg-white rounded-3xl shadow-sm border border-stone-200 overflow-hidden lg:sticky lg:top-24">
              <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between bg-stone-50/70">
                <div>
                  <h2 className="text-base font-extrabold text-[#1F191A]">
                    What clues do you remember?
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Tap any details that describe your lost item
                  </p>
                </div>
                {selectedClueIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleResetClues}
                    className="text-xs font-bold text-[#7B1113] hover:underline inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Clear
                  </button>
                )}
              </div>

              <form onSubmit={handleFindMatches} className="p-6 space-y-5">
                {/* Friendly Matching Style Toggle */}
                <div className="bg-[#FAF8F5] p-1.5 rounded-2xl border border-stone-200">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setScoringMode("weighted")}
                      className={`py-2 px-2.5 rounded-xl text-xs font-extrabold transition-all ${
                        scoringMode === "weighted"
                          ? "bg-[#7B1113] text-white shadow-xs"
                          : "text-stone-600 hover:bg-white"
                      }`}
                    >
                      Smart Rarity
                    </button>
                    <button
                      type="button"
                      onClick={() => setScoringMode("basic")}
                      className={`py-2 px-2.5 rounded-xl text-xs font-extrabold transition-all ${
                        scoringMode === "basic"
                          ? "bg-[#7B1113] text-white shadow-xs"
                          : "text-stone-600 hover:bg-white"
                      }`}
                    >
                      Standard Match
                    </button>
                  </div>
                  <p className="text-[11px] text-stone-500 px-2 pt-1.5 pb-0.5">
                    {scoringMode === "weighted"
                      ? "Prioritizes unique clues like stickers, brand, or rare colors."
                      : "Treats every selected clue with equal importance."}
                  </p>
                </div>

                {/* Clue Chips by Category */}
                <div className="space-y-4 max-h-[48vh] overflow-y-auto pr-1">
                  {FEATURE_GROUPS.map((groupName) => (
                    <div key={groupName}>
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-stone-400 mb-2">
                        {groupName}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {featuresByGroup[groupName].map((feat) => {
                          const active = Boolean(clueMap[feat.id]);
                          return (
                            <button
                              key={feat.id}
                              type="button"
                              onClick={() => handleToggleClue(feat.id)}
                              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                                active
                                  ? "bg-[#7B1113] text-white border-[#7B1113] shadow-xs"
                                  : "bg-white text-stone-700 border-stone-200 hover:border-[#7B1113]/40 hover:bg-stone-50"
                              }`}
                            >
                              {feat.id}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {emptyClueWarning && (
                  <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{emptyClueWarning}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3.5 px-4 rounded-2xl bg-[#7B1113] hover:bg-[#5e0c0e] text-white font-extrabold text-sm shadow-md transition-all flex items-center justify-center gap-2"
                >
                  <Search className="w-4 h-4 text-[#D4AF37]" />
                  Find Matching Items
                  {selectedClueIds.length > 0 && (
                    <span className="bg-white/20 text-xs px-2 py-0.5 rounded-full">
                      {selectedClueIds.length}
                    </span>
                  )}
                </button>
              </form>
            </aside>

            {/* Right Results Column */}
            <section className="lg:col-span-8 space-y-4">
              {activeQueryVector ? (
                <div className="bg-white border-2 border-[#D4AF37] rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-xs">
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#7B1113] flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                      Closest Matches Ranked for You
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {selectedClueIds.map((clue) => (
                        <span
                          key={clue}
                          className="text-xs font-semibold bg-amber-50 text-[#7B1113] px-2.5 py-0.5 rounded-full border border-[#D4AF37]/40"
                        >
                          {clue}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setActiveTab("mathlab")}
                      className="px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs font-bold text-stone-700 inline-flex items-center gap-1.5"
                    >
                      <FlaskConical className="w-3.5 h-3.5 text-[#7B1113]" />
                      See Math
                    </button>
                    <button
                      onClick={handleResetClues}
                      className="px-3 py-2 rounded-xl border border-stone-300 hover:bg-stone-50 text-xs font-bold text-stone-600"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-white border border-stone-200 rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-extrabold text-[#1F191A]">
                      Recently Turned-In Campus Items
                    </h3>
                    <p className="text-xs text-stone-500">
                      Showing {finderResults.length} item(s). Select clues on the left to rank
                      the best matches.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showClaimedItems}
                      onChange={(e) => setShowClaimedItems(e.target.checked)}
                      className="w-4 h-4 accent-[#7B1113] rounded"
                    />
                    Show claimed items
                  </label>
                </div>
              )}

              {isLoading ? (
                <div className="bg-white rounded-3xl border border-stone-200 p-12 text-center text-stone-500 text-sm">
                  Loading campus items...
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {finderResults.map(({ item, mathResult }) => (
                    <article
                      key={item.id}
                      className={`bg-white rounded-3xl border transition-all overflow-hidden ${
                        item.claimedStatus
                          ? "border-stone-200 opacity-70"
                          : mathResult && mathResult.percentage >= 75
                          ? "border-emerald-300 shadow-md"
                          : "border-stone-200 hover:border-[#7B1113]/35 shadow-xs"
                      }`}
                    >
                      <div className="p-5 flex flex-col sm:flex-row gap-4">
                        {/* Category Visual */}
                        <div className="w-full sm:w-24 h-24 rounded-2xl bg-gradient-to-br from-red-50 to-amber-50/80 border border-amber-200/60 flex items-center justify-center shrink-0 overflow-hidden">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="flex flex-col items-center gap-1">
                              {renderItemIcon(item.type)}
                              <span className="text-[10px] font-bold uppercase text-stone-500">
                                {item.type}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Details */}
                        <div className="flex-1 min-w-0 space-y-2.5">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="text-base font-extrabold text-[#1F191A]">
                                  {item.title}
                                </h4>
                                {item.claimedStatus && (
                                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-stone-200 text-stone-700">
                                    Returned
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-stone-500 mt-0.5">
                                {item.brandDescription}
                              </p>
                            </div>
                            {renderFriendlyMatchBadge(mathResult)}
                          </div>

                          {/* Plain-English Matching Clues */}
                          {mathResult && mathResult.matchedFeatures.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[11px] font-bold text-emerald-800">
                                Matching clues:
                              </span>
                              {mathResult.matchedFeatures.map((m) => (
                                <span
                                  key={m.id}
                                  className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200"
                                >
                                  ✓ {m.id}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-stone-600">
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
                                <strong>Brand:</strong> {item.brand || "Generic"} •{" "}
                                {item.marks}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                              <span>
                                <strong>Date:</strong> {item.dateFound}
                              </span>
                            </div>
                          </div>

                          <div className="pt-2.5 border-t border-stone-100 flex items-center justify-end">
                            <button
                              onClick={() => {
                                setClaimModalItem(item);
                                setPasscodeInput("");
                                setClaimError("");
                              }}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FAF8F5] hover:bg-stone-200/70 border border-stone-300 text-xs font-bold text-[#1F191A] transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5 text-[#7B1113]" />
                              How to Claim
                            </button>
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

        {/* ----------------------------------------------------------------- */}
        {/* TAB 2: CAMPUS FOUND BOARD (CLEAN BROWSING + KEYWORD SEARCH)       */}
        {/* ----------------------------------------------------------------- */}
        {activeTab === "board" && (
          <div className="space-y-5">
            <div className="bg-white rounded-3xl border border-stone-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Quick search (e.g. Aquaflask, Casio, Library, payong)..."
                  value={boardSearchText}
                  onChange={(e) => setBoardSearchText(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-stone-200 bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showClaimedItems}
                  onChange={(e) => setShowClaimedItems(e.target.checked)}
                  className="w-4 h-4 accent-[#7B1113] rounded"
                />
                Include Claimed Items
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {boardItems.map((item) => (
                <article
                  key={item.id}
                  className={`bg-white rounded-3xl border border-stone-200 p-5 flex flex-col justify-between shadow-xs hover:border-[#7B1113]/40 transition-all ${
                    item.claimedStatus ? "opacity-65" : ""
                  }`}
                >
                  <div className="space-y-3">
                    <div className="relative h-40 w-full rounded-2xl bg-gradient-to-br from-red-50 to-amber-50/80 border border-amber-200/60 overflow-hidden">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-1">
                          {renderItemIcon(item.type)}
                          <span className="text-[10px] font-bold uppercase text-stone-500">
                            {item.type}
                          </span>
                        </div>
                      )}
                      <span className="absolute top-2 right-2 text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/90 text-stone-600">
                        {item.dateFound}
                      </span>
                    </div>
                    {!item.imageUrl && (
                      <label className="flex w-fit items-center gap-1.5 text-xs font-semibold text-[#7B1113] cursor-pointer hover:underline">
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          disabled={uploadingBoardPhotoFor !== null}
                          onChange={(event) => handleBoardItemPhotoChange(item, event)}
                        />
                        {uploadingBoardPhotoFor === item.id
                          ? "Uploading photo..."
                          : "Add photo to this item"}
                      </label>
                    )}
                    {boardPhotoFeedback?.itemId === item.id && (
                      <p
                        role={boardPhotoFeedback.isError ? "alert" : "status"}
                        className={`text-xs ${
                          boardPhotoFeedback.isError ? "text-red-700" : "text-emerald-700"
                        }`}
                      >
                        {boardPhotoFeedback.message}
                      </p>
                    )}
                    <div>
                      <h4 className="font-extrabold text-base text-[#1F191A] leading-snug">
                        {item.title}
                      </h4>
                      <p className="text-xs text-stone-500 mt-1 line-clamp-2">
                        {item.brandDescription}
                      </p>
                    </div>
                    <div className="space-y-1 text-xs text-stone-600 pt-1">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#7B1113] shrink-0" />
                        <span className="truncate">{item.location}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span className="truncate">{item.claimLocation}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setClaimModalItem(item);
                      setPasscodeInput("");
                      setClaimError("");
                    }}
                    className="mt-4 w-full py-2.5 rounded-xl bg-[#FAF8F5] hover:bg-[#7B1113] hover:text-white border border-stone-200 text-xs font-bold text-[#1F191A] transition-colors"
                  >
                    {item.claimedStatus ? "View Claim Record" : "View Claim Details"}
                  </button>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* TAB 3: REPORT FOUND ITEM (SIMPLE & PRIVACY-SAFE)                  */}
        {/* ----------------------------------------------------------------- */}
        {activeTab === "report" && (
          <div className="max-w-3xl mx-auto bg-white rounded-3xl shadow-sm border border-stone-200 overflow-hidden">
            <div className="bg-stone-50 px-6 py-5 border-b border-stone-200 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-[#7B1113]">
                  Report a Found Item on Clook
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Help return a classmate&apos;s belongings. Please omit personal names or ID
                  numbers (RA 10173).
                </p>
              </div>
              <button
                onClick={() => setActiveTab("finder")}
                className="text-xs font-bold text-stone-500 hover:text-[#7B1113]"
              >
                ← Back
              </button>
            </div>

            <form onSubmit={handleReportSubmit} className="p-6 space-y-5">
              {reportFeedback === "SUCCESS" && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5" />
                  Thank you! Your found item is now live on Clook.
                </div>
              )}
              {reportFeedback && reportFeedback !== "SUCCESS" && (
                <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" />
                  {reportFeedback}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-stone-500 mb-1">
                    Item Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Black Aquaflask 32oz with Stickers"
                    value={reportForm.title}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, title: e.target.value })
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-stone-500 mb-1">
                    Category
                  </label>
                  <select
                    value={reportForm.type}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, type: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                  >
                    {featuresByGroup.Type.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-stone-500 mb-1">
                    Color
                  </label>
                  <select
                    value={reportForm.color}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, color: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                  >
                    {featuresByGroup.Color.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-stone-500 mb-1">
                    Brand
                  </label>
                  <select
                    value={reportForm.brand}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, brand: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                  >
                    {featuresByGroup.Brand.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-stone-500 mb-1">
                    Campus Building / Area
                  </label>
                  <select
                    value={reportForm.locationCategory}
                    onChange={(e) =>
                      setReportForm({
                        ...reportForm,
                        locationCategory: e.target.value
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                  >
                    {featuresByGroup.Location.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-stone-500 mb-1">
                    Exact Spot Found *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Main Library 2nd Floor Study Table"
                    value={reportForm.location}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, location: e.target.value })
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                  />
                </div>

                <div className="sm:col-span-2 bg-[#FAF8F5] border border-stone-200 rounded-2xl p-4 space-y-2.5">
                  <div className="text-xs font-bold uppercase text-stone-600">
                    Visible Marks (Optional)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {featuresByGroup.Marks.map((mark) => {
                      const active = reportForm.selectedMarks.includes(mark.id);
                      return (
                        <button
                          type="button"
                          key={mark.id}
                          onClick={() => handleToggleReportMark(mark.id)}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                            active
                              ? "bg-[#7B1113] text-white border-[#7B1113]"
                              : "bg-white text-stone-700 border-stone-300 hover:bg-stone-100"
                          }`}
                        >
                          {active ? "✓ " : "+ "}
                          {mark.id}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    placeholder="Short public clue (keep secret details for verification)..."
                    value={reportForm.marksNote}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, marksNote: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-stone-500 mb-1">
                    Turned Over At (Claim Desk)
                  </label>
                  <input
                    type="text"
                    value={reportForm.claimLocation}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, claimLocation: e.target.value })
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-stone-500 mb-1">
                    Date Found
                  </label>
                  <input
                    type="date"
                    value={reportForm.dateFound}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, dateFound: e.target.value })
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-stone-500 mb-1">
                    Attach a Photo (Optional)
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                  />
                  <p className="mt-1 text-xs text-stone-500">
                    Maximum attachment size:{" "}
                    {(MAX_FOUND_ITEM_PHOTO_SIZE_BYTES / (1024 * 1024)).toFixed(0)} MB.
                    JPG, PNG, or WebP.
                  </p>
                  {selectedPhoto && (
                    <p className="mt-1 text-xs text-stone-600">
                      Selected: {selectedPhoto.name}
                    </p>
                  )}
                  {photoError && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {photoError}
                    </p>
                  )}
                  <label className="block text-xs font-bold uppercase text-stone-500 mt-3 mb-1">
                    Or use a public photo URL
                  </label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={reportForm.imageUrl}
                    onChange={(e) => {
                      setSelectedPhoto(null);
                      setReportForm({ ...reportForm, imageUrl: e.target.value });
                    }}
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                  />
                  <p className="mt-1 text-xs text-stone-500">
                    Uploaded photos can be viewed by anyone using the public board.
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("finder")}
                  className="px-4 py-2.5 rounded-xl border border-stone-300 text-sm font-bold text-stone-600 hover:bg-stone-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReport}
                  className="px-6 py-2.5 rounded-xl bg-[#7B1113] hover:bg-[#5e0c0e] disabled:opacity-50 text-white text-sm font-extrabold shadow-sm"
                >
                  {isSubmittingReport ? "Posting..." : "Post Found Item"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* TAB 4: DEDICATED MATH LAB (ALL LINEAR ALGEBRA LIVES HERE!)        */}
        {/* ----------------------------------------------------------------- */}
        {activeTab === "mathlab" && (
          <div className="space-y-6">
            {/* Dark Academic Banner */}
            <div className="bg-[#1F191A] text-white rounded-3xl p-6 sm:p-8 border-b-4 border-[#D4AF37] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#D4AF37] mb-2">
                  <FlaskConical className="w-4 h-4" />
                  Linear Algebra with Software Simulation • Under the Hood
                </span>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                  Clook Linear Algebra Math Lab
                </h2>
                <p className="text-sm text-stone-300 mt-1.5 max-w-2xl">
                  All vectors, matrices, rarity weights, and Cosine Similarity formulas are
                  isolated here for grading and transparency—keeping the main student app
                  clean and easy to use.
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5 shrink-0">
                <button
                  onClick={() => setIsMatrixModalOpen(true)}
                  className="px-4 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#c59f2c] text-[#1F191A] font-extrabold text-xs sm:text-sm inline-flex items-center gap-2"
                >
                  <Grid3X3 className="w-4 h-4" />
                  Open Matrix Inspector ({unclaimedCount} × {VECTOR_DIMENSION})
                </button>
                <button
                  onClick={handleLoadDefenseSample}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs sm:text-sm"
                >
                  Load Defense Test Query
                </button>
              </div>
            </div>

            {/* Formulas & Controls Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="bg-white rounded-3xl border border-stone-200 p-5 space-y-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#7B1113]">
                  1. Vector Space &amp; Matrix Scoring
                </div>
                <div className="font-mono text-sm font-bold text-stone-900 bg-[#FAF8F5] px-3 py-2 rounded-xl border border-stone-200">
                  s = F̂ · q̂
                </div>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Every item is encoded in <strong>{VECTOR_DIMENSION} dimensions</strong>{" "}
                  (Type, Color, Marks, Location, Brand). All {unclaimedCount} unclaimed items
                  form Matrix <strong>F</strong>, row-normalized to <strong>F̂</strong> and
                  multiplied by <strong>q̂</strong> using manual JavaScript loops.
                </p>
              </div>

              <div className="bg-white rounded-3xl border border-stone-200 p-5 space-y-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#7B1113]">
                  2. Dynamic IDF Rarity Weighting
                </div>
                <div className="font-mono text-xs sm:text-sm font-bold text-stone-900 bg-[#FAF8F5] px-3 py-2 rounded-xl border border-stone-200">
                  wⱼ = ln((N + 1) / (nⱼ + 1)) + 1
                </div>
                <p className="text-xs text-stone-600 leading-relaxed">
                  With <strong>N = {rarityStats.N}</strong> active items, rarer clues receive
                  higher weights. Weighted similarity uses{" "}
                  <code className="font-mono font-bold">
                    Σ(wⱼqⱼfⱼ) / (√Σ(wⱼqⱼ²)·√Σ(wⱼfⱼ²))
                  </code>
                  .
                </p>
              </div>

              <div className="bg-white rounded-3xl border border-stone-200 p-5 space-y-3">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#7B1113] flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  3. Active Math Mode
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setScoringMode("basic")}
                    className={`py-2 px-3 rounded-xl text-xs font-extrabold border ${
                      scoringMode === "basic"
                        ? "bg-[#7B1113] text-white border-[#7B1113]"
                        : "bg-stone-50 text-stone-700 border-stone-200"
                    }`}
                  >
                    Basic (Unweighted)
                  </button>
                  <button
                    onClick={() => setScoringMode("weighted")}
                    className={`py-2 px-3 rounded-xl text-xs font-extrabold border ${
                      scoringMode === "weighted"
                        ? "bg-[#7B1113] text-white border-[#7B1113]"
                        : "bg-stone-50 text-stone-700 border-stone-200"
                    }`}
                  >
                    Weighted (IDF)
                  </button>
                </div>
                <div className="text-[11px] font-mono bg-stone-900 text-[#F3D77A] p-2.5 rounded-xl break-all">
                  q = {formatVector(mathLabQuery || liveQueryVector)}
                </div>
              </div>
            </div>

            {/* Live Computations Table */}
            <div className="bg-white rounded-3xl border border-stone-200 overflow-hidden shadow-xs">
              <div className="px-6 py-4 bg-stone-50 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-[#1F191A]">
                    Live Vector Computation Results ({scoringMode === "weighted" ? "IDF Weighted" : "Basic Cosine"})
                  </h3>
                  <p className="text-xs text-stone-500">
                    Click &ldquo;View Full Proof&rdquo; on any row to inspect the complete
                    dot product, norms, and copyable exam breakdown.
                  </p>
                </div>
              </div>

              {!mathLabQuery ? (
                <div className="p-10 text-center space-y-3">
                  <p className="text-sm text-stone-600">
                    No active query vector yet. Select clues on the{" "}
                    <strong>Find Item</strong> tab or click below to load the standard test
                    query.
                  </p>
                  <button
                    onClick={handleLoadDefenseSample}
                    className="px-5 py-2.5 rounded-xl bg-[#7B1113] hover:bg-[#5e0c0e] text-white text-xs font-extrabold"
                  >
                    Load Query: Tumbler + Black + Stickers + Main Library + Aquaflask
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="bg-stone-100 text-stone-600 font-bold uppercase">
                      <tr>
                        <th className="py-3 px-4 border-b">Rank</th>
                        <th className="py-3 px-4 border-b">Item Title</th>
                        <th className="py-3 px-3 border-b text-right">Dot Product</th>
                        <th className="py-3 px-3 border-b text-right">‖q‖ × ‖f‖</th>
                        <th className="py-3 px-3 border-b text-right">cos(θ)</th>
                        <th className="py-3 px-4 border-b text-right">Match %</th>
                        <th className="py-3 px-4 border-b text-right">Proof</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 font-mono">
                      {mathLabResults.map(({ item, mathResult }, idx) => (
                        <tr key={item.id} className="hover:bg-stone-50">
                          <td className="py-3 px-4 font-bold text-stone-400">#{idx + 1}</td>
                          <td className="py-3 px-4 font-sans font-bold text-stone-800">
                            {item.title}
                          </td>
                          <td className="py-3 px-3 text-right">
                            {mathResult.dotProduct.toFixed(4)}
                          </td>
                          <td className="py-3 px-3 text-right text-stone-500">
                            {mathResult.denominator.toFixed(4)}
                          </td>
                          <td className="py-3 px-3 text-right font-semibold">
                            {mathResult.score.toFixed(4)}
                          </td>
                          <td className="py-3 px-4 text-right font-extrabold text-[#7B1113]">
                            {mathResult.percentage.toFixed(1)}%
                          </td>
                          <td className="py-3 px-4 text-right font-sans">
                            <button
                              onClick={() =>
                                setMathModalData({
                                  isOpen: true,
                                  item,
                                  mathResult
                                })
                              }
                              className="px-3 py-1.5 rounded-lg bg-[#7B1113] hover:bg-[#5e0c0e] text-white text-xs font-bold"
                            >
                              View Full Proof
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* =================================================================== */}
      {/* FOOTER                                                              */}
      {/* =================================================================== */}
      <footer className="bg-white border-t border-stone-200 py-5 px-4 text-xs text-stone-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            <strong className="text-[#7B1113]">{BRAND.name}</strong> — {BRAND.tagline}
          </div>
          <div>
            Campus Lost &amp; Found • Group 4 • Privacy-Safe Demo (RA 10173)
          </div>
        </div>
      </footer>

      {/* =================================================================== */}
      {/* MODALS                                                              */}
      {/* =================================================================== */}
      <MathExplanationModal
        isOpen={mathModalData.isOpen}
        onClose={() => setMathModalData({ isOpen: false, item: null, mathResult: null })}
        item={mathModalData.item}
        queryVector={mathLabQuery || liveQueryVector}
        mathResult={mathModalData.mathResult}
      />

      <MatrixViewModal
        isOpen={isMatrixModalOpen}
        onClose={() => setIsMatrixModalOpen(false)}
        items={items}
        queryVector={mathLabQuery || liveQueryVector}
        scoringMode={scoringMode}
      />

      {/* Claim Details & Officer Verification Modal */}
      {claimModalItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F191A]/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl shadow-2xl border border-stone-200 w-full max-w-lg overflow-hidden">
            <div className="bg-[#7B1113] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-extrabold text-base">Claim Details</h3>
              <button
                onClick={() => setClaimModalItem(null)}
                className="p-1 rounded-lg hover:bg-white/15"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm text-stone-700">
              <div>
                <h4 className="font-extrabold text-lg text-[#1F191A]">
                  {claimModalItem.title}
                </h4>
                <p className="text-xs text-stone-500 mt-0.5">
                  {claimModalItem.brandDescription}
                </p>
              </div>

              <div className="bg-amber-50/90 border border-[#D4AF37]/50 rounded-2xl p-4 space-y-2 text-xs">
                <div>
                  <span className="font-bold text-[#7B1113] uppercase">
                    Where to Claim:
                  </span>
                  <div className="text-sm font-extrabold text-[#1F191A] mt-0.5">
                    {claimModalItem.claimLocation}
                  </div>
                </div>
                <div>
                  <strong>Spot Found:</strong> {claimModalItem.location}
                </div>
                <div>
                  <strong>Date Found:</strong> {claimModalItem.dateFound}
                </div>
                <div>
                  <strong>Visible Marks:</strong> {claimModalItem.marks}
                </div>
                <p className="pt-2 border-t border-amber-200 text-stone-600">
                  Bring your University ID and be ready to describe specific details of the
                  item to the officer on duty.
                </p>
              </div>

              {claimModalItem.claimedStatus ? (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  This item has already been returned to its owner.
                </div>
              ) : (
                <form
                  onSubmit={handleConfirmClaim}
                  className="bg-[#FAF8F5] border border-stone-200 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-stone-800">
                    <Lock className="w-3.5 h-3.5 text-[#7B1113]" />
                    Guard / Officer Action: Mark as Returned
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      placeholder="Enter Officer Passcode..."
                      value={passcodeInput}
                      onChange={(e) => {
                        setPasscodeInput(e.target.value);
                        setClaimError("");
                      }}
                      className="flex-1 px-3.5 py-2 rounded-xl border border-stone-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#7B1113]"
                    />
                    <button
                      type="submit"
                      disabled={isClaiming}
                      className="px-4 py-2 rounded-xl bg-[#7B1113] hover:bg-[#5e0c0e] disabled:opacity-50 text-white text-xs font-bold"
                    >
                      {isClaiming ? "Checking..." : "Confirm"}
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