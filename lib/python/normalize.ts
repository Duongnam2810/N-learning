import type { PythonCheckerMode } from "@/types/database";

/**
 * Deterministic output normalizer matching Postgres `app_private.normalize_python_output`.
 */
export function normalizePythonOutput(
  raw: string,
  checkerMode: PythonCheckerMode = "trimmed_lines",
): string {
  const normalizedNewlines = (raw || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  if (checkerMode === "exact") {
    return normalizedNewlines;
  }

  const lines = normalizedNewlines.split("\n").map((line) => line.replace(/[ \t]+$/, ""));
  let lastNonEmpty = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i] !== "") lastNonEmpty = i;
  }
  if (lastNonEmpty === -1) return "";
  return lines.slice(0, lastNonEmpty + 1).join("\n");
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function comparePythonOutput(
  actual: string,
  expected: string,
  checkerMode: PythonCheckerMode = "trimmed_lines",
): boolean {
  return (
    normalizePythonOutput(actual, checkerMode) ===
    normalizePythonOutput(expected, checkerMode)
  );
}

export async function comparePythonOutputHash(
  actual: string,
  expectedSha256: string,
  checkerMode: PythonCheckerMode = "trimmed_lines",
): Promise<boolean> {
  const norm = normalizePythonOutput(actual, checkerMode);
  const actualHash = await sha256Hex(norm);
  return actualHash.toLowerCase() === expectedSha256.trim().toLowerCase();
}
