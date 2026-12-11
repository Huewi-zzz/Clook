/**
 * ============================================================================
 * HANAPCAMPUS - SUPABASE CLIENT + LOCALSTORAGE FALLBACK
 * ============================================================================
 * If NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set in
 * .env.local (or Vercel Environment Variables), the app uses Supabase PostgreSQL.
 * Otherwise, it automatically falls back to browser LocalStorage pre-seeded
 * with the 15 realistic Philippine campus items from data/sampleItems.js.
 *
 * OPTIONAL SUPABASE SQL TABLE SETUP (Paste in Supabase SQL Editor):
 * ----------------------------------------------------------------------------
 * create table if not exists public.found_items (
 *   id text primary key,
 *   title text not null,
 *   type text not null,
 *   color text not null,
 *   marks text default 'None',
 *   location text not null,
 *   location_category text not null,
 *   brand_description text default '',
 *   date_found text not null,
 *   claim_location text not null,
 *   image_url text default '',
 *   claimed_status boolean default false,
 *   vector integer[] not null,
 *   created_at timestamp with time zone default now()
 * );
 * ============================================================================
 */

import { createClient } from "@supabase/supabase-js";
import { SAMPLE_ITEMS } from "../data/sampleItems";

const LOCAL_STORAGE_KEY = "hanapcampus_found_items_v1";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export const isSupabaseConfigured = Boolean(
  supabaseUrl.trim() && supabaseAnonKey.trim()
);

// Initialize Supabase client ONLY if environment variables are present
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// ----------------------------------------------------------------------------
// Helpers to map between PostgreSQL snake_case and JS camelCase
// ----------------------------------------------------------------------------
function fromDbRow(row) {
  return {
    id: row.id,
    title: row.title,
    type: row.type,
    color: row.color,
    marks: row.marks || "None",
    location: row.location,
    locationCategory: row.location_category || "Main Library / Study Area",
    brandDescription: row.brand_description || "",
    dateFound: row.date_found,
    claimLocation: row.claim_location,
    imageUrl: row.image_url || "",
    claimedStatus: Boolean(row.claimed_status),
    vector: Array.isArray(row.vector) ? row.vector : [0, 0, 0, 0, 0, 0, 0, 0, 0]
  };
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

// ----------------------------------------------------------------------------
// LocalStorage Fallback Helpers
// ----------------------------------------------------------------------------
function readLocalItems() {
  if (typeof window === "undefined") {
    return SAMPLE_ITEMS;
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(SAMPLE_ITEMS));
      return SAMPLE_ITEMS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SAMPLE_ITEMS;
  } catch (err) {
    console.warn("LocalStorage read failed, using SAMPLE_ITEMS:", err);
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

// ----------------------------------------------------------------------------
// Public CRUD Functions Used by app/page.jsx
// ----------------------------------------------------------------------------
export async function fetchFoundItems() {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("found_items")
        .select("*")
        .order("date_found", { ascending: false });

      if (!error && Array.isArray(data)) {
        // If Supabase table is empty, fall back to sample items for demo readiness
        if (data.length === 0) {
          return { items: SAMPLE_ITEMS, source: "local" };
        }
        return { items: data.map(fromDbRow), source: "supabase" };
      }
      console.warn("Supabase fetch error, falling back to LocalStorage:", error);
    } catch (err) {
      console.warn("Supabase unreachable, falling back to LocalStorage:", err);
    }
  }

  return { items: readLocalItems(), source: "local" };
}

export async function insertFoundItem(newItem) {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("found_items")
        .insert([toDbRow(newItem)])
        .select()
        .single();

      if (!error && data) {
        return fromDbRow(data);
      }
      console.warn("Supabase insert failed, saving locally:", error);
    } catch (err) {
      console.warn("Supabase insert exception, saving locally:", err);
    }
  }

  const current = readLocalItems();
  const updated = [newItem, ...current];
  writeLocalItems(updated);
  return newItem;
}

export async function markItemAsClaimed(itemId) {
  if (supabase) {
    try {
      const { error } = await supabase
        .from("found_items")
        .update({ claimed_status: true })
        .eq("id", itemId);

      if (!error) {
        return true;
      }
      console.warn("Supabase update failed, updating locally:", error);
    } catch (err) {
      console.warn("Supabase update exception, updating locally:", err);
    }
  }

  const current = readLocalItems();
  const updated = current.map((item) =>
    item.id === itemId ? { ...item, claimedStatus: true } : item
  );
  writeLocalItems(updated);
  return true;
}