// The share card: the picture a link to the repository shows, 1200 by 630, in the dark theme only, since a link shows
// one picture whatever the reader's theme. It stands on one frame with the cards of my other projects, PersonaGen's
// among them, so the places below are that frame's and not choices made here: the wordmark top left, what nxk does
// under it, a figure in a box on the right, and a caption and the address along the bottom. The figure is 100 dots
// with one group of people lit, and its number comes from data/idea-counts.json.
import { r1, shares, plain, type Drawn, type Font, type Kit, type Theme } from "./kit.ts";
import type { IdeaCounts } from "./hundred.ts";
import { TRACK } from "./logo.ts";

/** data/card.json: the words of the share card. */
export interface CardWords {
  _about: string;
  statement: string;
  /** The kind of work, a key of `work` in idea-counts.json, whose people are lit. */
  lit: string;
  /** "{n} in 100 ...": the lit people, of 100. */
  label: string;
  caption: string;
  address: string;
}

const WIDTH = 1200,
  HEIGHT = 630;
const LEFT = 74; // the left edge of the wordmark, the statement and the caption
const RIGHT = 1128; // the right edge of the figure's box and of the address
const MARK = { size: 76, base: 115 }; // the wordmark: at this size its k stands about 38 px over the baseline
const BEARING = 0.05; // Genos's n starts this share of the size right of where its text is set
const SAY = { size: 62, base: 228, lh: 64.5, max: 520 }; // the statement, by its first baseline
const BOX = { x: 640, y: 92, h: 384 }; // the figure's box, as far as RIGHT
const DOT = 18; // a dot's width
const STEP = 32; // from one dot to the next
const TO_LABEL = 40; // from under the dots to the baseline of their line
const FOOT = 567; // the baseline of the caption and the address, level with the other cards'

export async function draw(data: { card: CardWords; "idea-counts": IdeaCounts }, t: Theme, k: Kit): Promise<Drawn> {
  const d = data.card;
  const counts = data["idea-counts"];
  if (!(d.lit in counts.work)) throw new Error(`card: no kind of work ${d.lit} in idea-counts.json`);
  // The lit people and everyone else, rounded to 100 as every figure rounds its people. hundred.ts's 100 would not
  // do: they are rounded for the opening figure, how a person goes online first and work last, so the people of one
  // kind of work among them can be one or two off its own share.
  const lit = counts.cells.filter((c) => c.work === d.lit).reduce((s, c) => s + c.n, 0);
  const [n] = shares([lit, counts.people - lit], 100);
  const label = d.label.replace("{n}", String(n));

  // its own ground, square to the corners: svgDoc's is rounded, and whatever shows the card crops it itself
  let svg = `<rect width="${WIDTH}" height="${HEIGHT}" fill="${t.ground}"/>`;

  // the wordmark as the logo sets it, moved left by the n's bearing so its stem stands on the frame's left edge
  const mark: Font = { fam: "display", size: MARK.size, weight: 600 };
  const spacing = r1(TRACK * MARK.size);
  svg += k.text(LEFT - BEARING * MARK.size, MARK.base, "nxk", mark, { fill: t.aurora, spacing });

  // what nxk does
  const say: Font = { fam: "display", size: SAY.size, weight: 500 };
  svg += k.text(LEFT, SAY.base, await k.wrap(d.statement, say, SAY.max), say, { fill: t.ink, lh: SAY.lh });

  // The 100 dots and their line, centred in the box; nothing in the line descends, so the two end on its baseline.
  // Where a dot is says nothing, only how many are lit: each lit one is 37 places on from the last, round and round,
  // and 37 shares no factor with 100, so no two fall on one dot and they spread over the whole square, the same in
  // every build.
  const side = 9 * STEP + DOT;
  const mid = (BOX.x + RIGHT) / 2;
  const gx = mid - side / 2,
    gy = BOX.y + (BOX.h - side - TO_LABEL) / 2;
  const on = new Set(Array.from({ length: n }, (_, i) => (i * 37 + 11) % 100));
  for (let i = 0; i < 100; i++)
    svg += `<circle cx="${r1(gx + DOT / 2 + (i % 10) * STEP)}" cy="${r1(gy + DOT / 2 + Math.floor(i / 10) * STEP)}" r="${DOT / 2}" fill="${on.has(i) ? t.aurora : t.line}"/>`;
  const line: Font = { fam: "mono", size: 19 };
  svg += k.text(mid, gy + side + TO_LABEL, label, line, { fill: t.ink2, accent: t.aurora, anchor: "middle" });

  // along the bottom: how many people there are, and where nxk lives
  svg += k.text(LEFT, FOOT, d.caption, { fam: "sans", size: 22 }, { fill: t.ink3 });
  svg += k.text(RIGHT, FOOT, d.address, { fam: "mono", size: 22 }, { fill: t.ink2, anchor: "end" });

  const desc = `${d.statement} Shown as 100 dots, ${n} of them lit: ${plain(label)}. ${d.caption}. ${d.address}`;
  return { width: WIDTH, height: HEIGHT, body: svg, fill: "none", title: "nxk", desc };
}
