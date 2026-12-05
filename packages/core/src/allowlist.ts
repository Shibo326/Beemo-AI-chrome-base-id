/**
 * Binary and argument-shape allowlist.
 * Only three commands are permitted; anything else throws before execFile.
 *
 * Permitted shapes:
 *   gitleaks dir <path> --report-format json --report-path <tmp>
 *                       --redact --exit-code 1 [--baseline-path <p>]
 *
 *   opengrep scan --config <rules/*.yaml> --json --timeout 90 <path>
 *
 *   npm audit --json
 */

export type AllowedBinary = "gitleaks" | "opengrep" | "npm";

interface AllowedCommand {
  binary: AllowedBinary;
  args: readonly string[];
}

function assertGitleaksArgs(args: readonly string[]): void {
  // Required shape: dir <path> --report-format json --report-path <tmp>
  //                --redact --exit-code 1 [--baseline-path <p>]
  if (args[0] !== "dir") {
    throw new Error(`allowlist: gitleaks first arg must be "dir", got: ${args[0]}`);
  }
  const required = ["--report-format", "json", "--redact", "--exit-code", "1"];
  const argStr = args.join(" ");
  for (const r of required) {
    if (!args.includes(r)) {
      throw new Error(`allowlist: gitleaks args missing required token: ${r}\n  got: ${argStr}`);
    }
  }
  // report-format must be json (already checked json is present, verify order)
  const rfIdx = args.indexOf("--report-format");
  if (rfIdx < 0 || args[rfIdx + 1] !== "json") {
    throw new Error(`allowlist: gitleaks --report-format must be json`);
  }
  // --report-path must be present
  if (!args.includes("--report-path")) {
    throw new Error(`allowlist: gitleaks args missing --report-path`);
  }
  // No --config flag (gitleaks doesn't take --config in this shape)
  // No registry-fetch flags
  const forbidden = ["--config", "git", "protect", "detect"];
  for (const f of forbidden) {
    if (args.includes(f)) {
      throw new Error(`allowlist: gitleaks args contain forbidden token: ${f}`);
    }
  }
}

function assertOpengrepArgs(args: readonly string[]): void {
  // Required shape: scan --config <local.yaml> --json --timeout 90 <path>
  if (args[0] !== "scan") {
    throw new Error(`allowlist: opengrep first arg must be "scan", got: ${args[0]}`);
  }
  if (!args.includes("--config")) {
    throw new Error(`allowlist: opengrep args missing --config`);
  }
  if (!args.includes("--json")) {
    throw new Error(`allowlist: opengrep args missing --json`);
  }
  if (!args.includes("--timeout")) {
    throw new Error(`allowlist: opengrep args missing --timeout`);
  }
  // config value must not be "auto" or start with "p/" (registry)
  const cfgIdx = args.indexOf("--config");
  const cfgVal = args[cfgIdx + 1];
  if (!cfgVal) {
    throw new Error(`allowlist: opengrep --config has no value`);
  }
  if (cfgVal === "auto" || cfgVal.startsWith("p/") || cfgVal.startsWith("r/")) {
    throw new Error(
      `allowlist: opengrep --config must be a local path, not a registry value: ${cfgVal}`,
    );
  }
  // config value must be a .yaml or .yml file (local rules only)
  if (!/\.(yaml|yml)$/.test(cfgVal)) {
    throw new Error(
      `allowlist: opengrep --config must point to a .yaml file: ${cfgVal}`,
    );
  }
}

function assertNpmArgs(args: readonly string[]): void {
  // Reject forbidden subcommands first (before the first-arg check)
  const forbidden = ["install", "publish", "run", "exec", "ci", "update"];
  for (const f of forbidden) {
    if (args.includes(f)) {
      throw new Error(`allowlist: npm args contain forbidden subcommand: ${f}`);
    }
  }
  // Required shape: audit --json
  if (args[0] !== "audit") {
    throw new Error(`allowlist: npm first arg must be "audit", got: ${args[0]}`);
  }
  if (!args.includes("--json")) {
    throw new Error(`allowlist: npm args missing --json`);
  }
}

/**
 * Validate that the binary + args combination is in the allowlist.
 * Throws with a descriptive message if not.
 */
export function validateCommand(cmd: AllowedCommand): void {
  switch (cmd.binary) {
    case "gitleaks":
      assertGitleaksArgs(cmd.args);
      break;
    case "opengrep":
      assertOpengrepArgs(cmd.args);
      break;
    case "npm":
      assertNpmArgs(cmd.args);
      break;
    default: {
      const _exhaustive: never = cmd.binary;
      throw new Error(`allowlist: unknown binary: ${_exhaustive}`);
    }
  }
}

/**
 * Throws if `binary` is not one of the three allowed values.
 */
export function assertAllowedBinary(binary: string): asserts binary is AllowedBinary {
  if (binary !== "gitleaks" && binary !== "opengrep" && binary !== "npm") {
    throw new Error(`allowlist: binary not in allowlist: ${binary}`);
  }
}
