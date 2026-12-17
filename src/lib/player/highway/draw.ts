import { fingeringFor } from "../instruments/registry";
import type { Instrument } from "../instruments/types";
import { noteNameEn, noteNameEs } from "../notes";
import type { LoopRange, Song } from "../song";
import type { HighwayLayout } from "./layout";

export type HighwayColors = Record<"panel" | "ink" | "mut" | "line" | "acc" | "bad" | "wine", string>;

const FONT = "Inter, system-ui, sans-serif";

const roundRect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void => {
  g.beginPath();
  const radius = Math.min(r, w / 2, h / 2);
  if (g.roundRect) g.roundRect(x, y, w, h, radius);
  else g.rect(x, y, w, h);
};

/** Draws one frame of the scrolling tablature. Size is in CSS pixels; the caller sets the DPR transform. */
export const drawHighway = (
  g: CanvasRenderingContext2D,
  p: {
    song: Song;
    inst: Instrument;
    alts: readonly string[];
    pos: number;
    width: number;
    height: number;
    layout: HighwayLayout;
    colors: HighwayColors;
    loop: LoopRange | null;
  },
): void => {
  const { song, inst, alts, pos, width: W, height: H, layout: L, colors: C, loop } = p;
  const px = L.pxPerWhole;
  const hx = L.hitX;
  const X = (t: number): number => hx + (t - pos) * px;
  const t0 = pos - (hx - L.labelWidth) / px;
  const t1 = pos + (W - hx) / px;
  const rh = L.laneHeight;
  const firstTop = L.laneTop(0);

  g.clearRect(0, 0, W, H);

  if (loop) {
    const x0 = Math.max(L.labelWidth, X(loop.start));
    g.fillStyle = C.acc;
    g.globalAlpha = 0.08;
    g.fillRect(x0, 0, X(loop.end) - x0, H);
    g.globalAlpha = 1;
  }

  g.fillStyle = C.line;
  for (let r = 0; r < L.lanes; r++) g.fillRect(L.labelWidth, L.laneTop(r) + rh / 2 - 0.5, W - L.labelWidth, 1);

  g.globalAlpha = 0.5;
  for (let k = Math.ceil((t0 - song.origin) / song.beatLen); ; k++) {
    const b = song.origin + k * song.beatLen;
    if (b > t1) break;
    g.fillRect(X(b), L.bottom + 2, 1, 6);
  }
  g.globalAlpha = 1;

  g.font = `600 11px ${FONT}`;
  song.bars.forEach((b, k) => {
    if (b < t0 || b > t1) return;
    const x = X(b);
    g.fillStyle = C.line;
    g.fillRect(x, L.top, 1.5, L.bottom - L.top);
    if (k < song.bars.length - 1) {
      g.fillStyle = C.mut;
      g.fillText(String(k + 1), x + 3, H - 6);
    }
  });

  for (const n of song.notes) {
    if (n.start + n.dur < t0 || n.start > t1) continue;
    const x0 = X(n.start) + 1.5;
    const w = Math.max(4, n.dur * px - 3);
    const active = pos >= n.start && pos < n.start + n.dur;
    const past = n.start + n.dur <= pos;
    const f = fingeringFor(inst, n.written, alts);
    g.globalAlpha = past ? 0.28 : 1;
    if (!f) {
      g.fillStyle = C.bad;
      roundRect(g, x0, firstTop, w, L.bottom - firstTop, 6);
      g.fill();
      g.fillStyle = "#fff";
      g.font = `700 15px ${FONT}`;
      if (w > 10) g.fillText("?", x0 + w / 2 - 4, L.laneTop(Math.floor(L.lanes / 2)));
    } else {
      for (let r = 0; r < L.lanes; r++) {
        const y = L.laneTop(r) + rh * 0.17;
        const h = rh * 0.66;
        if (f[r] === "1") {
          g.fillStyle = active ? C.acc : C.ink;
          roundRect(g, x0, y, w, h, h / 2);
          g.fill();
        } else {
          g.strokeStyle = C.mut;
          g.lineWidth = 1.2;
          roundRect(g, x0 + 0.6, y + 0.6, w - 1.2, h - 1.2, h / 2);
          g.stroke();
        }
      }
    }
    if (w > 12) {
      g.save();
      g.beginPath();
      g.rect(x0, 0, w, L.top);
      g.clip();
      g.fillStyle = f ? (active ? C.acc : C.ink) : C.bad;
      g.font = `700 ${w > 40 ? 14 : 12}px ${FONT}`;
      const label = w > 58 ? `${noteNameEn(n.written)} ${noteNameEs(n.written)}` : noteNameEn(n.written);
      g.fillText(label, x0 + 2, 17);
      g.restore();
    }
  }
  g.globalAlpha = 1;

  g.fillStyle = C.panel;
  g.fillRect(0, 0, L.labelWidth, H);
  g.fillStyle = C.mut;
  g.font = `600 12px ${FONT}`;
  inst.holeLabels.forEach((label, r) => g.fillText(label, 6, L.laneTop(r) + rh / 2 + 4));

  g.fillStyle = C.wine;
  g.fillRect(hx - 1.5, L.top - 4, 3, L.bottom - L.top + 8);
  g.beginPath();
  g.moveTo(hx - 7, L.top - 8);
  g.lineTo(hx + 7, L.top - 8);
  g.lineTo(hx, L.top);
  g.fill();
};
