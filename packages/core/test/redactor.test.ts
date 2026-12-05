import { describe, expect, it } from "vitest";
import { Redactor, defaultRedactor } from "../src/redactor.js";

describe("Redactor", () => {
  describe("AWS key ID redaction", () => {
    it("replaces a fake AWS key ID in a plain string", () => {
      const result = defaultRedactor.redact("key: AKIAIOSFODNN7EXAMPLE");
      expect(result).not.toContain("AKIAIOSFODNN7EXAMPLE");
      expect(result).toContain("[REDACTED:aws-key-id]");
    });

    it("replaces a fake AWS key ID in a Finding-like message field", () => {
      const message = `Hardcoded AWS key AKIAIOSFODNN7EXAMPLE found in config.js`;
      const redacted = defaultRedactor.redact(message);
      expect(redacted).not.toContain("AKIAIOSFODNN7EXAMPLE");
      expect(redacted).toContain("[REDACTED:aws-key-id]");
    });

    it("replaces a fake AWS key ID in a Finding-like evidence.excerpt field", () => {
      const excerpt = `AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE`;
      const redacted = defaultRedactor.redact(excerpt);
      expect(redacted).not.toContain("AKIAIOSFODNN7EXAMPLE");
      expect(redacted).toContain("[REDACTED:aws-key-id]");
    });

    it("does not alter strings with no AWS key", () => {
      const s = "This string has no key";
      expect(defaultRedactor.redact(s)).toBe(s);
    });
  });

  describe("Private key block redaction", () => {
    it("replaces a PEM private key block", () => {
      const pem = `-----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAKCAQEA0Z3VS5JJcds3xHn/ygWep4\n-----END RSA PRIVATE KEY-----`;
      const result = defaultRedactor.redact(pem);
      expect(result).not.toContain("BEGIN RSA PRIVATE KEY");
      expect(result).not.toContain("MIIEowIBAAKCAQEA0Z3VS5JJcds3xHn");
      expect(result).toContain("[REDACTED:private-key]");
    });

    it("replaces an EC PRIVATE KEY block", () => {
      const pem = `-----BEGIN EC PRIVATE KEY-----\nMHQCAQEEIBkg4LKPAM\n-----END EC PRIVATE KEY-----`;
      const result = defaultRedactor.redact(pem);
      expect(result).toContain("[REDACTED:private-key]");
      expect(result).not.toContain("EC PRIVATE KEY-----\nMHQCAQEEIBkg4");
    });
  });

  describe("JWT-like string redaction", () => {
    it("replaces a JWT-like token", () => {
      const jwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";
      const result = defaultRedactor.redact(`Authorization: Bearer ${jwt}`);
      expect(result).not.toContain(jwt);
      expect(result).toContain("[REDACTED:jwt]");
    });
  });

  describe("mask list redaction", () => {
    it("replaces a value from the mask list", () => {
      const redactor = new Redactor(["supersecretpassword123"]);
      const result = redactor.redact("DB_PASS=supersecretpassword123");
      expect(result).not.toContain("supersecretpassword123");
      expect(result).toContain("[REDACTED:masked]");
    });

    it("replaces multiple mask list entries", () => {
      const redactor = new Redactor(["secret1", "secret2"]);
      const result = redactor.redact("secret1 and secret2 are both here");
      expect(result).not.toContain("secret1");
      expect(result).not.toContain("secret2");
    });

    it("ignores empty strings in mask list", () => {
      const redactor = new Redactor(["", "realvalue"]);
      const result = redactor.redact("find realvalue here");
      expect(result).not.toContain("realvalue");
    });
  });

  describe("high-entropy token redaction", () => {
    it("replaces a 32+ char high-entropy token", () => {
      // A base64-ish string that is high entropy
      const token = "aB3kR9mXqZ1wYvNpTsLdFcEgHjOuIi27";
      expect(token.length).toBeGreaterThanOrEqual(32);
      const result = defaultRedactor.redact(`TOKEN=${token}`);
      expect(result).not.toContain(token);
      expect(result).toContain("[REDACTED:token]");
    });

    it("does not redact short low-entropy strings", () => {
      const s = "hello world this is not a secret";
      // This is a sentence with spaces, split into short words — not redacted
      const result = defaultRedactor.redact(s);
      expect(result).toBe(s);
    });
  });
});
