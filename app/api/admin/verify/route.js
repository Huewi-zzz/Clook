import crypto from "crypto";
import { NextResponse } from "next/server";

// Simple in-memory rate limiter: max 5 failed attempts per IP every 15 minutes
const MAX_FAILED_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const attemptStore = new Map();

function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") || "local-client";
}

function constantTimeCompare(a, b) {
  // Hash both strings to fixed 32-byte digests so lengths always match
  const hashA = crypto.createHash("sha256").update(String(a)).digest();
  const hashB = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export async function POST(request) {
  const serverPasscode = process.env.ADMIN_PASSCODE;

  // Never fall back to a hardcoded passcode!
  if (!serverPasscode || serverPasscode.trim().length < 6) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Server passcode is not configured. Add ADMIN_PASSCODE to your .env.local file and restart the server."
      },
      { status: 500 }
    );
  }

  const clientIp = getClientIp(request);
  const now = Date.now();
  const record = attemptStore.get(clientIp);

  if (record && now < record.resetAt && record.failures >= MAX_FAILED_ATTEMPTS) {
    const retrySeconds = Math.ceil((record.resetAt - now) / 1000);
    return NextResponse.json(
      {
        ok: false,
        error: `Too many failed passcode attempts. Please wait ${retrySeconds} seconds before trying again.`
      },
      { status: 429 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const itemId = typeof body?.itemId === "string" ? body.itemId.trim() : "";
  const submittedPasscode =
    typeof body?.passcode === "string" ? body.passcode.trim() : "";

  if (!itemId || !submittedPasscode) {
    return NextResponse.json(
      { ok: false, error: "Item ID and officer passcode are required." },
      { status: 400 }
    );
  }

  if (!constantTimeCompare(submittedPasscode, serverPasscode.trim())) {
    const existing =
      record && now < record.resetAt
        ? record
        : { failures: 0, resetAt: now + WINDOW_MS };
    existing.failures += 1;
    attemptStore.set(clientIp, existing);

    const remaining = Math.max(0, MAX_FAILED_ATTEMPTS - existing.failures);
    return NextResponse.json(
      {
        ok: false,
        error:
          remaining > 0
            ? `Incorrect officer passcode. (${remaining} attempt${remaining === 1 ? "" : "s"} remaining)`
            : "Too many failed passcode attempts. Locked for 15 minutes."
      },
      { status: 401 }
    );
  }

  // Passcode verified — clear failed attempts for this IP
  attemptStore.delete(clientIp);

  return NextResponse.json(
    {
      ok: true,
      itemId,
      claimedStatus: true,
      verifiedAt: new Date().toISOString()
    },
    { status: 200 }
  );
}