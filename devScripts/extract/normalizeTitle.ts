export function normalizeTitle(text: string): string {
  return text
    .replace(/[‘’‚‛]/g, "'")
    .replace(/[“”„‟]/g, "\"")
    .replace(/[‒–—―−]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

// Whether two titles name the same graph: alike once normalized, ignoring capitals (`TIME` and `Time`).
export function sameTitle(a: string, b: string): boolean {
  return normalizeTitle(a).toLowerCase() === normalizeTitle(b).toLowerCase();
}
