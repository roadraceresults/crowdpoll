/**
 * A /speckit-tweak tweak-id comment (Constitution Principle VI, "Exception — tweak ids") opens with its TWEAK id.
 * Sheet tests read a sheet without them, so such a comment is allowed where no other comment is.
 */
export function withoutTweakComments(css: string): string {
  return css
    .replace(/^[ \t]*\/\*\s*TWEAK\d+[\s\S]*?\*\/[ \t]*\r?\n/gm, "")
    .replace(/[ \t]*\/\*\s*TWEAK\d+[\s\S]*?\*\//g, "");
}
