import { loopRange, type LoopRange, type Song } from "../song";
import { ctxToSong, secondsPerWhole, songToCtx, type Anchor } from "./clock";
import { pauseKeepAlive, unlockAudio } from "./unlock";
import { getVoice, type VoiceId } from "./voices";

export type EngineSettings = {
  speed: number;
  bpm: number;
  metronome: boolean;
  countIn: boolean;
  voice: boolean;
  voiceId: VoiceId;
  drone: boolean;
  /** Semitones between written and sounding pitch of the guide voice. */
  tuning: number;
  loop: { on: boolean; from: number; to: number };
  volumes: { mp3: number; voice: number; metronome: number };
  mp3Offset: number;
};

export type Engine = {
  setSong: (song: Song, droneRootMidi: number) => void;
  update: (s: EngineSettings) => void;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  rewind: () => void;
  seek: (pos: number) => void;
  position: () => number;
  isPlaying: () => boolean;
  countInEnd: () => number;
  setMp3: (url: string | null) => void;
  startMark: () => boolean;
  finishMark: () => number;
  isMarking: () => boolean;
  onAudioBlocked: (cb: (blocked: boolean) => void) => void;
  onStateChange: (cb: () => void) => void;
  destroy: () => void;
};

const EPS = 1e-6;
const TICK_MS = 20;
const LOOK_AHEAD = 0.12;
const START_DELAY = 0.08;
const DRIFT_LIMIT = 0.2;
const SYNC_EVERY_TICKS = 5;
/** Below this rate some browsers (Firefox) mute media without an error, so the mp3 stays paused. */
const MIN_MP3_RATE = 0.25;

type Playing = { sources: AudioScheduledSourceNode[]; gain: GainNode };

const midiToFreq = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

type PitchPreservingAudio = HTMLAudioElement & {
  mozPreservesPitch?: boolean;
  webkitPreservesPitch?: boolean;
};

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

/** Creates the Web Audio player. It schedules the guide voice, metronome and drone, and syncs an mp3. */
export const createEngine = (audio: HTMLAudioElement): Engine => {
  const au = audio as PitchPreservingAudio;
  au.preservesPitch = true;
  au.mozPreservesPitch = true;
  au.webkitPreservesPitch = true;

  let ctx: AudioContext | null = null;
  let voiceGain: GainNode | null = null;
  let metroGain: GainNode | null = null;
  let droneGain: GainNode | null = null;
  let song: Song | null = null;
  let droneRoot = 67;
  let settings: EngineSettings | null = null;
  let playing = false;
  let pausedPos = 0;
  let playStartPos = 0;
  let anchor: Anchor = { songPos: 0, ctxTime: 0 };
  let nextNote = 0;
  let nextBeat = 0;
  let countEnd = 0;
  let nodes: Playing[] = [];
  let drone: OscillatorNode[] | null = null;
  let marking = false;
  let hasMp3 = false;
  let timer: ReturnType<typeof setInterval> | null = null;
  /** Audio time of a loop jump that is already scheduled ahead. The mp3 jumps when it arrives. */
  let loopJumpAt: number | null = null;
  let ticks = 0;
  let blockedCb: (blocked: boolean) => void = () => undefined;
  let stateCb: () => void = () => undefined;

  const spw = (): number => (song && settings ? secondsPerWhole(settings.bpm, song.unit) : 1);
  const speed = (): number => settings?.speed ?? 1;
  const toSong = (t: number): number => ctxToSong(anchor, t, spw(), speed());
  const toCtx = (x: number): number => songToCtx(anchor, x, spw(), speed());
  const now = (): number => (playing && ctx ? toSong(ctx.currentTime) : pausedPos);

  const applyVolumes = (): void => {
    if (!settings) return;
    au.volume = settings.volumes.mp3;
    if (!voiceGain || !metroGain || !droneGain) return;
    voiceGain.gain.value = settings.volumes.voice;
    droneGain.gain.value = settings.volumes.voice * 0.8;
    metroGain.gain.value = settings.volumes.metronome;
  };

  const ensureContext = (): AudioContext => {
    if (!ctx) {
      const Ctor = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
      if (!Ctor) throw new Error("This browser has no Web Audio support. Use a current browser.");
      ctx = new Ctor();
      voiceGain = ctx.createGain();
      metroGain = ctx.createGain();
      droneGain = ctx.createGain();
      for (const g of [voiceGain, metroGain, droneGain]) g.connect(ctx.destination);
      applyVolumes();
    }
    unlockAudio(ctx);
    const c = ctx;
    if (c.state !== "running") {
      c.resume()
        .then(() => {
          if (playing) anchor = { ...anchor, ctxTime: c.currentTime + START_DELAY };
        })
        .catch(() => undefined);
    }
    setTimeout(() => {
      const isBlocked = playing && c.state !== "running";
      blockedCb(isBlocked);
      if (isBlocked) {
        // Stop so the button reads "Tocar" again: the next tap is a new gesture that retries resume().
        pause();
        pausedPos = playStartPos;
      }
    }, 1200);
    return c;
  };

  const mp3CanPlay = (): boolean => speed() >= MIN_MP3_RATE;

  const endMark = (): void => {
    if (!marking) return;
    marking = false;
    au.pause();
  };

  const setRate = (): void => {
    try {
      au.playbackRate = Math.max(MIN_MP3_RATE, speed());
    } catch {
      // Some browsers reject extreme rates.
    }
  };

  const setAnchor = (pos: number, t: number, from = pos): void => {
    if (!song) return;
    anchor = { songPos: pos, ctxTime: t };
    const idx = song.notes.findIndex((n) => n.start >= from - EPS);
    nextNote = idx < 0 ? song.notes.length : idx;
    nextBeat = Math.ceil((pos - song.origin) / song.beatLen - EPS);
  };

  const track = (p: Playing): void => {
    nodes.push(p);
    p.sources[0].onended = () => {
      nodes = nodes.filter((x) => x !== p);
    };
  };

  const click = (c: AudioContext, t: number, accent: boolean): void => {
    if (!metroGain) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "square";
    o.frequency.value = accent ? 1760 : 1050;
    g.gain.setValueAtTime(accent ? 0.5 : 0.3, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    o.connect(g);
    g.connect(metroGain);
    o.start(t);
    o.stop(t + 0.06);
    track({ sources: [o], gain: g });
  };

  const stopNodes = (): void => {
    if (!ctx) return;
    const t = ctx.currentTime;
    for (const n of nodes) {
      try {
        n.gain.gain.cancelScheduledValues(t);
        n.gain.gain.setValueAtTime(0, t);
        for (const s of n.sources) s.stop(t + 0.01);
      } catch {
        // A source that already ended cannot stop again.
      }
    }
    nodes = [];
  };

  const droneOff = (): void => {
    if (!drone) return;
    for (const o of drone) {
      try {
        o.stop();
      } catch {
        // Already stopped.
      }
    }
    drone = null;
  };

  const droneOn = (): void => {
    droneOff();
    if (!ctx || !droneGain || !settings) return;
    const root = droneRoot + settings.tuning;
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    filter.type = "lowpass";
    filter.frequency.value = 900;
    g.gain.value = 0.08;
    drone = [-12, -24].map((k) => {
      const o = (ctx as AudioContext).createOscillator();
      o.type = "sawtooth";
      o.frequency.value = midiToFreq(root + k);
      o.connect(filter);
      o.start();
      return o;
    });
    filter.connect(g);
    g.connect(droneGain);
  };

  const currentLoop = (): LoopRange | null =>
    song && settings?.loop.on ? loopRange(song, settings.loop.from, settings.loop.to) : null;

  const syncAudio = (force: boolean): void => {
    if (!hasMp3 || !song || !settings || marking) return;
    if (!playing) {
      if (!au.paused) au.pause();
      return;
    }
    const target = settings.mp3Offset + now() * spw();
    setRate();
    if (!mp3CanPlay() || target < 0 || (au.duration && target >= au.duration)) {
      if (!au.paused) au.pause();
      return;
    }
    if (au.paused) {
      au.currentTime = target;
      au.play().catch(() => undefined);
    } else if (force || Math.abs(au.currentTime - target) > DRIFT_LIMIT) {
      au.currentTime = target;
    }
  };

  const schedule = (): void => {
    if (!ctx || !song || !settings) return;
    const c = ctx;
    const t = c.currentTime;
    const lp = currentLoop();
    scheduleUntil(c, t, lp);
    if (lp && loopJumpAt === null && toSong(t + LOOK_AHEAD) >= lp.end - EPS) {
      // Schedule the next loop pass ahead: anchor it at the exact audio time of the loop end.
      const jumpAt = toCtx(lp.end);
      setAnchor(lp.start, jumpAt);
      countEnd = Number.NEGATIVE_INFINITY;
      loopJumpAt = jumpAt;
      scheduleUntil(c, t, lp);
    }
    if (loopJumpAt !== null && t >= loopJumpAt) {
      loopJumpAt = null;
      syncAudio(true);
    }
    if (++ticks % SYNC_EVERY_TICKS === 0 && loopJumpAt === null) syncAudio(false);
    if (!lp && toSong(t) > song.total + song.beatLen) {
      pause();
      pausedPos = 0;
      stateCb();
    }
  };

  /** Schedules notes and clicks from the current cursors up to the look-ahead horizon. */
  const scheduleUntil = (c: AudioContext, t: number, lp: LoopRange | null): void => {
    if (!song || !settings) return;
    const horizon = toSong(t + LOOK_AHEAD);
    const limit = lp ? Math.min(horizon, lp.end) : horizon;
    const notes = song.notes;
    while (nextNote < notes.length && notes[nextNote].start < limit) {
      const n = notes[nextNote++];
      if (settings.voice && voiceGain) {
        const voice = getVoice(settings.voiceId);
        track(
          voice.play(c, voiceGain, midiToFreq(n.written + settings.tuning), Math.max(t, toCtx(n.start)), (n.dur * spw()) / speed()),
        );
      }
    }
    for (;;) {
      const b = song.origin + nextBeat * song.beatLen;
      if (b >= limit) break;
      if (settings.metronome || b < countEnd - EPS) {
        const q = (b - song.origin) / song.barLen;
        click(c, Math.max(t, toCtx(b)), Math.abs(q - Math.round(q)) < EPS);
      }
      nextBeat++;
    }
  };

  const play = (): void => {
    if (!song || !settings || playing) return;
    endMark();
    const c = ensureContext();
    let p = pausedPos;
    const lp = currentLoop();
    if (lp && (p < lp.start - EPS || p >= lp.end)) p = lp.start;
    if (p >= song.total - EPS) p = 0;
    playStartPos = p;
    const countIn = settings.countIn ? song.barLen : 0;
    countEnd = p;
    playing = true;
    setAnchor(p - countIn, c.currentTime + START_DELAY, p);
    loopJumpAt = null;
    if (settings.drone) droneOn();
    const target = settings.mp3Offset + (p - countIn) * spw();
    // A negative target means the melody starts later: the tick sync starts the mp3 at the right time.
    if (hasMp3 && target >= 0 && mp3CanPlay()) {
      setRate();
      au.currentTime = target;
      au.play()
        .then(() => {
          if (!playing || (settings && settings.mp3Offset + now() * spw() < 0)) au.pause();
        })
        .catch(() => undefined);
    }
    if (timer) clearInterval(timer);
    timer = setInterval(schedule, TICK_MS);
    schedule();
    stateCb();
  };

  const pause = (): void => {
    if (!playing) return;
    pausedPos = Math.max(0, now());
    playing = false;
    if (timer) clearInterval(timer);
    timer = null;
    stopNodes();
    droneOff();
    au.pause();
    pauseKeepAlive();
    stateCb();
  };

  /** Keeps the current position while the tempo or speed changes. */
  const retime = (apply: () => void): void => {
    if (playing && ctx) {
      const p = now();
      apply();
      anchor = { songPos: p, ctxTime: ctx.currentTime };
    } else apply();
  };

  return {
    setSong: (s, root) => {
      pause();
      song = s;
      droneRoot = root;
      pausedPos = Math.min(pausedPos, s.total);
    },
    update: (next) => {
      const prev = settings;
      retime(() => {
        settings = next;
      });
      applyVolumes();
      if (playing && prev) {
        if (prev.speed !== next.speed) setRate();
        if (prev.drone !== next.drone || prev.tuning !== next.tuning) {
          if (next.drone) droneOn();
          else droneOff();
        }
        if (prev.mp3Offset !== next.mp3Offset) syncAudio(true);
      }
    },
    play,
    pause,
    toggle: () => (playing ? pause() : play()),
    rewind: () => {
      const was = playing;
      pause();
      pausedPos = currentLoop()?.start ?? 0;
      if (was) play();
      stateCb();
    },
    seek: (pos) => {
      if (playing || !song) return;
      pausedPos = Math.max(0, Math.min(song.total, pos));
    },
    position: now,
    isPlaying: () => playing,
    countInEnd: () => countEnd,
    setMp3: (url) => {
      pause();
      endMark();
      stateCb();
      hasMp3 = url !== null;
      if (url) au.src = url;
      else au.removeAttribute("src");
    },
    startMark: () => {
      if (!hasMp3) return false;
      pause();
      marking = true;
      au.playbackRate = 1;
      au.currentTime = 0;
      au.play().catch(() => undefined);
      return true;
    },
    finishMark: () => {
      const offset = Math.round(au.currentTime * 100) / 100;
      au.pause();
      marking = false;
      return offset;
    },
    isMarking: () => marking,
    onAudioBlocked: (cb) => {
      blockedCb = cb;
    },
    onStateChange: (cb) => {
      stateCb = cb;
    },
    destroy: () => {
      pause();
      void ctx?.close();
      ctx = null;
    },
  };
};
