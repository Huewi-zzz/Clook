/**
 * ============================================================================
 * HANAPCAMPUS - DATA LAYER (SUPABASE + SAFE LOCALSTORAGE MIGRATION)
 * ============================================================================
 * Automatically migrates any old 9-dimension items saved in LocalStorage
 * to the unified 26-dimension vocabulary so old browser data never crashes.
 */

import { createClient } from "@supabase/supabase-js";
import { SAMPLE_ITEMS } from "../data/sampleItems";
import { migrateLegacyItem, VECTOR_DIMENSION } from "./linearAlgebra";

const LOCAL_STORAGE_KEY = "hanapcampus_found_items_v2";
const LEGACY_STORAGE_KEY = "hanapcampus_found_items_v1";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export const isSupabaseConfigured = Boolean(
  supabaseUrl.trim() && supabaseAnonKey.trim()
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

function fromDbRow(row) {
  return migrateLegacyItem({
    id: row.id,
    title: row.title,
    type: row.type,
    color: row.color,
    brand: row.brand || "Generic",
    marks: row.marks || "None",
    location: row.location,
    locationCategory: row.location_category || "Main Library",
    brandDescription: row.brand_description || "",
    dateFound: row.date_found,
    claimLocation: row.claim_location,
    imageUrl: row.image_url || "",
    claimedStatus: Boolean(row.claimed_status),
    attributes: Array.isArray(row.attributes) ? row.attributes : undefined,
    vector: Array.isArray(row.vector) ? row.vector : []
  });
}

function toDbRow(item) {
  return {
    id: item.id,
    title: item.title,
    type: item.type,
    color: item.color,
    marks: item.marks,
    location: item.location,
    location_category: item.locationCategory,
    brand_description: item.brandDescription,
    date_found: item.dateFound,
    claim_location: item.claimLocation,
    image_url: item.imageUrl || "",
    claimed_status: Boolean(item.claimedStatus),
    vector: item.vector
  };
}

function readLocalItems() {
  if (typeof window === "undefined") {
    return SAMPLE_ITEMS;
  }

  try {
    const rawV2 = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map(migrateLegacyItem).filter(Boolean);
      }
    }

    // Check if user had custom items in old v1 (9-dim) storage and safely migrate them!
    const rawV1 = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawV1) {
      const oldParsed = JSON.parse(rawV1);
      if (Array.isArray(oldParsed)) {
        const sampleIds = new Set(SAMPLE_ITEMS.map((s) => s.id));
        const migratedCustom = oldParsed
          .filter((oldItem) => oldItem && !sampleIds.has(oldItem.id))
          .map(migrateLegacyItem)
          .filter(Boolean);

        const merged = [...migratedCustom, ...SAMPLE_ITEMS];
        window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
        return merged;
      }
    }

    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(SAMPLE_ITEMS));
    return SAMPLE_ITEMS;
  } catch (err) {
    console.warn("LocalStorage read failed, falling back to SAMPLE_ITEMS:", err);
    return SAMPLE_ITEMS;
  }
}

function writeLocalItems(items) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
  } catch (err) {
    console.warn("LocalStorage write failed:", err);
  }
}

export function resetLocalDemoData() {
  if (typeof window === "undefined") return SAMPLE_ITEMS;
  window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(SAMPLE_ITEMS));
  return SAMPLE_ITEMS;
}

export async function fetchFoundItems() {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("found_items")
        .select("*")
        .order("date_found", { ascending: false });

      if (!error && Array.isArray(data) && data.length > 0) {
        return {
          items: data.map(fromDbRow).filter((it) => it && it.vector.length === VECTOR_DIMENSION),
          source: "supabase"
        };
      }
    } catch (err) {
      console.warn("Supabase fetch skipped, using LocalStorage:", err);
    }
  }

  return { items: readLocalItems(), source: "local" };
}

export async function insertFoundItem(newItem) {
  const safeItem = migrateLegacyItem(newItem);

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("found_items")
        .insert([toDbRow(safeItem)])
        .select()
        .single();

      if (!error && data) {
        return fromDbRow(data);
      }
    } catch (err) {
      console.warn("Supabase insert failed, saving locally:", err);
    }
  }

  const current = readLocalItems();
  const updated = [safeItem, ...current];
  writeLocalItems(updated);
  return safeItem;
}

export async function markItemAsClaimed(itemId) {
  if (supabase) {
    try {
      const { error } = await supabase
        .from("found_items")
        .update({ claimed_status: true })
        .eq("id", itemId);

      if (!error) return true;
    } catch (err) {
      console.warn("Supabase update failed, updating locally:", err);
    }
  }

  const current = readLocalItems();
  const updated = current.map((item) =>
    item.id === itemId ? { ...item, claimedStatus: true } : item
  );
  writeLocalItems(updated);
  return true;
}