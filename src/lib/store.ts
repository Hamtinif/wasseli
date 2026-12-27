import fs from "fs";
import os from "os";
import path from "path";
import { WasseliDatabase } from "./types";
import { createSeedDatabase } from "./seed";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_SERVERLESS ? path.join(os.tmpdir(), "wasseli-data") : path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "wasseli-db.json");

let memoryFallback: WasseliDatabase | null = null;

function supabaseHeaders(): Record<string, string> {
  const key = SUPABASE_KEY || "";
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };
}

function readLocalFallback(): WasseliDatabase {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(DB_PATH)) {
      const seed = memoryFallback ?? createSeedDatabase();
      fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), "utf-8");
      memoryFallback = seed;
      return seed;
    }
    const parsed = JSON.parse(fs.readFileSync(DB_PATH, "utf-8")) as WasseliDatabase;
    memoryFallback = parsed;
    return parsed;
  } catch {
    if (!memoryFallback) memoryFallback = createSeedDatabase();
    return memoryFallback;
  }
}

function writeLocalFallback(db: WasseliDatabase): void {
  memoryFallback = db;
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  } catch {
    // Keep memory fallback on read-only environments
  }
}

export async function readDb(): Promise<WasseliDatabase> {
  if (SUPABASE_URL && SUPABASE_KEY) {
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/wasseli_os_state?id=eq.default&select=payload`,
        {
          headers: supabaseHeaders(),
          cache: "no-store",
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as { payload: WasseliDatabase }[];
        if (rows.length > 0 && rows[0].payload) {
          memoryFallback = rows[0].payload;
          return rows[0].payload;
        }
        // First run: seed Supabase Postgres automatically
        const seed = createSeedDatabase();
        await writeDb(seed);
        return seed;
      }
    } catch {
      // Fall back gracefully if network hiccups
    }
  }
  return readLocalFallback();
}

export async function writeDb(db: WasseliDatabase): Promise<void> {
  writeLocalFallback(db);
  if (SUPABASE_URL && SUPABASE_KEY) {
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/wasseli_os_state?on_conflict=id`, {
        method: "POST",
        headers: {
          ...supabaseHeaders(),
          Prefer: "resolution=merge-duplicates,return=minimal",
        },
        body: JSON.stringify({
          id: "default",
          payload: db,
          updated_at: new Date().toISOString(),
        }),
        cache: "no-store",
      });
    } catch {
      // Local/memory fallback already updated
    }
  }
}

export async function mutateDb<T>(fn: (db: WasseliDatabase) => T): Promise<T> {
  const db = await readDb();
  const result = fn(db);
  await writeDb(db);
  return result;
}
