import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname } from "node:path";

const files = ["index.html", "styles.css", "script.js", "engine.js", "config.js"];
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8"
};

await mkdir("dist", { recursive: true });
await mkdir("dist/server", { recursive: true });
await mkdir("dist/.openai", { recursive: true });

const assets = [];
for (const file of files) {
  const body = await readFile(file, "utf8");
  await writeFile(`dist/${file}`, body);
  assets.push([`/${file}`, {
    body,
    type: mimeTypes[extname(file)] || "application/octet-stream"
  }]);
}

const hosting = await readFile(".openai/hosting.json", "utf8");
await writeFile("dist/.openai/hosting.json", hosting);

const server = `const assets = new Map(${JSON.stringify(assets)});
const ledgerSessions = new Map();
const INITIAL_LEDGER = {
  balance: 10000,
  bestBankroll: 10000,
  tableProfit: 0,
  totalBuyIns: 0,
  bustouts: 0,
  dailyGrants: 0,
  claimedGrantKeys: []
};
const LEDGER_TOKEN_SECRET = "private-holdem-ledger-proof-v2";
const MAX_MIGRATION_BALANCE = 30000;
const MAX_LEDGER_BALANCE = 250000;
const MAX_SAVE_BALANCE_DELTA = 80000;

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function createSessionId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return "session-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
}

function safeNonNegative(value, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) return fallback;
  return Math.min(MAX_LEDGER_BALANCE, Math.floor(number));
}

function safeInteger(value, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(-999999999, Math.min(999999999, Math.trunc(number)));
}

function sanitizeLedger(input = {}) {
  const balance = safeNonNegative(input.balance, INITIAL_LEDGER.balance);
  return {
    balance,
    bestBankroll: Math.max(balance, safeNonNegative(input.bestBankroll, INITIAL_LEDGER.bestBankroll)),
    tableProfit: safeInteger(input.tableProfit, INITIAL_LEDGER.tableProfit),
    totalBuyIns: safeNonNegative(input.totalBuyIns, INITIAL_LEDGER.totalBuyIns),
    bustouts: safeNonNegative(input.bustouts, INITIAL_LEDGER.bustouts),
    dailyGrants: safeNonNegative(input.dailyGrants, INITIAL_LEDGER.dailyGrants),
    claimedGrantKeys: Array.isArray(input.claimedGrantKeys)
      ? input.claimedGrantKeys.filter((key) => typeof key === "string").slice(-8)
      : []
  };
}

function migratedLedger(input = {}) {
  const ledger = sanitizeLedger(input);
  ledger.balance = Math.min(ledger.balance, MAX_MIGRATION_BALANCE);
  ledger.bestBankroll = Math.max(ledger.balance, Math.min(ledger.bestBankroll, MAX_MIGRATION_BALANCE));
  return ledger;
}

function requestSessionId(body) {
  return typeof body?.sessionId === "string" ? body.sessionId.slice(0, 128) : "";
}

function bytesToBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/g, "");
}

function stringToBase64Url(value) {
  return bytesToBase64Url(new TextEncoder().encode(value));
}

function base64UrlToString(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new TextDecoder().decode(bytes);
}

async function signTokenData(data) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(LEDGER_TOKEN_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return bytesToBase64Url(new Uint8Array(signature));
}

async function createLedgerToken(sessionId, ledger) {
  const payload = stringToBase64Url(JSON.stringify({
    sessionId,
    ledger: sanitizeLedger(ledger),
    issuedAt: Date.now()
  }));
  return payload + "." + await signTokenData(payload);
}

async function ledgerFromToken(token, expectedSessionId) {
  if (typeof token !== "string" || !token.includes(".")) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = await signTokenData(payload);
  if (signature !== expected) return null;
  try {
    const parsed = JSON.parse(base64UrlToString(payload));
    if (!parsed || parsed.sessionId !== expectedSessionId || !parsed.ledger) return null;
    return sanitizeLedger(parsed.ledger);
  } catch {
    return null;
  }
}

async function ledgerResponse(sessionId, ledger, status = 200, extra = {}) {
  return jsonResponse({
    sessionId,
    ledger,
    token: await createLedgerToken(sessionId, ledger),
    protected: true,
    ...extra
  }, status);
}

function includesPreviousGrantKeys(previous, next) {
  const nextKeys = new Set(next.claimedGrantKeys);
  return previous.claimedGrantKeys.every((key) => nextKeys.has(key));
}

function validateLedgerTransition(previous, next) {
  if (next.balance > MAX_LEDGER_BALANCE || next.bestBankroll > MAX_LEDGER_BALANCE) return false;
  if (next.totalBuyIns < previous.totalBuyIns || next.bustouts < previous.bustouts || next.dailyGrants < previous.dailyGrants) return false;
  if (next.totalBuyIns > previous.totalBuyIns + 2) return false;
  if (next.bustouts > previous.bustouts + 2) return false;
  if (next.dailyGrants > previous.dailyGrants + 1) return false;
  if (!includesPreviousGrantKeys(previous, next)) return false;
  if (next.claimedGrantKeys.length > previous.claimedGrantKeys.length + 1) return false;
  if (Math.abs(next.balance - previous.balance) > MAX_SAVE_BALANCE_DELTA) return false;
  return true;
}

async function loadLedger(request) {
  const body = await readJson(request);
  if (!body || typeof body !== "object") {
    return jsonResponse({ error: "bad_request" }, 400);
  }

  let sessionId = requestSessionId(body);
  if (sessionId && ledgerSessions.has(sessionId)) {
    return ledgerResponse(sessionId, ledgerSessions.get(sessionId));
  }

  if (sessionId) {
    const tokenLedger = await ledgerFromToken(body.token, sessionId);
    if (tokenLedger) {
      ledgerSessions.set(sessionId, tokenLedger);
      return ledgerResponse(sessionId, tokenLedger);
    }
  }

  sessionId = createSessionId();
  const ledger = migratedLedger(body.localLedger || INITIAL_LEDGER);
  ledgerSessions.set(sessionId, ledger);
  return ledgerResponse(sessionId, ledger, 200, { migrated: true });
}

async function saveLedger(request) {
  const body = await readJson(request);
  if (!body || typeof body !== "object") {
    return jsonResponse({ error: "bad_request" }, 400);
  }

  let sessionId = requestSessionId(body);
  if (!sessionId) {
    sessionId = createSessionId();
  }

  const previous = ledgerSessions.get(sessionId) || await ledgerFromToken(body.token, sessionId) || INITIAL_LEDGER;
  const ledger = sanitizeLedger(body.ledger || previous);
  if (!validateLedgerTransition(previous, ledger)) {
    ledgerSessions.set(sessionId, previous);
    return ledgerResponse(sessionId, previous, 409, { error: "ledger_rejected" });
  }

  ledgerSessions.set(sessionId, ledger);
  return ledgerResponse(sessionId, ledger);
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/api/ledger/load" && request.method === "POST") {
      return loadLedger(request);
    }
    if (url.pathname === "/api/ledger/save" && request.method === "POST") {
      return saveLedger(request);
    }
    if (url.pathname.startsWith("/api/")) {
      return jsonResponse({ error: "not_found" }, 404);
    }

    let pathname = decodeURIComponent(url.pathname);
    if (pathname === "/" || pathname === "") {
      pathname = "/index.html";
    }
    if (!pathname.startsWith("/") || pathname.includes("..")) {
      return new Response("Not found", { status: 404 });
    }
    const asset = assets.get(pathname) || assets.get("/index.html");
    return new Response(asset.body, {
      headers: {
        "content-type": asset.type,
        "cache-control": pathname === "/index.html" ? "no-cache" : "public, max-age=31536000, immutable"
      }
    });
  }
};
`;

await writeFile("dist/server/index.js", server);
