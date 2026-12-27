import fs from "fs";
import os from "os";
import path from "path";
import { WasseliDatabase } from "./types";
import { createSeedDatabase } from "./seed";

// Use local ./data when writable (dev/VM) and fall back to os.tmpdir() on Vercel serverless
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_SERVERLESS ? path.join(os.tmpdir(), "wasseli-data") : path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "wasseli-db.json");

let memoryFallback: WasseliDatabase | null = null;

function ensureDbFile(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_PATH)) {
      const seed = memoryFallback ?? createSeedDatabase();
      fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), "utf-8");
      memoryFallback = seed;
    }
  } catch {
    if (!memoryFallback) {
      memoryFallback = createSeedDatabase();
    }
  }
}

export function readDb(): WasseliDatabase {
  ensureDbFile();
  try {
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as WasseliDatabase;
    memoryFallback = parsed;
    return parsed;
  } catch {
    if (!memoryFallback) {
      memoryFallback = createSeedDatabase();
    }
    return memoryFallback;
  }
}

export function writeDb(db: WasseliDatabase): void {
  memoryFallback = db;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  } catch {
    // Keep in-memory state if filesystem is restricted
  }
}

export function mutateDb<T>(fn: (db: WasseliDatabase) => T): T {
  const db = readDb();
  const result = fn(db);
  writeDb(db);
  return result;
}
