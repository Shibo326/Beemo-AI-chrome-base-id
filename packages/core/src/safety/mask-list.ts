import fs from "node:fs";
import path from "node:path";

/**
 * Build a mask list from .env* files in the target root directory.
 *
 * Rules:
 * - Files are read IN MEMORY ONLY — never returned, logged, or written.
 * - Only values (right-hand side of KEY=VALUE lines) are extracted.
 * - Empty values and comment lines are ignored.
 * - The raw file contents are discarded immediately after extraction.
 *
 * The returned strings are passed to the Redactor so every downstream
 * output is checked against them. This catches committed .env secrets
 * that may not match a known pattern regex.
 */
export function buildMaskList(root: string): string[] {
  const masks: string[] = [];

  let entries: string[];
  try {
    entries = fs.readdirSync(root);
  } catch {
    return masks;
  }

  for (const entry of entries) {
    if (!entry.startsWith(".env")) continue;
    const filePath = path.join(root, entry);
    let stat: fs.Stats;
    try {
      stat = fs.statSync(filePath);
    } catch {
      continue;
    }
    // Only read files, not directories; skip large files (>64 KB is unusual for a .env)
    if (!stat.isFile() || stat.size > 65536) continue;

    let content: string;
    try {
      content = fs.readFileSync(filePath, "utf8");
    } catch {
      continue;
    }

    // Parse KEY=VALUE lines; skip comments and empty lines
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;

      const eqIdx = trimmed.indexOf("=");
      if (eqIdx < 1) continue;

      const value = trimmed.slice(eqIdx + 1).trim();
      // Strip surrounding quotes
      const unquoted = value.replace(/^["']|["']$/g, "");

      // Only mask non-trivial values (at least 8 chars, not a placeholder)
      if (unquoted.length >= 8) {
        masks.push(unquoted);
      }
    }

    // Explicitly clear to avoid keeping references longer than needed
    // (content goes out of scope here — GC will collect it)
  }

  return masks;
}
