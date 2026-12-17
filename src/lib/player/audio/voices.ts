export type VoiceId = "synth-reed";

export type Voice = {
  id: VoiceId;
  label: string;
  /** Schedules one note and returns the sources, so the engine can stop them. */
  play: (ctx: AudioContext, out: AudioNode, freq: number, start: number, dur: number) => {
    sources: AudioScheduledSourceNode[];
    gain: GainNode;
  };
};

const synthReed: Voice = {
  id: "synth-reed",
  label: "Lengüeta sintética",
  play: (ctx, out, freq, start, dur) => {
    const saw = ctx.createOscillator();
    const square = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    saw.type = "sawtooth";
    square.type = "square";
    saw.frequency.value = freq;
    square.frequency.value = freq * 1.003;
    filter.type = "lowpass";
    filter.frequency.value = Math.min(6000, freq * 5);
    filter.Q.value = 2;
    const end = start + Math.max(0.05, dur * 0.93);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.2, start + 0.012);
    gain.gain.setValueAtTime(0.2, end - 0.03);
    gain.gain.linearRampToValueAtTime(0, end);
    saw.connect(filter);
    square.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    for (const o of [saw, square]) {
      o.start(start);
      o.stop(end + 0.02);
    }
    return { sources: [saw, square], gain };
  },
};

export const VOICES: readonly Voice[] = [synthReed];

export const getVoice = (id: string): Voice => VOICES.find((v) => v.id === id) ?? synthReed;
