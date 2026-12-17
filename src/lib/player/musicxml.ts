import type { ParsedScore, ScoreItem } from "./score";

const STEP: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const text = (el: Element | null | undefined): string => el?.textContent?.trim() ?? "";

/** Parses the first part, voice 1, of an uncompressed MusicXML score. Runs in the browser only. */
export const parseMusicXml = (source: string): ParsedScore => {
  const doc = new DOMParser().parseFromString(source, "application/xml");
  if (doc.querySelector("parsererror")) throw new Error("El XML no se pudo leer.");
  const part = doc.querySelector("part");
  if (!part) throw new Error("No encontré ninguna parte en el MusicXML.");

  const items: ScoreItem[] = [];
  let divisions = 1;
  let num = 4;
  let den = 4;
  let gotTime = false;
  let bpm: number | null = null;
  let last: Extract<ScoreItem, { type: "n" }> | null = null;
  const title =
    text(doc.querySelector("work-title")) || text(doc.querySelector("movement-title")) || "Partitura";

  for (const measure of part.querySelectorAll(":scope > measure")) {
    const barlines = [...measure.querySelectorAll(":scope > barline")];
    const isLeft = (b: Element): boolean => (b.getAttribute("location") ?? "right") === "left";

    for (const b of barlines.filter(isLeft)) {
      if (b.querySelector("repeat")?.getAttribute("direction") === "forward") items.push({ type: "rs" });
      const ending = b.querySelector("ending");
      if (ending?.getAttribute("type") === "start") {
        const ns = (ending.getAttribute("number") ?? "")
          .split(/[,\s]+/)
          .map(Number)
          .filter((x) => Number.isInteger(x) && x > 0);
        items.push({ type: "end", ns: ns.length ? ns : [1] });
      }
    }

    for (const el of measure.children) {
      const tag = el.tagName;
      if (tag === "backup") break;
      if (tag === "forward") {
        const dur = Number(text(el.querySelector("duration")) || 0) / divisions / 4;
        if (dur > 0) items.push({ type: "r", dur });
        last = null;
        continue;
      }
      if (tag === "attributes") {
        const d = el.querySelector("divisions");
        if (d) divisions = Number(text(d));
        const beats = el.querySelector("time beats");
        const beatType = el.querySelector("time beat-type");
        if (beats && beatType && !gotTime) {
          num = parseInt(text(beats), 10);
          den = Number(text(beatType));
          gotTime = true;
        }
      } else if (tag === "direction" || tag === "sound") {
        const sound = tag === "sound" ? el : el.querySelector("sound[tempo]");
        const tempo = sound?.getAttribute("tempo");
        if (tempo && bpm === null) bpm = Number(tempo);
      } else if (tag === "note") {
        if (el.querySelector("chord") || el.querySelector("grace")) continue;
        const voice = el.querySelector("voice");
        if (voice && text(voice) !== "1") continue;
        const dur = Number(text(el.querySelector("duration")) || 0) / divisions / 4;
        if (!dur) continue;
        if (el.querySelector("rest")) {
          items.push({ type: "r", dur });
          last = null;
          continue;
        }
        const pitch = el.querySelector("pitch");
        if (!pitch) continue;
        const midi =
          (Number(text(pitch.querySelector("octave"))) + 1) * 12 +
          STEP[text(pitch.querySelector("step"))] +
          Number(text(pitch.querySelector("alter")) || 0);
        const tieStop = [...el.querySelectorAll("tie")].some((t) => t.getAttribute("type") === "stop");
        if (tieStop && last && last.midi === midi) {
          last.dur += dur;
          continue;
        }
        last = { type: "n", midi, dur };
        items.push(last);
      }
    }

    items.push({ type: "bar" });
    for (const b of barlines.filter((b) => !isLeft(b))) {
      if (b.querySelector("repeat")?.getAttribute("direction") === "backward") items.push({ type: "re" });
    }
  }

  return { title, items, num, den, bpm: Math.round(bpm ?? 100), unit: 0.25 };
};
