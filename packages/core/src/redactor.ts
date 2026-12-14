/**
 * Redactor: replaces secrets and sensitive tokens in strings.
 *
 * Patterns:
 *   AWS key IDs:         AKIA[A-Z0-9]{17}         -> [REDACTED:aws-key-id]
 *   Private key blocks:  -----BEGIN ... PRIVATE KEY ... -> [REDACTED:private-key]
 *   JWT-like strings:    eyJ....eyJ....xxxx        -> [REDACTED:jwt]
 *   High-entropy tokens: 32+ char contiguous non-space runs with Shannon entropy > 4.0 -> [REDACTED:token]
 *   Mask list entries:   exact string matches      -> [REDACTED:masked]
 */

const RE_AWS_KEY_ID = /\bAKI[A-Z0-9]{17}\b/g;
const RE_PRIVATE_KEY = /-----BEGIN [A-Z ]+PRIVATE KEY-----[\s\S]*?-----END [A-Z ]+PRIVATE KEY-----/g;
const RE_JWT = /\beyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g;

/**
 * Compute Shannon entropy of a string over its unique character set.
 */
function shannonEntropy(s: string): number {
  if (s.length === 0) return 0;
  const freq = new Map<string, number>();
  for (const ch of s) {
    freq.set(ch, (freq.get(ch) ?? 0) + 1);
  }
  let entropy = 0;
  for (const count of freq.values()) {
    const p = count / s.length;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

/**
 * Returns true if the token looks like a high-entropy secret.
 * Criteria: length >= 32, no spaces, Shannon entropy > 4.0.
 */
function isHighEntropyToken(token: string): boolean {
  if (token.length < 32) return false;
  if (/\s/.test(token)) return false;
  return shannonEntropy(token) > 4.0;
}

/**
 * Replace high-entropy tokens (>=32 chars, no spaces, entropy > 4.0) in s.
 * Splits on whitespace and processes each word.
 */
function redactHighEntropyTokens(s: string): string {
  // Match contiguous non-whitespace runs of 32+ characters
  return s.replace(/\S{32,}/g, (token) => {
    // Skip tokens that are already redacted tags
    if (token.includes("[REDACTED:")) return token;
    if (isHighEntropyToken(token)) return "[REDACTED:token]";
    return token;
  });
}

export class Redactor {
  private readonly maskList: string[];

  constructor(maskList: string[]) {
    // Filter out empty strings to avoid replacing everything
    this.maskList = maskList.filter((m) => m.length > 0);
  }

  redact(s: string): string {
    // Apply mask list first (user-supplied values)
    let result = s;
    for (const mask of this.maskList) {
      // Escape special regex characters in the mask value
      const escaped = mask.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      result = result.replace(new RegExp(escaped, "g"), "[REDACTED:masked]");
    }

    // AWS key IDs
    result = result.replace(RE_AWS_KEY_ID, "[REDACTED:aws-key-id]");

    // Private key blocks (must come before high-entropy scan)
    result = result.replace(RE_PRIVATE_KEY, "[REDACTED:private-key]");

    // JWT-like strings
    result = result.replace(RE_JWT, "[REDACTED:jwt]");

    // High-entropy tokens (last — catches anything the named patterns missed)
    result = redactHighEntropyTokens(result);

    return result;
  }
}

export const defaultRedactor = new Redactor([]);
