import fs from "fs";
import path from "path";
import type { RevivaPlan } from "./stripe";

export type RestoreJob = {
  id: string;
  createdAt: string;
  paid: boolean;
  plan: RevivaPlan;
  includeBump: boolean;
  stripeSessionId?: string;
  customerEmail?: string;
  originalPhotoDataUrl: string;
  restoredPhotoUrl?: string;
  animatedVideoUrl?: string;
  status: "preview" | "processing" | "done" | "error";
  errorMessage?: string;
};

const DATA_DIR = path.join(process.cwd(), ".data");
const JOBS_FILE = path.join(DATA_DIR, "jobs.json");

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(JOBS_FILE)) {
    fs.writeFileSync(JOBS_FILE, "{}", "utf8");
  }
}

function readAll(): Record<string, RestoreJob> {
  ensureStore();
  try {
    return JSON.parse(fs.readFileSync(JOBS_FILE, "utf8"));
  } catch {
    return {};
  }
}

function writeAll(data: Record<string, RestoreJob>) {
  ensureStore();
  fs.writeFileSync(JOBS_FILE, JSON.stringify(data, null, 2), "utf8");
}

export function saveJob(job: RestoreJob) {
  const all = readAll();
  all[job.id] = job;
  writeAll(all);
}

export function getJob(id: string): RestoreJob | null {
  const all = readAll();
  return all[id] || null;
}
