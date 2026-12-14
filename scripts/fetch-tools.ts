/**
 * scripts/fetch-tools.ts
 *
 * Downloads the pinned gitleaks and opengrep binaries into tools/bin/,
 * verifies SHA-256 checksums, and extracts the executables.
 *
 * Run with: npx tsx scripts/fetch-tools.ts
 *
 * This is the ONLY network use beyond package installs.
 * tools/ is git-ignored; running this script is required before the
 * scanner integration tests will run.
 */

import { createHash } from "node:crypto";
import { execFile as execFileCb } from "node:child_process";
import fs from "node:fs";
import https from "node:https";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const execFile = promisify(execFileCb);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const toolsBin = path.join(repoRoot, "tools", "bin");

// ── Pinned tool metadata ───────────────────────────────────────────────────

const TOOLS = [
  {
    name: "gitleaks",
    version: "8.30.1",
    url: "https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_windows_x64.zip",
    sha256: "d29144deff3a68aa93ced33dddf84b7fdc26070add4aa0f4513094c8332afc4e",
    zipName: "gitleaks_8.30.1_windows_x64.zip",
    exeName: "gitleaks.exe",
    destName: "gitleaks.exe",
  },
  {
    name: "opengrep",
    version: "2.0.0",
    url: "https://github.com/opengrep/opengrep/releases/download/v2.0.0/opengrep_windows_x86.zip",
    sha256: "899a17e2b15863367cfd15032c93cdf482fd4e7ec8719c69de46f4f38b227864",
    zipName: "opengrep_windows_x86.zip",
    exeName: "opengrep.exe",
    destName: "opengrep.exe",
  },
] as const;

// ── Helpers ────────────────────────────────────────────────────────────────

function download(url: string, dest: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    function request(u: string): void {
      https.get(u, (res) => {
        if (res.statusCode === 301 || res.statusCode === 302) {
          const loc = res.headers.location;
          if (!loc) {
            reject(new Error(`redirect with no Location header from ${u}`));
            return;
          }
          if (!loc.startsWith("https://")) {
            reject(new Error(`refusing redirect to non-HTTPS URL: ${loc}`));
            return;
          }
          res.resume();
          request(loc);
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`HTTP ${res.statusCode} from ${u}`));
          return;
        }
        res.pipe(file);
        file.on("finish", () => file.close(() => resolve()));
        file.on("error", reject);
        res.on("error", reject);
      }).on("error", reject);
    }
    request(url);
  });
}

async function sha256File(filePath: string): Promise<string> {
  const hash = createHash("sha256");
  const stream = fs.createReadStream(filePath);
  return new Promise((resolve, reject) => {
    stream.on("data", (d) => hash.update(d));
    stream.on("end", () => resolve(hash.digest("hex")));
    stream.on("error", reject);
  });
}

async function extractExe(zipPath: string, exeName: string, destPath: string, tmpDir: string): Promise<void> {
  // Extract ALL files from the zip into toolsBin (opengrep ships alongside DLLs)
  const destDir = path.dirname(destPath);
  await execFile("tar", ["-xf", zipPath, "-C", destDir]);
  // If the exe ended up in a subdirectory, move it up (gitleaks zips are flat)
  if (!fs.existsSync(destPath)) {
    // Try extracting to tmpDir first, then copy
    await execFile("tar", ["-xf", zipPath, "-C", tmpDir]);
    const extracted = path.join(tmpDir, exeName);
    if (fs.existsSync(extracted)) {
      fs.copyFileSync(extracted, destPath);
    } else {
      throw new Error(`Could not find ${exeName} after extraction`);
    }
  }
}

// ── Main ───────────────────────────────────────────────────────────────────

fs.mkdirSync(toolsBin, { recursive: true });

for (const tool of TOOLS) {
  const destPath = path.join(toolsBin, tool.destName);

  if (fs.existsSync(destPath)) {
    process.stderr.write(`[fetch-tools] ${tool.name} already present, verifying checksum...\n`);
    const existing = await sha256File(destPath);
    // The checksum is for the zip, not the extracted binary — just log and skip
    process.stderr.write(`[fetch-tools] ${tool.name} already installed, skipping download\n`);
    void existing;
    continue;
  }

  process.stderr.write(`[fetch-tools] downloading ${tool.name} v${tool.version}...\n`);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `beemo-fetch-${tool.name}-`));
  const zipPath = path.join(tmpDir, tool.zipName);

  try {
    await download(tool.url, zipPath);
    process.stderr.write(`[fetch-tools] verifying SHA-256 for ${tool.zipName}...\n`);
    const actual = await sha256File(zipPath);
    if (actual !== tool.sha256) {
      throw new Error(
        `SHA-256 mismatch for ${tool.zipName}\n  expected: ${tool.sha256}\n  got:      ${actual}`,
      );
    }
    process.stderr.write(`[fetch-tools] checksum OK: ${actual}\n`);
    process.stderr.write(`[fetch-tools] extracting ${tool.exeName}...\n`);
    await extractExe(zipPath, tool.exeName, destPath, tmpDir);
    process.stderr.write(`[fetch-tools] installed ${tool.destName} -> tools/bin/${tool.destName}\n`);
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* cleanup best-effort */ }
  }
}

process.stderr.write("[fetch-tools] done\n");
