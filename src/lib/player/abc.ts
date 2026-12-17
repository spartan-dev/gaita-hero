import type { ParsedScore, ScoreItem } from "./score";

type Accidentals = Record<string, 1 | -1>;
type BarAccidentals = Record<string, number>;

const BASE: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const TONIC_FIFTHS: Readonly<Record<string, number>> = {
  C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, "F#": 6, "C#": 7, "G#": 8, "D#": 9, "A#": 10,
  F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6, Cb: -7, Fb: -8,
};

const modeOffset = (mode: string): number => {
  if (!mode) return 0;
  if (mode.startsWith("mix")) return -1;
  if (mode.startsWith("maj") || mode.startsWith("ion")) return 0;
  if (mode.startsWith("m") || mode.startsWith("aeo")) return -3;
  if (mode.startsWith("dor")) return -2;
  if (mode.startsWith("phr")) return -4;
  if (mode.startsWith("lyd")) return 1;
  if (mode.startsWith("loc")) return -5;
  return 0;
};

/** Returns the accidentals of an ABC key field, such as "Amin" or "Gmix". */
export const keyAccidentals = (key: string): Accidentals => {
  const acc: Accidentals = {};
  const v = (key || "").trim();
  if (/^Hp/.test(v)) return { F: 1, C: 1 };
  if (/^(HP|none)/i.test(v)) return acc;
  const m = v.match(/^([A-G])([#b]?)\s*([A-Za-z]*)/);
  if (!m) return acc;
  const fifths = Math.max(-7, Math.min(7, (TONIC_FIFTHS[m[1] + m[2]] ?? 0) + modeOffset(m[3].toLowerCase())));
  const order = fifths > 0 ? "FCGDAEB" : "BEADGCF";
  for (let i = 0; i < Math.abs(fifths); i++) acc[order[i]] = fifths > 0 ? 1 : -1;
  return acc;
};

const isDigit = (c: string | undefined): boolean => c !== undefined && /\d/.test(c);

/** Reads an ABC length multiplier such as "3/2", "/" or "2". Returns [multiplier, next index]. */
const parseLength = (s: string, start: number): [number, number] => {
  let j = start;
  let a = "";
  while (isDigit(s[j])) a += s[j++];
  const mul = a ? Number(a) : 1;
  let div = 1;
  if (s[j] === "/") {
    let slashes = 0;
    while (s[j] === "/") {
      slashes++;
      j++;
    }
    let b = "";
    while (isDigit(s[j])) b += s[j++];
    div = b ? Number(b) * 2 ** (slashes - 1) : 2 ** slashes;
  }
  return [mul / div, j];
};

type ReadNote = { midi: number; len: number; next: number };

const readNote = (s: string, start: number, keyAcc: Accidentals, barAcc: BarAccidentals): ReadNote | null => {
  let j = start;
  let alter = 0;
  let explicit = false;
  while (s[j] !== undefined && "^_=".includes(s[j])) {
    explicit = true;
    if (s[j] === "^") alter++;
    else if (s[j] === "_") alter--;
    else alter = 0;
    j++;
  }
  const letter = s[j];
  if (!letter || !/[A-Ga-g]/.test(letter)) return null;
  j++;
  let octave = letter === letter.toUpperCase() ? 0 : 1;
  while (s[j] === "'" || s[j] === ",") {
    octave += s[j] === "'" ? 1 : -1;
    j++;
  }
  const up = letter.toUpperCase();
  const barKey = up + octave;
  let semi: number;
  if (explicit) {
    barAcc[barKey] = alter;
    semi = alter;
  } else {
    semi = barKey in barAcc ? barAcc[barKey] : (keyAcc[up] ?? 0);
  }
  const [len, next] = parseLength(s, j);
  return { midi: 60 + octave * 12 + BASE[up] + semi, len, next };
};

const DEFAULT_TUPLET_Q: Readonly<Record<number, number>> = { 2: 3, 3: 2, 4: 3, 6: 2, 8: 3 };

/** Expands an ending label such as "1", "1,3" or "2-4" into pass numbers. */
const endingPasses = (label: string): number[] => {
  const passes: number[] = [];
  for (const part of label.split(",")) {
    const [a, b] = part.split("-").map(Number);
    if (!Number.isFinite(a) || a < 1) continue;
    const last = Number.isFinite(b) && b >= a ? b : a;
    for (let k = a; k <= last; k++) passes.push(k);
  }
  return passes.length ? passes : [1];
};

/** Parses the first tune of an ABC text into a flat list of score items. Later tunes are ignored. */
export const parseAbc = (text: string): ParsedScore => {
  let title = "";
  let body = "";
  let tunes = 0;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/%.*$/, "");
    const f = line.match(/^([A-Za-z+]):(.*)$/);
    if (f) {
      const k = f[1];
      if (k === "X" && ++tunes > 1) break;
      const v = f[2].trim();
      if (k === "T") {
        if (!title) title = v;
      } else if ("KLMQ".includes(k)) body += `[${k}:${v}]`;
      continue;
    }
    body += line + " ";
  }

  const s = body;
  const n = s.length;
  const items: ScoreItem[] = [];
  const meta = { num: 4, den: 4, bpm: 100, unit: 0.25 };
  let i = 0;
  let num = 4;
  let den = 4;
  let unitLen: number | null = null;
  let keyAcc: Accidentals = {};
  let barAcc: BarAccidentals = {};
  let gotMeter = false;
  let gotTempo = false;
  let nextMult = 1;
  let tuplet: { f: number; n: number } | null = null;
  let tie = false;

  const field = (k: string, v: string): void => {
    if (k === "K") {
      keyAcc = keyAccidentals(v);
      barAcc = {};
    } else if (k === "L") {
      const m = v.match(/(\d+)\/(\d+)/);
      if (m) unitLen = Number(m[1]) / Number(m[2]);
    } else if (k === "M") {
      let a = 4;
      let b = 4;
      if (/^C\|/.test(v)) {
        a = 2;
        b = 2;
      } else {
        const m = v.match(/(\d+)\/(\d+)/);
        if (m) {
          a = Number(m[1]);
          b = Number(m[2]);
        }
      }
      num = a;
      den = b;
      if (!gotMeter) {
        meta.num = a;
        meta.den = b;
        gotMeter = true;
      }
    } else if (k === "Q" && !gotTempo) {
      const m = v.match(/(\d+)\/(\d+)\s*=\s*(\d+)/);
      if (m) {
        meta.unit = Number(m[1]) / Number(m[2]);
        meta.bpm = Number(m[3]);
        gotTempo = true;
      } else {
        const m2 = v.match(/(\d+)/);
        if (m2) {
          meta.bpm = Number(m2[1]);
          gotTempo = true;
        }
      }
    }
  };

  const unit = (): number => {
    if (unitLen === null) unitLen = num / den < 0.75 ? 1 / 16 : 1 / 8;
    return unitLen;
  };

  const duration = (len: number): number => {
    let d = len * unit() * nextMult;
    nextMult = 1;
    if (tuplet) {
      d *= tuplet.f;
      if (--tuplet.n <= 0) tuplet = null;
    }
    return d;
  };

  const lastPlayable = (): Extract<ScoreItem, { type: "n" | "r" }> | null => {
    for (let k = items.length - 1; k >= 0; k--) {
      const it = items[k];
      if (it.type === "n" || it.type === "r") return it;
    }
    return null;
  };

  const pushNote = (midi: number, len: number): void => {
    const d = duration(len);
    const prev = lastPlayable();
    if (tie && prev && prev.type === "n" && prev.midi === midi) prev.dur += d;
    else items.push({ type: "n", midi, dur: d });
    tie = false;
  };

  const ending = (): void => {
    let label = "";
    while (/[,\-\d]/.test(s[i] ?? "")) label += s[i++];
    items.push({ type: "end", ns: endingPasses(label) });
  };

  while (i < n) {
    const c = s[i];
    if (c === '"' || c === "!" || c === "+" || c === "{") {
      const e = s.indexOf(c === "{" ? "}" : c, i + 1);
      i = e < 0 ? n : e + 1;
      continue;
    }
    if (c === "[") {
      const f = s.slice(i, i + 80).match(/^\[([A-Za-z]):([^\]]*)\]/);
      if (f) {
        field(f[1], f[2].trim());
        i += f[0].length;
        continue;
      }
      if (isDigit(s[i + 1])) {
        i++;
        ending();
        continue;
      }
      if (s[i + 1] === "|") {
        items.push({ type: "bar" });
        barAcc = {};
        i += 2;
        continue;
      }
      const e = s.indexOf("]", i + 1);
      if (e < 0) {
        i++;
        continue;
      }
      // Chord: keep the first note only.
      const inner = s.slice(i + 1, e);
      let got: ReadNote | null = null;
      for (let k = 0; k < inner.length && !got; k++) got = readNote(inner, k, keyAcc, barAcc);
      const [mul, j] = parseLength(s, e + 1);
      i = j;
      if (got) pushNote(got.midi, got.len * mul);
      continue;
    }
    if (c === "|" || c === ":") {
      let j = i;
      while (j < n && /[|:\]]/.test(s[j])) j++;
      const tok = s.slice(i, j);
      i = j;
      if (tok === ":") continue;
      items.push({ type: "bar" });
      barAcc = {};
      if (tok.startsWith(":")) items.push({ type: "re" });
      if (tok.length > 1 && tok.endsWith(":")) items.push({ type: "rs" });
      if (s[i] === "[" && isDigit(s[i + 1])) i++;
      if (isDigit(s[i])) ending();
      continue;
    }
    if (c === "(") {
      if (isDigit(s[i + 1])) {
        const p = Number(s[i + 1]);
        i += 2;
        let q: number | null = null;
        if (s[i] === ":") {
          i++;
          let d = "";
          while (isDigit(s[i])) d += s[i++];
          if (d) q = Number(d);
          if (s[i] === ":") {
            i++;
            while (isDigit(s[i])) i++;
          }
        }
        q = q ?? DEFAULT_TUPLET_Q[p] ?? 2;
        tuplet = { f: q / p, n: p };
      } else i++;
      continue;
    }
    if (c === ">" || c === "<") {
      let k = 0;
      while (s[i] === c) {
        k++;
        i++;
      }
      const prev = lastPlayable();
      const longer = 2 - 0.5 ** k;
      const shorter = 0.5 ** k;
      if (prev) {
        prev.dur *= c === ">" ? longer : shorter;
        nextMult = c === ">" ? shorter : longer;
      }
      continue;
    }
    if (c === "-") {
      tie = true;
      i++;
      continue;
    }
    if (c === "z" || c === "x") {
      const [m, j] = parseLength(s, i + 1);
      i = j;
      items.push({ type: "r", dur: duration(m) });
      tie = false;
      continue;
    }
    if (c === "Z") {
      const [m, j] = parseLength(s, i + 1);
      i = j;
      items.push({ type: "r", dur: (m * num) / den });
      continue;
    }
    const note = readNote(s, i, keyAcc, barAcc);
    if (note) {
      pushNote(note.midi, note.len);
      i = note.next;
      continue;
    }
    i++;
  }

  return { title: title || "Sin título", items, ...meta };
};
