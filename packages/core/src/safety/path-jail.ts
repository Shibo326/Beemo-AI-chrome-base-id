import fs from "node:fs";
import path from "node:path";

/**
 * Resolve `p` relative to `root` and verify it stays inside `root`.
 * Throws if the resolved path escapes the root jail, is an absolute path,
 * contains a drive letter, contains ".." segments, or is a symlink that
 * resolves outside the root.
 */
export function resolvePath(root: string, p: string): string {
  if (path.isAbsolute(p)) {
    throw new Error(`path-jail: absolute path rejected: ${p}`);
  }
  if (/^[a-zA-Z]:/.test(p)) {
    throw new Error(`path-jail: drive letter rejected: ${p}`);
  }
  const segments = p.split(/[\\/]/);
  if (segments.includes("..")) {
    throw new Error(`path-jail: ".." segment rejected: ${p}`);
  }

  const joined = path.join(root, p);

  // realpath check: follow symlinks and verify the resolved path is still
  // inside root (or is the root itself)
  let real: string;
  try {
    real = fs.realpathSync(joined);
  } catch {
    // path doesn't exist — still validate the join is inside root
    const normalRoot = path.resolve(root);
    const normalJoined = path.resolve(joined);
    if (!normalJoined.startsWith(normalRoot + path.sep) && normalJoined !== normalRoot) {
      throw new Error(`path-jail: path escapes root: ${p}`);
    }
    return normalJoined;
  }

  const normalRoot = path.resolve(root);
  if (!real.startsWith(normalRoot + path.sep) && real !== normalRoot) {
    throw new Error(`path-jail: symlink escapes root: ${p} -> ${real}`);
  }

  return real;
}

/**
 * Returns true when a path should be skipped during scanning.
 * Skipped: node_modules, .git directories, files larger than 1 MB.
 */
export function isSkipped(filePath: string): boolean {
  const parts = filePath.split(/[\\/]/);
  if (parts.includes("node_modules") || parts.includes(".git")) {
    return true;
  }
  try {
    const stat = fs.statSync(filePath);
    if (stat.isFile() && stat.size > 1_048_576) {
      return true;
    }
  } catch {
    // if we can't stat it, don't skip — let the scanner handle it
  }
  return false;
}
