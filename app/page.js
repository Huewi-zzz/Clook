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
  Package,
  Sparkles,
  Eye,
  X,
  Lock,
  FlaskConical,
  Grid3X3,
  SlidersHorizontal,
  ArrowRight,
  Plus
} from "lucide-react";

import {
  FEATURE_VOCABULARY,
  FEATURE_GROUPS,
  normalizeTagLabel,
  normalizeTagKey,
  buildActiveVocabulary,
  vectorizeItem,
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
import ClookLanding from "../components/ClookLanding";

const BRAND = {
  name: "Clook",
  tagline: "Every clue brings it back.",
  description:
    "Your campus lost-and-found companion. Tap quick clues or type exact details—any item, color, mark, location, or brand—and let Clook surface the closest matches around campus."
};

const GROUP_PLACEHOLDERS = {
  Type: "e.g., Keys, AirPods, Eyeglasses, Mini Fan...",
  Color: "e.g., Sage Green, Beige, Matte Pink...",
  Marks: "e.g., Kuromi keychain, Cracked screen...",
  Location: "e.g., Lagoon, East Wing, Room 405...",
  Brand: "e.g., Jisulife, Apple, Xiaomi, Tyeso..."
};

const EMPTY_GROUP_TAGS = { Type: [], Color: [], Marks: [], Location: [], Brand: [] };
const EMPTY_GROUP_INPUTS = { Type: "", Color: "", Marks: "", Location: "", Brand: "" };

const INITIAL_REPORT_FORM = {
  title: "",
  location: "",
  brandDescription: "",
  claimLocation: "Main Gate Guard House",
  dateFound: new Date().toISOString().split("T")[0],
  imageUrl: ""
};

function flattenGroupTags(groupObj) {
  const flat = [];
  const seen = {};
  for (let i = 0; i < FEATURE_GROUPS.length; i++) {
    const group = FEATURE_GROUPS[i];
    const list = groupObj[group] || [];
    for (let j = 0; j < list.length; j++) {
      const label = normalizeTagLabel(list[j]);
      const key = normalizeTagKey(label);
      if (key && !seen[key]) {
        flat.push({ label, group });
        seen[key] = true;
      }
    }
  }
  return flat;
}

export default function ClookPage() {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showLanding, setShowLanding] = useState(true);

  // Tabs: "finder" | "board" | "report" | "mathlab"
  const [activeTab, setActiveTab] = useState("finder");
  const [showClaimedItems, setShowClaimedItems] = useState(false);
  const [boardSearchText, setBoardSearchText] = useState("");
  const [scoringMode, setScoringMode] = useState("weighted");

  // FINDER: Custom + Quick-Pick Clue Tags across ALL 5 groups
  const [finderTagsByGroup, setFinderTagsByGroup] = useState(EMPTY_GROUP_TAGS);
  const [finderInputs, setFinderInputs] = useState(EMPTY_GROUP_INPUTS);
  const [activeQueryTags, setActiveQueryTags] = useState([]);
  const [emptyClueWarning, setEmptyClueWarning] = useState("");

  // REPORT FOUND: Custom + Quick-Pick Clue Tags + Photo Upload State
  const [reportForm, setReportForm] = useState(INITIAL_REPORT_FORM);
  const [reportTagsByGroup, setReportTagsByGroup] = useState(EMPTY_GROUP_TAGS);
  const [reportInputs, setReportInputs] = useState(EMPTY_GROUP_INPUTS);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportFeedback, setReportFeedback] = useState("");
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [photoError, setPhotoError] = useState("");
  const [photoInputKey, setPhotoInputKey] = useState(0);
  const [uploadingBoardPhotoFor, setUploadingBoardPhotoFor] = useState(null);
  const [boardPhotoFeedback, setBoardPhotoFeedback] = useState(null);

  // Modals State
  const [isMatrixModalOpen, setIsMatrixModalOpen] = useState(false);
  const [mathModalData, setMathModalData] = useState({
    isOpen: false,
    item: null,
    mathResult: null
  });
  const [claimModalItem, setClaimModalItem] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [claimError, setClaimError] = useState("");
  const [isClaiming, setIsClaiming] = useState(false);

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

  // Attach a photo to an existing board item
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

  const baseFeaturesByGroup = useMemo(() => {
    const grouped = { Type: [], Color: [], Marks: [], Location: [], Brand: [] };
    for (let i = 0; i < FEATURE_VOCABULARY.length; i++) {
      grouped[FEATURE_VOCABULARY[i].group].push(FEATURE_VOCABULARY[i]);
    }
    return grouped;
  }, []);

  const autocompleteByGroup = useMemo(() => {
    const vocab = buildActiveVocabulary(items, []);
    const grouped = { Type: [], Color: [], Marks: [], Location: [], Brand: [] };
    for (let i = 0; i < vocab.length; i++) {
      const f = vocab[i];
      if (grouped[f.group]) grouped[f.group].push(f.id);
    }
    return grouped;
  }, [items]);

  const liveFinderTags = useMemo(
    () => flattenGroupTags(finderTagsByGroup),
    [finderTagsByGroup]
  );
  const activeMathTags = useMemo(
    () => (activeQueryTags.length > 0 ? activeQueryTags : liveFinderTags),
    [activeQueryTags, liveFinderTags]
  );
  const activeVocabulary = useMemo(
    () => buildActiveVocabulary(items, activeMathTags),
    [items, activeMathTags]
  );
  const liveQueryVector = useMemo(
    () => vectorizeItem(activeMathTags, activeVocabulary),
    [activeMathTags, activeVocabulary]
  );
  const rarityStats = useMemo(
    () => computeRarityWeights(items, activeVocabulary),
    [items, activeVocabulary]
  );

  const toggleTagInGroup = (setter, group, rawLabel) => {
    const label = normalizeTagLabel(rawLabel);
    const key = normalizeTagKey(label);
    if (!key) return;
    setter((prev) => {
      const current = prev[group] || [];
      const exists = current.some((t) => normalizeTagKey(t) === key);
      return {
        ...prev,
        [group]: exists
          ? current.filter((t) => normalizeTagKey(t) !== key)
          : [...current, label]
      };
    });
  };

  const addCustomTagToGroup = (tagSetter, inputSetter, group, rawValue) => {
    const label = normalizeTagLabel(rawValue);
    const key = normalizeTagKey(label);
    if (!key) return;
    tagSetter((prev) => {
      const current = prev[group] || [];
      if (current.some((t) => normalizeTagKey(t) === key)) return prev;
      return { ...prev, [group]: [...current, label] };
    });
    inputSetter((prev) => ({ ...prev, [group]: "" }));
  };

  const removeTagFromGroup = (tagSetter, group, labelToRemove) => {
    const key = normalizeTagKey(labelToRemove);
    tagSetter((prev) => ({
      ...prev,
      [group]: (prev[group] || []).filter((t) => normalizeTagKey(t) !== key)
    }));
  };

  const handleFindMatches = (e) => {
    e.preventDefault();
    const mergedByGroup = { ...finderTagsByGroup };
    let hadDraftText = false;

    for (let i = 0; i < FEATURE_GROUPS.length; i++) {
      const group = FEATURE_GROUPS[i];
      const typed = normalizeTagLabel(finderInputs[group] || "");
      if (typed) {
        hadDraftText = true;
        const current = mergedByGroup[group] || [];
        if (!current.some((t) => normalizeTagKey(t) === normalizeTagKey(typed))) {
          mergedByGroup[group] = [...current, typed];
        }
      }
    }

    if (hadDraftText) {
      setFinderTagsByGroup(mergedByGroup);
      setFinderInputs(EMPTY_GROUP_INPUTS);
    }

    const finalTags = flattenGroupTags(mergedByGroup);
    if (finalTags.length === 0) {
      setEmptyClueWarning(
        "Tap a suggestion or type at least one clue (like item type, color, or location) to search."
      );
      setActiveQueryTags([]);
      return;
    }

    setEmptyClueWarning("");
    setActiveQueryTags(finalTags);
  };

  const handleResetClues = () => {
    setFinderTagsByGroup(EMPTY_GROUP_TAGS);
    setFinderInputs(EMPTY_GROUP_INPUTS);
    setActiveQueryTags([]);
    setEmptyClueWarning("");
  };

  const handleLoadDefenseSample = () => {
    const sampleByGroup = {
      Type: ["Tumbler"],
      Color: ["Black"],
      Marks: ["Stickers"],
      Location: ["Main Library"],
      Brand: ["Aquaflask"]
    };
    setFinderTagsByGroup(sampleByGroup);
    setFinderInputs(EMPTY_GROUP_INPUTS);
    setActiveQueryTags(flattenGroupTags(sampleByGroup));
    setEmptyClueWarning("");
  };

  const visiblePool = useMemo(
    () => items.filter((item) => (showClaimedItems ? true : !item.claimedStatus)),
    [items, showClaimedItems]
  );

  const finderResults = useMemo(() => {
    if (activeQueryTags.length === 0) {
      return [...visiblePool]
        .sort((a, b) => new Date(b.dateFound) - new Date(a.dateFound))
        .map((item) => ({ item, mathResult: null }));
    }
    const { scoredItems } = scoreAllItems(visiblePool, activeQueryTags, {
      mode: scoringMode,
      corpusItems: items
    });
    return [...scoredItems].sort((a, b) => {
      if (b.mathResult.score !== a.mathResult.score) {
        return b.mathResult.score - a.mathResult.score;
      }
      return new Date(b.item.dateFound) - new Date(a.item.dateFound);
    });
  }, [visiblePool, activeQueryTags, scoringMode, items]);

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
        item.brandDescription,
        ...(item.attributes || [])
      ]
        .join(" ")
        .toLowerCase();
      return blob.includes(qText);
    });
  }, [visiblePool, boardSearchText]);

  const mathLabResults = useMemo(() => {
    if (activeMathTags.length === 0) return [];
    const unclaimed = items.filter((i) => !i.claimedStatus);
    const { scoredItems } = scoreAllItems(unclaimed, activeMathTags, {
      mode: scoringMode,
      corpusItems: items
    });
    return [...scoredItems].sort((a, b) => {
      if (b.mathResult.score !== a.mathResult.score) {
        return b.mathResult.score - a.mathResult.score;
      }
      return new Date(b.item.dateFound) - new Date(a.item.dateFound);
    });
  }, [items, activeMathTags, scoringMode]);

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingReport) return;

    const mergedReportTags = { ...reportTagsByGroup };
    for (let i = 0; i < FEATURE_GROUPS.length; i++) {
      const group = FEATURE_GROUPS[i];
      const typed = normalizeTagLabel(reportInputs[group] || "");
      if (typed) {
        const current = mergedReportTags[group] || [];
        if (!current.some((t) => normalizeTagKey(t) === normalizeTagKey(typed))) {
          mergedReportTags[group] = [...current, typed];
        }
      }
    }

    const flatTags = flattenGroupTags(mergedReportTags);
    if (!reportForm.title.trim() || !reportForm.location.trim()) {
      setReportFeedback("Please enter both the Item Title and Exact Spot Found.");
      return;
    }
    if (flatTags.length === 0) {
      setReportFeedback(
        "Please add at least one clue tag (such as Type, Color, or Location) so owners can match this item."
      );
      return;
    }

    if (selectedPhoto && !isSupabaseConfigured) {
      setReportFeedback("Photo uploads require Supabase to be configured.");
      return;
    }

    setIsSubmittingReport(true);
    setReportFeedback("");

    const attributes = flatTags.map((t) => t.label);
    const tagGroups = {};
    for (let i = 0; i < flatTags.length; i++) {
      tagGroups[normalizeTagKey(flatTags[i].label)] = flatTags[i].group;
    }

    const primaryType = (mergedReportTags.Type || [])[0] || "Item";
    const primaryColor = (mergedReportTags.Color || []).join(", ") || "Unspecified";
    const primaryBrand = (mergedReportTags.Brand || []).join(", ") || "Generic";
    const primaryMarks = (mergedReportTags.Marks || []).join(", ") || "None";
    const primaryLocCat = (mergedReportTags.Location || [])[0] || "Campus";
    const nextVocab = buildActiveVocabulary(items, flatTags);

    const newItemPayload = {
      id: `item-${Date.now()}`,
      title: reportForm.title.trim(),
      type: primaryType,
      color: primaryColor,
      brand: primaryBrand,
      marks: primaryMarks,
      location: reportForm.location.trim(),
      locationCategory: primaryLocCat,
      brandDescription:
        reportForm.brandDescription.trim() ||
        `${primaryColor} ${primaryType} (${primaryBrand}) reported on Clook.`,
      dateFound: reportForm.dateFound || new Date().toISOString().split("T")[0],
      claimLocation: reportForm.claimLocation.trim() || "Main Gate Guard House",
      imageUrl: reportForm.imageUrl.trim(),
      claimedStatus: false,
      attributes,
      tagGroups,
      vector: vectorizeItem(attributes, nextVocab)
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
      setReportTagsByGroup(EMPTY_GROUP_TAGS);
      setReportInputs(EMPTY_GROUP_INPUTS);
      setSelectedPhoto(null);
      setPhotoError("");
      setPhotoInputKey((k) => k + 1);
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
        body: JSON.stringify({
          itemId: claimModalItem.id,
          passcode: passcodeInput.trim()
    })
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
    if (t.includes("tumbler") || t.includes("bottle") || t.includes("flask"))
      return <GlassWater className="w-7 h-7 text-[#FF7A59]" />;
    if (t.includes("umbrella") || t.includes("payong"))
      return <Umbrella className="w-7 h-7 text-[#FF7A59]" />;
    if (t.includes("calc"))
      return <Calculator className="w-7 h-7 text-[#FF7A59]" />;
    if (
      t.includes("electronic") ||
      t.includes("fan") ||
      t.includes("earbud") ||
      t.includes("phone") ||
      t.includes("powerbank")
    )
      return <Laptop className="w-7 h-7 text-[#FF7A59]" />;
    if (t.includes("bag") || t.includes("pouch"))
      return <ShoppingBag className="w-7 h-7 text-[#FF7A59]" />;
    if (t.includes("id") || t.includes("wallet") || t.includes("pitaka"))
      return <Wallet className="w-7 h-7 text-[#FF7A59]" />;
    return <Package className="w-7 h-7 text-[#FF7A59]" />;
  };

  const renderFriendlyMatchBadge = (mathResult) => {
    if (!mathResult) return null;
    if (mathResult.dotProduct === 0 || mathResult.percentage === 0) {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#2D204E] text-[#B6B0D2] border border-[rgba(123,140,222,0.22)]">
          No matching clues
        </span>
      );
    }
    if (mathResult.percentage >= 75) {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-500/15 text-emerald-300 border border-emerald-400/35">
          <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
          {mathResult.percentage.toFixed(1)}% Likely Match
        </span>
      );
    }
    if (mathResult.percentage >= 45) {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-[#F3D77A] border border-[#D4AF37]/40">
          {mathResult.percentage.toFixed(1)}% Partial Match
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#2D204E] text-[#C8C3E0] border border-[rgba(123,140,222,0.22)]">
        {mathResult.percentage.toFixed(1)}% Low Match
      </span>
    );
  };

  // Dark-Theme + Mobile-Friendly Custom Tag & Quick-Pick Editor
  const renderClueGroupEditor = (
    groupName,
    selectedMap,
    inputMap,
    setTagMap,
    setInputMap,
    idPrefix
  ) => {
    const selectedList = selectedMap[groupName] || [];
    const basePresets = baseFeaturesByGroup[groupName] || [];
    const baseKeys = new Set(basePresets.map((b) => normalizeTagKey(b.id)));
    const customSelected = selectedList.filter(
      (tag) => !baseKeys.has(normalizeTagKey(tag))
    );
    const datalistId = `${idPrefix}-datalist-${groupName.toLowerCase()}`;

    return (
      <div
        key={groupName}
        className="bg-[#160F29] border border-[rgba(123,140,222,0.22)] rounded-2xl p-3.5 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#FF7A59]">
            {groupName}
          </span>
          {selectedList.length > 0 && (
            <span className="text-[11px] font-bold text-[#B6B0D2]">
              {selectedList.length} selected
            </span>
          )}
        </div>

        <div className="flex gap-1.5">
          <input
            type="text"
            list={datalistId}
            value={inputMap[groupName] || ""}
            onChange={(e) => {
              setEmptyClueWarning("");
              setInputMap((prev) => ({ ...prev, [groupName]: e.target.value }));
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustomTagToGroup(
                  setTagMap,
                  setInputMap,
                  groupName,
                  inputMap[groupName]
                );
              }
            }}
            placeholder={GROUP_PLACEHOLDERS[groupName]}
            className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[rgba(123,140,222,0.3)] bg-[#23183F] text-base sm:text-xs text-[#F8F7FF] placeholder:text-[#8E87B0] focus:outline-none focus:ring-2 focus:ring-[#FF7A59]"
          />
          <button
            type="button"
            onClick={() =>
              addCustomTagToGroup(
                setTagMap,
                setInputMap,
                groupName,
                inputMap[groupName]
              )
            }
            className="px-3 py-2 rounded-xl bg-[#2D204E] hover:bg-gradient-to-r hover:from-[#FF5275] hover:to-[#FF7A59] border border-[rgba(123,140,222,0.3)] text-xs font-extrabold text-[#F8F7FF] transition-all inline-flex items-center gap-1 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
          <datalist id={datalistId}>
            {(autocompleteByGroup[groupName] || []).map((option) => (
              <option key={option} value={option} />
            ))}
          </datalist>
        </div>

        {customSelected.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {customSelected.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-gradient-to-r from-[#FF5275] to-[#FF7A59] text-white shadow-xs"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => removeTagFromGroup(setTagMap, groupName, tag)}
                  className="hover:bg-white/20 rounded-full p-0.5"
                  aria-label={`Remove ${tag}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          {basePresets.map((feat) => {
            const active = selectedList.some(
              (t) => normalizeTagKey(t) === normalizeTagKey(feat.id)
            );
            return (
              <button
                key={feat.id}
                type="button"
                onClick={() => {
                  setEmptyClueWarning("");
                  toggleTagInGroup(setTagMap, groupName, feat.id);
                }}
                className={`px-2.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                  active
                    ? "bg-gradient-to-r from-[#FF5275] to-[#FF7A59] text-white border-[#FF7A59] shadow-xs"
                    : "bg-[#23183F] text-[#E4E1F5] border-[rgba(123,140,222,0.22)] clook-hover-glow hover:bg-[#2D204E]"
                }`}
              >
                {active ? "✓ " : ""}
                {feat.id}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const unclaimedCount = items.filter((i) => !i.claimedStatus).length;

  if (showLanding) {
    return (
      <ClookLanding
        onLaunchMatcher={() => {
          setActiveTab("finder");
          setShowLanding(false);
        }}
        onOpenMathLab={() => {
          setActiveTab("mathlab");
          setShowLanding(false);
        }}
        onOpenFoundBoard={() => {
          setActiveTab("board");
          setShowLanding(false);
        }}
        onOpenReportFound={() => {
          setActiveTab("report");
          setShowLanding(false);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#160F29] text-[#F8F7FF] flex flex-col overflow-x-hidden pb-20 md:pb-0">
      {/* TOP NAVIGATION BAR */}
      <header className="sticky top-0 z-30 bg-[#160F29]/95 backdrop-blur-md border-b border-[rgba(123,140,222,0.22)] shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-3 gap-3">
            <button
              onClick={() => {
                setActiveTab("finder");
                setShowLanding(true);
              }}
              className="flex items-center gap-2.5 sm:gap-3 text-left group min-w-0"
              aria-label="Return to Clook home"
            >
              <img
                src="/logo.webp"
                alt="Clook"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl object-cover border border-[rgba(123,140,222,0.35)] shadow-sm group-hover:scale-105 transition-transform shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-lg sm:text-xl font-black tracking-tight text-[#FF7A59]">
                    {BRAND.name}
                  </span>
                  <span className="hidden sm:inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#2D204E] text-[#F3D77A] border border-[#D4AF37]/40">
                    Campus Lost &amp; Found
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-[#B6B0D2] truncate">
                  {BRAND.tagline}
                </p>
              </div>
            </button>

            {/* Mobile Quick Counter Pill */}
            <div className="md:hidden shrink-0">
              <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-[#2D204E] text-[#F3D77A] border border-[#D4AF37]/40">
                {unclaimedCount} Found
              </span>
            </div>

            {/* Desktop Navigation Pills */}
            <nav className="hidden md:flex items-center gap-1.5">
              <button
                onClick={() => setActiveTab("finder")}
                className={`px-3.5 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === "finder"
                    ? "bg-gradient-to-r from-[#FF5275] to-[#FF7A59] text-white shadow-sm"
                    : "text-[#C8C3E0] hover:bg-[#2D204E]"
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                Find Item
              </button>
              <button
                onClick={() => setActiveTab("board")}
                className={`px-3.5 py-2 rounded-xl text-sm font-bold transition-all ${
                  activeTab === "board"
                    ? "bg-gradient-to-r from-[#FF5275] to-[#FF7A59] text-white shadow-sm"
                    : "text-[#C8C3E0] hover:bg-[#2D204E]"
                }`}
              >
                Found Board ({unclaimedCount})
              </button>
              <button
                onClick={() => setActiveTab("report")}
                className={`px-3.5 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === "report"
                    ? "bg-gradient-to-r from-[#FF5275] to-[#FF7A59] text-white shadow-sm"
                    : "text-[#C8C3E0] hover:bg-[#2D204E]"
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Report Found
              </button>
              <div className="h-5 w-px bg-[rgba(123,140,222,0.28)] mx-1" />
              <button
                onClick={() => setActiveTab("mathlab")}
                className={`px-3.5 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-1.5 border ${
                  activeTab === "mathlab"
                    ? "bg-[#2D204E] text-[#F3D77A] border-[#D4AF37] shadow-sm"
                    : "bg-[#23183F] text-[#F3D77A] border-[#D4AF37]/40 hover:bg-[#2D204E]"
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5" />
                Math Lab
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      {activeTab !== "mathlab" && (
        <section className="bg-gradient-to-br from-[#23183F] via-[#1B1233] to-[#160F29] text-[#F8F7FF] border-b border-[rgba(123,140,222,0.22)] relative overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10 relative z-10">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="flex-1 min-w-0 max-w-xl">
                <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-[#F3D77A] bg-[#2D204E]/80 px-3 py-1 rounded-full border border-[#D4AF37]/30 mb-3">
                  <Sparkles className="w-3.5 h-3.5" />
                  {BRAND.tagline}
                </span>
                <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
                  Lost something on campus?
                  <span className="block text-[#F3D77A]">
                    Describe it in your own words.
                  </span>
                </h1>
                <p className="text-xs sm:text-base text-[#C8C3E0] mt-2.5 leading-relaxed">
                  {BRAND.description}
                </p>

                <div className="flex flex-wrap items-center gap-3 mt-5">
                  <button
                    onClick={() => setActiveTab("report")}
                    className="w-full sm:w-auto justify-center bg-gradient-to-r from-[#FF5275] to-[#FF7A59] hover:opacity-95 text-white font-extrabold text-sm px-5 py-3 rounded-2xl shadow-md transition-all flex items-center gap-2"
                  >
                    Found an Item? Post It
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <div className="hidden sm:inline-flex items-center gap-2 bg-[#23183F] border border-[rgba(123,140,222,0.25)] rounded-2xl px-4 py-2.5">
                    <span className="text-[11px] uppercase tracking-wider text-[#B6B0D2]">
                      Waiting to Claim:
                    </span>
                    <span className="text-sm font-black text-[#F3D77A]">
                      {unclaimedCount} items
                    </span>
                  </div>
                </div>
              </div>

              {/* Mascot Illustration on Desktop */}
              <div className="relative hidden lg:flex items-center justify-end w-[300px] xl:w-[340px] shrink-0">
                <div
                  aria-hidden="true"
                  className="clook-aura pointer-events-none absolute right-4 h-56 w-56 rounded-full bg-gradient-to-tr from-[#7C5CFA]/35 via-[#FF5275]/25 to-[#FF7A59]/20 blur-2xl"
                />
                <img
                  src="/clook-hero-callout.webp"
                  alt={
                    activeTab === "finder"
                      ? "Clook mascot with Tumbler, Aquaflask, Main Library, and Stickers clues"
                      : "Clook campus lost-and-found mascot"
                  }
                  className="clook-float relative z-10 w-full max-w-[340px] h-auto rounded-2xl object-contain mix-blend-lighten drop-shadow-[0_18px_36px_rgba(0,0,0,0.45)]"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* MAIN CONTENT */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* TAB 1: FIND ITEM */}
        {activeTab === "finder" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-start">
            <aside className="lg:col-span-5 xl:col-span-4 bg-[#23183F] rounded-3xl shadow-sm border border-[rgba(123,140,222,0.22)] overflow-hidden lg:sticky lg:top-24">
              <div className="px-5 py-4 border-b border-[rgba(123,140,222,0.18)] flex items-center justify-between bg-[#1B1233]/70">
                <div>
                  <h2 className="text-base font-extrabold text-[#F8F7FF]">
                    Describe Your Lost Item
                  </h2>
                  <p className="text-xs text-[#B6B0D2] mt-0.5">
                    Type any exact tag or tap quick clues below
                  </p>
                </div>
                {liveFinderTags.length > 0 && (
                  <button
                    type="button"
                    onClick={handleResetClues}
                    className="text-xs font-bold text-[#FF7A59] hover:underline inline-flex items-center gap-1 shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Clear
                  </button>
                )}
              </div>

              <form onSubmit={handleFindMatches} className="p-4 sm:p-5 space-y-4">
                <div className="bg-[#160F29] p-1.5 rounded-2xl border border-[rgba(123,140,222,0.22)]">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setScoringMode("weighted")}
                      className={`py-2 px-2.5 rounded-xl text-xs font-extrabold transition-all ${
                        scoringMode === "weighted"
                          ? "bg-gradient-to-r from-[#FF5275] to-[#FF7A59] text-white shadow-xs"
                          : "text-[#C8C3E0] hover:bg-[#23183F]"
                      }`}
                    >
                      Smart Rarity
                    </button>
                    <button
                      type="button"
                      onClick={() => setScoringMode("basic")}
                      className={`py-2 px-2.5 rounded-xl text-xs font-extrabold transition-all ${
                        scoringMode === "basic"
                          ? "bg-gradient-to-r from-[#FF5275] to-[#FF7A59] text-white shadow-xs"
                          : "text-[#C8C3E0] hover:bg-[#23183F]"
                      }`}
                    >
                      Standard Match
                    </button>
                  </div>
                  <p className="text-[11px] text-[#B6B0D2] px-2 pt-1.5 pb-0.5">
                    {scoringMode === "weighted"
                      ? "Gives more weight to unique clues like brand, stickers, or custom tags."
                      : "Treats every selected clue with equal importance."}
                  </p>
                </div>

                <div className="space-y-3 lg:max-h-[52vh] lg:overflow-y-auto lg:pr-1">
                  {FEATURE_GROUPS.map((groupName) =>
                    renderClueGroupEditor(
                      groupName,
                      finderTagsByGroup,
                      finderInputs,
                      setFinderTagsByGroup,
                      setFinderInputs,
                      "finder"
                    )
                  )}
                </div>

                {emptyClueWarning && (
                  <div className="p-3 rounded-2xl bg-red-500/15 border border-red-400/35 text-red-200 text-xs font-semibold flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-300" />
                    <span>{emptyClueWarning}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#FF5275] to-[#FF7A59] hover:opacity-95 text-white font-extrabold text-sm shadow-md transition-all flex items-center justify-center gap-2"
                >
                  <Search className="w-4 h-4 text-[#F3D77A]" />
                  Find Matching Items
                  {liveFinderTags.length > 0 && (
                    <span className="bg-black/20 text-xs px-2 py-0.5 rounded-full">
                      {liveFinderTags.length}
                    </span>
                  )}
                </button>
              </form>
            </aside>

            <section className="lg:col-span-7 xl:col-span-8 space-y-4">
              {activeQueryTags.length > 0 ? (
                <div className="bg-[#23183F] border-2 border-[#D4AF37] rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-xs">
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#FF7A59] flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#D4AF37] shrink-0" />
                      Closest Matches Ranked for You
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {activeQueryTags.map((tag) => (
                        <span
                          key={`${tag.group}-${tag.label}`}
                          className="text-xs font-semibold bg-[#2D204E] text-[#F3D77A] px-2.5 py-0.5 rounded-full border border-[#D4AF37]/40"
                        >
                          {tag.label}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setActiveTab("mathlab")}
                      className="flex-1 sm:flex-none justify-center px-3 py-2 rounded-xl bg-[#2D204E] hover:bg-[#3A2B63] text-xs font-bold text-[#F8F7FF] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <FlaskConical className="w-3.5 h-3.5 text-[#FF7A59]" />
                      See Math
                    </button>
                    <button
                      onClick={handleResetClues}
                      className="flex-1 sm:flex-none px-3 py-2 rounded-xl border border-[rgba(123,140,222,0.3)] hover:bg-[#1B1233] text-xs font-bold text-[#C8C3E0] transition-colors"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-[#23183F] border border-[rgba(123,140,222,0.22)] rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-extrabold text-[#F8F7FF]">
                      Recently Turned-In Campus Items
                    </h3>
                    <p className="text-xs text-[#B6B0D2]">
                      Showing {finderResults.length} item(s). Add clues to rank the best matches.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#C8C3E0] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showClaimedItems}
                      onChange={(e) => setShowClaimedItems(e.target.checked)}
                      className="w-4 h-4 accent-[#FF7A59] rounded"
                    />
                    Show claimed
                  </label>
                </div>
              )}

              {isLoading ? (
                <div className="bg-[#23183F] rounded-3xl border border-[rgba(123,140,222,0.22)] p-12 text-center text-[#B6B0D2] text-sm">
                  Loading campus items...
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {finderResults.map(({ item, mathResult }) => (
                    <article
                      key={item.id}
                      className={`bg-[#23183F] rounded-3xl border transition-all overflow-hidden ${
                        item.claimedStatus
                          ? "border-[rgba(123,140,222,0.2)] opacity-70"
                          : mathResult && mathResult.percentage >= 75
                          ? "border-emerald-400/60 shadow-md"
                          : "border-[rgba(123,140,222,0.22)] clook-hover-glow shadow-xs"
                      }`}
                    >
                      <div className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4">
                        <div className="w-full sm:w-24 h-20 sm:h-24 rounded-2xl bg-[#160F29] border border-[rgba(123,140,222,0.25)] flex items-center justify-center shrink-0 overflow-hidden">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="flex sm:flex-col items-center gap-2 sm:gap-1 px-3">
                              {renderItemIcon(item.type)}
                              <span className="text-[11px] sm:text-[10px] font-bold uppercase text-[#B6B0D2] truncate max-w-[140px] sm:max-w-[80px]">
                                {item.type}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0 space-y-2.5">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="text-base font-extrabold text-[#F8F7FF] break-words">
                                  {item.title}
                                </h4>
                                {item.claimedStatus && (
                                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#2D204E] text-[#C8C3E0]">
                                    Returned
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#B6B0D2] mt-0.5">
                                {item.brandDescription}
                              </p>
                            </div>
                            {renderFriendlyMatchBadge(mathResult)}
                          </div>

                          {mathResult && mathResult.matchedFeatures.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[11px] font-bold text-emerald-300">
                                Matching clues:
                              </span>
                              {mathResult.matchedFeatures.map((m) => (
                                <span
                                  key={m.id}
                                  className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-400/30"
                                >
                                  ✓ {m.id}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[#C8C3E0]">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <MapPin className="w-3.5 h-3.5 text-[#FF7A59] shrink-0" />
                              <span className="truncate">
                                <strong>Found:</strong> {item.location}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 min-w-0">
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <span className="truncate">
                                <strong>Claim at:</strong> {item.claimLocation}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Tag className="w-3.5 h-3.5 text-[#F3D77A] shrink-0" />
                              <span className="truncate">
                                <strong>Brand:</strong> {item.brand || "Generic"} • {item.marks}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-[#8E87B0] shrink-0" />
                              <span>
                                <strong>Date:</strong> {item.dateFound}
                              </span>
                            </div>
                          </div>

                          <div className="pt-2.5 border-t border-[rgba(123,140,222,0.18)] flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-1">
                              {(item.attributes || []).slice(0, 6).map((attr) => (
                                <span
                                  key={attr}
                                  className="text-[10px] font-semibold bg-[#160F29] text-[#C8C3E0] px-2 py-0.5 rounded-full border border-[rgba(123,140,222,0.2)]"
                                >
                                  {attr}
                                </span>
                              ))}
                            </div>
                            <button
                              onClick={() => {
                                setClaimModalItem(item);
                                setPasscodeInput("");
                                setClaimError("");
                              }}
                              className="w-full sm:w-auto justify-center inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#160F29] hover:bg-[#2D204E] border border-[rgba(123,140,222,0.3)] text-xs font-bold text-[#F8F7FF] transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5 text-[#FF7A59]" />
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

        {/* TAB 2: CAMPUS FOUND BOARD */}
        {activeTab === "board" && (
          <div className="space-y-5">
            <div className="bg-[#23183F] rounded-3xl border border-[rgba(123,140,222,0.22)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#8E87B0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search anything (e.g. Aquaflask, keys, Jisulife, Library)..."
                  value={boardSearchText}
                  onChange={(e) => setBoardSearchText(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[rgba(123,140,222,0.25)] bg-[#160F29] text-[#F8F7FF] placeholder:text-[#8E87B0] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7A59]"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#C8C3E0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showClaimedItems}
                  onChange={(e) => setShowClaimedItems(e.target.checked)}
                  className="w-4 h-4 accent-[#FF7A59] rounded"
                />
                Include Claimed Items
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {boardItems.map((item) => (
                <article
                  key={item.id}
                  className={`bg-[#23183F] rounded-3xl border border-[rgba(123,140,222,0.22)] p-5 flex flex-col justify-between shadow-xs clook-hover-glow transition-all ${
                    item.claimedStatus ? "opacity-65" : ""
                  }`}
                >
                  <div className="space-y-3">
                    <div className="relative h-40 w-full rounded-2xl bg-gradient-to-br from-[#2D204E] to-[#1B1233] border border-[rgba(123,140,222,0.22)] overflow-hidden">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewImage({ url: item.imageUrl, title: item.title });
                          }}
                          title="Click to view full photo"
                          className="w-full h-44 object-contain bg-[#160F29] cursor-zoom-in hover:opacity-90 transition"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-1">
                          {renderItemIcon(item.type)}
                          <span className="text-[10px] font-bold uppercase text-[#C8C3E0]">
                            {item.type}
                          </span>
                        </div>
                      )}
                      <span className="absolute top-2 right-2 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#160F29]/90 text-[#C8C3E0]">
                        {item.dateFound}
                      </span>
                    </div>
                    {!item.imageUrl && (
                      <label className="flex w-fit items-center gap-1.5 text-xs font-semibold text-[#FF7A59] cursor-pointer hover:underline">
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
                          boardPhotoFeedback.isError ? "text-red-300" : "text-emerald-300"
                        }`}
                      >
                        {boardPhotoFeedback.message}
                      </p>
                    )}
                    <div>
                      <h4 className="font-extrabold text-base text-[#F8F7FF] leading-snug">
                        {item.title}
                      </h4>
                      <p className="text-xs text-[#B6B0D2] mt-1 line-clamp-2">
                        {item.brandDescription}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(item.attributes || []).slice(0, 5).map((attr) => (
                        <span
                          key={attr}
                          className="text-[10px] font-semibold bg-[#160F29] text-[#C8C3E0] px-2 py-0.5 rounded-full border border-[rgba(123,140,222,0.2)]"
                        >
                          {attr}
                        </span>
                      ))}
                    </div>
                    <div className="space-y-1 text-xs text-[#C8C3E0] pt-1">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#FF7A59] shrink-0" />
                        <span className="truncate">{item.location}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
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
                    className="mt-4 w-full py-2.5 rounded-xl bg-[#160F29] hover:bg-gradient-to-r hover:from-[#FF5275] hover:to-[#FF7A59] hover:text-white border border-[rgba(123,140,222,0.25)] text-xs font-bold text-[#F8F7FF] transition-all"
                  >
                    {item.claimedStatus ? "View Claim Record" : "View Claim Details"}
                  </button>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: REPORT FOUND ITEM */}
        {activeTab === "report" && (
          <div className="max-w-3xl mx-auto bg-[#23183F] rounded-3xl shadow-sm border border-[rgba(123,140,222,0.22)] overflow-hidden">
            <div className="bg-[#1B1233] px-5 sm:px-6 py-4 sm:py-5 border-b border-[rgba(123,140,222,0.22)] flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#FF7A59]">
                  Report a Found Item on Clook
                </h3>
                <p className="text-xs text-[#B6B0D2] mt-0.5">
                  Add exact custom tags for any item found on campus. Omit personal names or ID numbers (RA 10173).
                </p>
              </div>
              <button
                onClick={() => setActiveTab("finder")}
                className="text-xs font-bold text-[#B6B0D2] hover:text-[#FF7A59] shrink-0"
              >
                ← Back
              </button>
            </div>

            <form onSubmit={handleReportSubmit} className="p-5 sm:p-6 space-y-5">
              {reportFeedback === "SUCCESS" && (
                <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-sm font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-300" />
                  Thank you! Your found item is now live on Clook.
                </div>
              )}
              {reportFeedback && reportFeedback !== "SUCCESS" && (
                <div className="p-3.5 rounded-2xl bg-red-500/15 border border-red-400/35 text-red-200 text-sm font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 shrink-0 text-red-300" />
                  {reportFeedback}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-[#B6B0D2] mb-1">
                    Item Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Cream Jisulife Mini Fan with Keychain"
                    value={reportForm.title}
                    onChange={(e) => setReportForm({ ...reportForm, title: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-[rgba(123,140,222,0.3)] bg-[#160F29] text-[#F8F7FF] placeholder:text-[#8E87B0] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7A59]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-[#B6B0D2] mb-1">
                    Exact Spot Found *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Campus Lagoon Bench near Kiosk 2"
                    value={reportForm.location}
                    onChange={(e) => setReportForm({ ...reportForm, location: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-[rgba(123,140,222,0.3)] bg-[#160F29] text-[#F8F7FF] placeholder:text-[#8E87B0] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7A59]"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#F8F7FF]">
                    Item Clue Tags (Type Custom Tags or Tap Quick Options)
                  </div>
                  <p className="text-xs text-[#B6B0D2]">
                    These tags help owners find their item automatically when searching.
                  </p>
                </div>
                {FEATURE_GROUPS.map((groupName) =>
                  renderClueGroupEditor(
                    groupName,
                    reportTagsByGroup,
                    reportInputs,
                    setReportTagsByGroup,
                    setReportInputs,
                    "report"
                  )
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#B6B0D2] mb-1">
                    Turned Over At (Claim Desk)
                  </label>
                  <input
                    type="text"
                    value={reportForm.claimLocation}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, claimLocation: e.target.value })
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-[rgba(123,140,222,0.3)] bg-[#160F29] text-[#F8F7FF] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7A59]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#B6B0D2] mb-1">
                    Date Found
                  </label>
                  <input
                    type="date"
                    value={reportForm.dateFound}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, dateFound: e.target.value })
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-[rgba(123,140,222,0.3)] bg-[#160F29] text-[#F8F7FF] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7A59]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-[#B6B0D2] mb-1">
                    Short Public Description (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="General appearance (keep hidden verification details private)..."
                    value={reportForm.brandDescription}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, brandDescription: e.target.value })
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-[rgba(123,140,222,0.3)] bg-[#160F29] text-[#F8F7FF] placeholder:text-[#8E87B0] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7A59]"
                  />
                </div>

                {/* Photo Attachment & Public URL (Styled for Dark Theme + Mobile) */}
                <div className="sm:col-span-2 bg-[#160F29] border border-[rgba(123,140,222,0.22)] rounded-2xl p-4 space-y-2.5">
                  <label className="block text-xs font-bold uppercase text-[#FF7A59]">
                    Attach a Photo (Optional)
                  </label>
                  <input
                    key={photoInputKey}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[rgba(123,140,222,0.3)] bg-[#23183F] text-[#E4E1F5] text-base sm:text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[#2D204E] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-[#F8F7FF] focus:outline-none focus:ring-2 focus:ring-[#FF7A59]"
                  />
                  <p className="text-xs text-[#B6B0D2]">
                    Maximum attachment size:{" "}
                    {(MAX_FOUND_ITEM_PHOTO_SIZE_BYTES / (1024 * 1024)).toFixed(0)} MB.
                    JPG, PNG, or WebP.
                  </p>
                  {selectedPhoto && (
                    <p className="text-xs text-emerald-300 font-semibold">
                      Selected: {selectedPhoto.name}
                    </p>
                  )}
                  {photoError && (
                    <p role="alert" className="text-xs text-red-300 font-semibold">
                      {photoError}
                    </p>
                  )}

                  <label className="block text-xs font-bold uppercase text-[#B6B0D2] pt-2">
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
                    className="w-full px-4 py-2.5 rounded-xl border border-[rgba(123,140,222,0.3)] bg-[#23183F] text-[#F8F7FF] placeholder:text-[#8E87B0] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7A59]"
                  />
                  <p className="text-xs text-[#B6B0D2]">
                    Uploaded photos can be viewed by anyone using the public board. Cover any names or ID numbers before uploading (RA 10173).
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("finder")}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-[rgba(123,140,222,0.3)] text-sm font-bold text-[#C8C3E0] hover:bg-[#2D204E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReport}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FF5275] to-[#FF7A59] hover:opacity-95 disabled:opacity-50 text-white text-sm font-extrabold shadow-sm"
                >
                  {isSubmittingReport ? "Posting..." : "Post Found Item"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 4: DEDICATED MATH LAB */}
        {activeTab === "mathlab" && (
          <div className="space-y-5 sm:space-y-6">
            <div className="bg-gradient-to-br from-[#23183F] to-[#1B1233] text-white rounded-3xl p-5 sm:p-8 border border-[rgba(123,140,222,0.25)] border-b-4 border-b-[#D4AF37] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#F3D77A] mb-2">
                  <FlaskConical className="w-4 h-4 shrink-0" />
                  Linear Algebra with Software Simulation • Under the Hood
                </span>
                <h2 className="text-xl sm:text-3xl font-black tracking-tight">
                  Clook Linear Algebra Math Lab
                </h2>
                <p className="text-xs sm:text-sm text-[#C8C3E0] mt-1.5 max-w-2xl">
                  All vectors, dynamic matrices, rarity weights, and Cosine Similarity proofs live here so the main student experience stays clean and approachable.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
                <button
                  onClick={() => setIsMatrixModalOpen(true)}
                  className="w-full sm:w-auto justify-center px-4 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#c59f2c] text-[#160F29] font-extrabold text-xs sm:text-sm inline-flex items-center gap-2"
                >
                  <Grid3X3 className="w-4 h-4" />
                  Matrix Inspector ({unclaimedCount} × {activeVocabulary.length})
                </button>
                <button
                  onClick={handleLoadDefenseSample}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#2D204E] hover:bg-[#3A2B63] border border-[rgba(123,140,222,0.3)] text-white font-bold text-xs sm:text-sm"
                >
                  Load Defense Test Query
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
              <div className="bg-[#23183F] rounded-3xl border border-[rgba(123,140,222,0.22)] p-5 space-y-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#FF7A59]">
                  1. Dynamic Vector Space (ℝ^{activeVocabulary.length})
                </div>
                <div className="font-mono text-sm font-bold text-[#F8F7FF] bg-[#160F29] px-3 py-2 rounded-xl border border-[rgba(123,140,222,0.22)]">
                  s = F̂ · q̂
                </div>
                <p className="text-xs text-[#C8C3E0] leading-relaxed">
                  Starts with 26 base features and dynamically appends custom user tags (currently{" "}
                  <strong>{Math.max(0, activeVocabulary.length - 26)} custom</strong> dimensions). All{" "}
                  {unclaimedCount} items are scored in one matrix-vector product.
                </p>
              </div>

              <div className="bg-[#23183F] rounded-3xl border border-[rgba(123,140,222,0.22)] p-5 space-y-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#FF7A59]">
                  2. Dynamic IDF Rarity Weighting
                </div>
                <div className="font-mono text-xs sm:text-sm font-bold text-[#F8F7FF] bg-[#160F29] px-3 py-2 rounded-xl border border-[rgba(123,140,222,0.22)]">
                  wⱼ = ln((N + 1) / (nⱼ + 1)) + 1
                </div>
                <p className="text-xs text-[#C8C3E0] leading-relaxed">
                  With <strong>N = {rarityStats.N}</strong> unclaimed items, rare clues and custom tags earn higher weights via{" "}
                  <code className="font-mono font-bold text-[#F3D77A]">
                    Σ(wⱼqⱼfⱼ) / (√Σ(wⱼqⱼ²)·√Σ(wⱼfⱼ²))
                  </code>
                  .
                </p>
              </div>

              <div className="bg-[#23183F] rounded-3xl border border-[rgba(123,140,222,0.22)] p-5 space-y-3">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#FF7A59] flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  3. Active Math Mode
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setScoringMode("basic")}
                    className={`py-2 px-3 rounded-xl text-xs font-extrabold border ${
                      scoringMode === "basic"
                        ? "bg-gradient-to-r from-[#FF5275] to-[#FF7A59] text-white border-[#FF7A59]"
                        : "bg-[#1B1233] text-[#E4E1F5] border-[rgba(123,140,222,0.22)]"
                    }`}
                  >
                    Basic (Unweighted)
                  </button>
                  <button
                    onClick={() => setScoringMode("weighted")}
                    className={`py-2 px-3 rounded-xl text-xs font-extrabold border ${
                      scoringMode === "weighted"
                        ? "bg-gradient-to-r from-[#FF5275] to-[#FF7A59] text-white border-[#FF7A59]"
                        : "bg-[#1B1233] text-[#E4E1F5] border-[rgba(123,140,222,0.22)]"
                    }`}
                  >
                    Weighted (IDF)
                  </button>
                </div>
                <div className="text-[11px] font-mono bg-[#160F29] text-[#F3D77A] p-2.5 rounded-xl border border-[rgba(123,140,222,0.2)] break-all">
                  q ({activeVocabulary.length}-dim) = {formatVector(liveQueryVector)}
                </div>
              </div>
            </div>

            <div className="bg-[#23183F] rounded-3xl border border-[rgba(123,140,222,0.22)] overflow-hidden shadow-xs">
              <div className="px-5 sm:px-6 py-4 bg-[#1B1233] border-b border-[rgba(123,140,222,0.22)]">
                <h3 className="text-sm font-extrabold text-[#F8F7FF]">
                  Live Computation Table ({scoringMode === "weighted" ? "IDF Weighted" : "Basic Cosine"})
                </h3>
                <p className="text-xs text-[#B6B0D2]">
                  Swipe sideways on mobile. Tap &ldquo;Proof&rdquo; for step-by-step math.
                </p>
              </div>

              {activeMathTags.length === 0 ? (
                <div className="p-8 sm:p-10 text-center space-y-3">
                  <p className="text-sm text-[#C8C3E0]">
                    No active query yet. Add clues on the <strong>Find Item</strong> tab or load the defense test query below.
                  </p>
                  <button
                    onClick={handleLoadDefenseSample}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF5275] to-[#FF7A59] hover:opacity-95 text-white text-xs font-extrabold"
                  >
                    Load Query: Tumbler + Black + Stickers + Main Library + Aquaflask
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse min-w-[600px]">
                    <thead className="bg-[#2D204E] text-[#C8C3E0] font-bold uppercase">
                      <tr>
                        <th className="py-3 px-4 border-b border-[rgba(123,140,222,0.22)]">Rank</th>
                        <th className="py-3 px-4 border-b border-[rgba(123,140,222,0.22)]">Item Title</th>
                        <th className="py-3 px-3 border-b border-[rgba(123,140,222,0.22)] text-right">Dot</th>
                        <th className="py-3 px-3 border-b border-[rgba(123,140,222,0.22)] text-right">‖q‖ × ‖f‖</th>
                        <th className="py-3 px-3 border-b border-[rgba(123,140,222,0.22)] text-right">cos(θ)</th>
                        <th className="py-3 px-4 border-b border-[rgba(123,140,222,0.22)] text-right">Match %</th>
                        <th className="py-3 px-4 border-b border-[rgba(123,140,222,0.22)] text-right">Steps</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[rgba(123,140,222,0.16)] font-mono">
                      {mathLabResults.map(({ item, mathResult }, idx) => (
                        <tr key={item.id} className="hover:bg-[#1B1233]">
                          <td className="py-3 px-4 font-bold text-[#8E87B0]">#{idx + 1}</td>
                          <td className="py-3 px-4 font-sans font-bold text-[#F0ECFF] max-w-[220px] truncate">
                            {item.title}
                          </td>
                          <td className="py-3 px-3 text-right text-[#E4E1F5]">
                            {mathResult.dotProduct.toFixed(4)}
                          </td>
                          <td className="py-3 px-3 text-right text-[#B6B0D2]">
                            {mathResult.denominator.toFixed(4)}
                          </td>
                          <td className="py-3 px-3 text-right font-semibold text-[#F8F7FF]">
                            {mathResult.score.toFixed(4)}
                          </td>
                          <td className="py-3 px-4 text-right font-extrabold text-[#FF7A59]">
                            {mathResult.percentage.toFixed(1)}%
                          </td>
                          <td className="py-3 px-4 text-right font-sans">
                            <button
                              onClick={() => setMathModalData({ isOpen: true, item, mathResult })}
                              className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#FF5275] to-[#FF7A59] hover:opacity-95 text-white text-xs font-bold"
                            >
                              Proof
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

      {/* FOOTER */}
      <footer className="bg-[#23183F] border-t border-[rgba(123,140,222,0.22)] py-5 px-4 text-xs text-[#B6B0D2]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <div>
            <strong className="text-[#FF7A59]">{BRAND.name}</strong> — {BRAND.tagline}
          </div>
          <div>Campus Lost &amp; Found • Group 8 • Privacy-Safe Demo (RA 10173)</div>
        </div>
      </footer>

      {/* MOBILE BOTTOM NAVIGATION (Dark Theme, Thumb-Friendly) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#160F29]/95 backdrop-blur-md border-t border-[rgba(123,140,222,0.25)] px-2 py-1.5 shadow-[0_-4px_16px_rgba(0,0,0,0.35)]"
      >
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          <button
            onClick={() => setActiveTab("finder")}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold transition-colors ${
              activeTab === "finder"
                ? "text-white bg-gradient-to-r from-[#FF5275] to-[#FF7A59]"
                : "text-[#B6B0D2]"
            }`}
          >
            <Search className="w-5 h-5 mb-0.5" />
            Find
          </button>
          <button
            onClick={() => setActiveTab("board")}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold transition-colors ${
              activeTab === "board"
                ? "text-white bg-gradient-to-r from-[#FF5275] to-[#FF7A59]"
                : "text-[#B6B0D2]"
            }`}
          >
            <Compass className="w-5 h-5 mb-0.5" />
            Board
          </button>
          <button
            onClick={() => setActiveTab("report")}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold transition-colors ${
              activeTab === "report"
                ? "text-white bg-gradient-to-r from-[#FF5275] to-[#FF7A59]"
                : "text-[#B6B0D2]"
            }`}
          >
            <PlusCircle className="w-5 h-5 mb-0.5" />
            Report
          </button>
          <button
            onClick={() => setActiveTab("mathlab")}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold transition-colors ${
              activeTab === "mathlab"
                ? "text-[#F3D77A] bg-[#2D204E] border border-[#D4AF37]/40"
                : "text-[#B6B0D2]"
            }`}
          >
            <FlaskConical className="w-5 h-5 mb-0.5" />
            Math Lab
          </button>
        </div>
      </nav>

      {/* MODALS */}
      <MathExplanationModal
        isOpen={mathModalData.isOpen}
        onClose={() => setMathModalData({ isOpen: false, item: null, mathResult: null })}
        item={mathModalData.item}
        queryVector={liveQueryVector}
        mathResult={mathModalData.mathResult}
      />

      <MatrixViewModal
        isOpen={isMatrixModalOpen}
        onClose={() => setIsMatrixModalOpen(false)}
        items={items}
        queryTags={activeMathTags}
        scoringMode={scoringMode}
      />

      {claimModalItem && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0C0818]/80 backdrop-blur-sm p-0 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#23183F] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[rgba(123,140,222,0.28)] w-full max-w-lg max-h-[92dvh] flex flex-col overflow-hidden">
            <div className="bg-gradient-to-r from-[#FF5275] to-[#FF7A59] text-white px-5 sm:px-6 py-4 flex items-center justify-between shrink-0">
              <h3 className="font-extrabold text-base">Claim Details</h3>
              <button
                onClick={() => setClaimModalItem(null)}
                className="p-1.5 rounded-xl hover:bg-black/15 transition-colors"
                aria-label="Close Claim Details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-4 text-sm text-[#E4E1F5]">
              <div>
                <h4 className="font-extrabold text-lg text-[#F8F7FF] break-words">
                  {claimModalItem.title}
                </h4>
                <p className="text-xs text-[#B6B0D2] mt-0.5">
                  {claimModalItem.brandDescription}
                </p>
              </div>

              <div className="bg-[#1B1233] border border-[#D4AF37]/40 rounded-2xl p-4 space-y-2 text-xs text-[#E4E1F5]">
                <div>
                  <span className="font-bold text-[#F3D77A] uppercase">Where to Claim:</span>
                  <div className="text-sm font-extrabold text-[#F8F7FF] mt-0.5">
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
                  <strong>Brand:</strong> {claimModalItem.brand || "Generic"}
                </div>
                <div>
                  <strong>Visible Marks:</strong> {claimModalItem.marks}
                </div>
                <p className="pt-2 border-t border-[rgba(123,140,222,0.2)] text-[#B6B0D2]">
                  Bring your University ID and be ready to describe specific details of the item to the guard or staff on duty.
                </p>
              </div>

              {claimModalItem.claimedStatus ? (
                <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-300" />
                  This item has already been returned to its owner.
                </div>
              ) : (
                <form
                  onSubmit={handleConfirmClaim}
                  className="bg-[#160F29] border border-[rgba(123,140,222,0.22)] rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#F0ECFF]">
                    <Lock className="w-3.5 h-3.5 text-[#FF7A59] shrink-0" />
                    Guard / Officer Action: Mark as Returned
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="password"
                      placeholder="Enter Officer Passcode..."
                      value={passcodeInput}
                      onChange={(e) => {
                        setPasscodeInput(e.target.value);
                        setClaimError("");
                      }}
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-[rgba(123,140,222,0.3)] text-base sm:text-xs bg-[#23183F] text-[#F8F7FF] placeholder:text-[#8E87B0] focus:outline-none focus:ring-2 focus:ring-[#FF7A59]"
                    />
                    <button
                      type="submit"
                      disabled={isClaiming}
                      className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FF5275] to-[#FF7A59] hover:opacity-95 disabled:opacity-50 text-white text-xs font-bold transition-all"
                    >
                      {isClaiming ? "Checking..." : "Confirm"}
                    </button>
                  </div>
                  {claimError && (
                    <div className="text-xs font-semibold text-red-300">{claimError}</div>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      )}
      {previewImage && (
  <div
    onClick={() => setPreviewImage(null)}
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
  >
    <div
      onClick={(e) => e.stopPropagation()}
      className="relative max-w-3xl w-full flex flex-col items-center"
    >
      <button
        type="button"
        onClick={() => setPreviewImage(null)}
        className="self-end mb-3 px-4 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer transition"
      >
        ✕ Close
      </button>

      <img
        src={previewImage.url}
        alt={previewImage.title || "Found item photo"}
        className="max-h-[80vh] max-w-full w-auto object-contain rounded-2xl border border-white/15 shadow-2xl bg-[#160F29]"
      />

      {previewImage.title && (
        <p className="mt-3 text-sm font-semibold text-white text-center">
          {previewImage.title}
        </p>
      )}
    </div>
  </div>
)}
    </div>
  );
}