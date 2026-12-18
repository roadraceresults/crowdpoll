"""The marks of the poll list: one for each poll state, and "Live". Run from the project root.

  python <this file> "Setting Up"   prints one state mark's SVG
  python <this file> --live         prints the Live mark's SVG
  python <this file> --all          writes every SVG beside this file, and src/public/stateMarks.js
"""
import json
import os
import re
import sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import RecordingPen

S = 0.3085              # the lettering's scale (section 2 of devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md)
CAP = 250               # a capital's height at that scale
# The state marks, measured on image-116.png and state-brandmark-shapes.odg, in the same units.
WEIGHT = 500            # Oswald Medium
TRACK = -8.6            # added after each letter: the drawing's -0.053cm at 54pt
SLANT = 0.39            # the slant of the letters, 21.3 degrees
SLOPE = 0.78            # the slant of the shape's two ends, 38 degrees
HEIGHT = 415            # the shape's height, the same for every word
TOP = 69                # from the shape's top to the capitals' top
SIDE = 185              # from the shape's ends to the first and last letters, at the capitals' middle
ROUND = HEIGHT / 6      # the radius of all four corners, before the shape is slanted

# The state each mark stands for, as the server names it.
# TWEAK40: See specs\20261217-050210-CREATEPOLL-TWEAKS for details.
STATES = [("INITIALIZED", "Finishing Set Up"), ("EDITING", "Set Up In Progress"), ("AWAITING APPROVAL", "Awaiting Approval"),
          ("REJECTED", "Rejected"), ("WAITING TO OPEN", "Voting Not Started"), ("OPEN", "Voting Started"),
          ("CLOSED", "Voting Ended"), ("ARCHIVED", "Hidden")]

def live():
    """The Go Live mark (section 4 of the brand marks' instructions) with the one word "Live", its letters half as large
    again and with less button around them."""
    slant, track, kern = 0.19, -24, {"Li": 6.8, "iv": 9.6, "ve": 10}
    height, pad, size = 560, 270, 1.5 * S
    font = instantiateVariableFont(TTFont("src/public/fonts/oswald-latin.woff2"), {"wght": 700})
    gs, cm = font.getGlyphSet(), font.getBestCmap()
    rec, x = RecordingPen(), 0.0
    for i, ch in enumerate("Live"):
        gs[cm[ord(ch)]].draw(TransformPen(rec, (size, 0, size * slant, -size, x, 0)))
        x += gs[cm[ord(ch)]].width * size + 1.5 * (track + kern.get("Live"[i:i + 2], 0))
    b = BoundsPen(None); rec.replay(b); x0, _, x1, _ = b.bounds
    n = lambda v: ("%.1f" % v).rstrip("0").rstrip(".")
    width = n(x1 - x0 + 2 * pad)
    p = SVGPathPen(None, ntos=n)
    rec.replay(TransformPen(p, (1, 0, 0, 1, pad - x0, (height + 1.5 * CAP) / 2)))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" role="img" aria-label="Live" focusable="false">'
            f'<title>Live</title><rect width="{width}" height="{height}" rx="{n(height / 2)}" style="fill:var(--crowdpoll-color-alternate-control,#FFCD50)"/>'
            f'<path style="fill:var(--crowdpoll-color-on-alternate-control,#000000)" d="{p.getCommands()}"/></svg>')

def script(states, live_svg):
    """stateMarks.js: the drawings, to whole units, which is a twentieth of a pixel at the size they are shown."""
    whole = lambda d: re.sub(r"-?\d+\.\d+", lambda m: str(round(float(m[0]))), d)
    box = lambda svg: re.search(r'viewBox="([^"]+)"', svg)[1]
    paths = lambda svg: [whole(d) for d in re.findall(r' d="([^"]+)"', svg)]
    rows = []
    for state, svg in states:
        outline, letters = paths(svg)
        rows.append(f"    {json.dumps(state)}: {{\n      viewBox: {json.dumps(box(svg))},\n      shape: {json.dumps(outline)},\n      letters: {json.dumps(letters)}\n    }}")
    live_row = f"{{\n    viewBox: {json.dumps(box(live_svg))},\n    letters: {json.dumps(paths(live_svg)[0])}\n  }}"
    return JS.replace("@STATES@", ",\n".join(rows)).replace("@LIVE@", live_row)

JS = """/**
 * The marks of the poll list's rows on /manage and /admin (devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md, section 5):
 * one for each poll state, white on the text colour around it, and "Live" in the Go Live button's colours.
 * The drawings are generated; change the generator that section names, not this file.
 */
(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var STATES = {
@STATES@
  };
  var LIVE = @LIVE@;

  function shape(name, attributes) {
    var node = document.createElementNS(SVG_NS, name);
    Object.keys(attributes).forEach(function (key) { node.setAttribute(key, attributes[key]); });
    return node;
  }

  /** A poll state's mark, as decoration beside words that say the same; null for a state that has none. */
  function state(name) {
    var mark = Object.prototype.hasOwnProperty.call(STATES, name) ? STATES[name] : null;
    if (!mark) return null;
    var svg = shape("svg", { "class": "state-mark", viewBox: mark.viewBox, "aria-hidden": "true", focusable: "false" });
    svg.append(
      shape("path", { fill: "currentColor", d: mark.shape }),
      shape("path", { fill: "#FFFFFF", d: mark.letters })
    );
    return svg;
  }

  /** The Live mark, named "Live": nothing beside it says so in words. */
  function live() {
    var size = LIVE.viewBox.split(" ");
    var svg = shape("svg", { "class": "live-mark", viewBox: LIVE.viewBox, role: "img", "aria-label": "Live", focusable: "false" });
    svg.append(
      shape("rect", { width: size[2], height: size[3], rx: String(Number(size[3]) / 2), style: "fill:var(--crowdpoll-color-alternate-control,#FFCD50)" }),
      shape("path", { style: "fill:var(--crowdpoll-color-on-alternate-control,#000000)", d: LIVE.letters })
    );
    return svg;
  }

  window.StateMarks = { state: state, live: live };
})();
"""

def mark(words, label):
    font = instantiateVariableFont(TTFont("src/public/fonts/oswald-latin.woff2"), {"wght": WEIGHT})
    gs, cm = font.getGlyphSet(), font.getBestCmap()
    letters, x = RecordingPen(), 0.0
    for ch in "".join(words):
        gs[cm[ord(ch)]].draw(TransformPen(letters, (S, 0, 0, -S, x, 0)))
        x += gs[cm[ord(ch)]].width * S + TRACK
    b = BoundsPen(None); letters.replay(b); left, _, right, _ = b.bounds
    base, middle = TOP + CAP, TOP + CAP / 2
    w, h, k = right - left + 2 * SIDE, HEIGHT, ROUND * 0.4477
    c = ROUND
    outline = RecordingPen()
    outline.moveTo((c, 0)); outline.lineTo((w - c, 0)); outline.curveTo((w - k, 0), (w, k), (w, c))
    outline.lineTo((w, h - c)); outline.curveTo((w, h - k), (w - k, h), (w - c, h))
    outline.lineTo((c, h)); outline.curveTo((k, h), (0, h - k), (0, h - c))
    outline.lineTo((0, c)); outline.curveTo((0, k), (k, 0), (c, 0)); outline.closePath()
    # Both slants turn about the middle of the capitals, so the letters stay centred between the ends.
    lean = lambda slope, dx, dy: (1, 0, -slope, 1, dx + slope * (middle - dy), dy)
    b = BoundsPen(None); outline.replay(TransformPen(b, lean(SLOPE, 0, 0))); x0, _, x1, _ = b.bounds
    n = lambda v: ("%.1f" % v).rstrip("0").rstrip(".")
    shape, text = SVGPathPen(None, ntos=n), SVGPathPen(None, ntos=n)
    outline.replay(TransformPen(shape, lean(SLOPE, -x0, 0)))
    letters.replay(TransformPen(text, lean(SLANT, SIDE - left - x0, base)))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n(x1 - x0)} {HEIGHT}" role="img" aria-label="{label}" focusable="false">'
            f'<title>{label}</title><path style="fill:var(--crowdpoll-green-100-percent,#2C6A46)" d="{shape.getCommands()}"/>'
            f'<path style="fill:#FFFFFF" d="{text.getCommands()}"/></svg>')

def write(path, text):
    with open(path, "w", encoding="utf-8", newline="\n") as out: out.write(text)

if __name__ == "__main__":
    asked = sys.argv[1]
    if asked == "--live":
        sys.stdout.write(live())
    elif asked == "--all":
        here = os.path.dirname(os.path.abspath(__file__))
        drawn = [(state, words, mark(words.split(), words)) for state, words in STATES]
        for state, words, svg in drawn: write(os.path.join(here, "state-mark-" + words.lower().replace(" ", "-") + ".svg"), svg)
        write(os.path.join(here, "state-mark-live.svg"), live())
        write("src/public/stateMarks.js", script([(state, svg) for state, _, svg in drawn], live()))
    else:
        sys.stdout.write(mark(asked.split(), asked))
