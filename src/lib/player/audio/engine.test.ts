// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseAbc } from "../abc";
import { DEFAULT_SETTINGS } from "../settings";
import { buildSong } from "../song";
import { createEngine } from "./engine";

/** Minimal Web Audio stand-in: a context that stays suspended, as on iOS with the silent switch on. */
class SuspendedContext {
  state = "suspended";
  currentTime = 0;
  destination = {};
  resumeCalls = 0;
  static last: SuspendedContext | null = null;
  constructor() {
    SuspendedContext.last = this;
  }
  resume(): Promise<void> {
    this.resumeCalls++;
    return new Promise(() => undefined);
  }
  close(): Promise<void> {
    return Promise.resolve();
  }
  private node() {
    const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} });
    return { connect() {}, start() {}, stop() {}, gain: param(), frequency: param(), Q: param(), type: "", onended: null, buffer: null };
  }
  createGain() { return this.node(); }
  createOscillator() { return this.node(); }
  createBiquadFilter() { return this.node(); }
  createBufferSource() { return this.node(); }
  createBuffer() { return {}; }
}

describe("engine with blocked audio", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("AudioContext", SuspendedContext);
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);
    URL.createObjectURL = () => "blob:silent";
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("stops and reports blocked audio so the next tap retries", () => {
    // Given a context that cannot start
    const engine = createEngine(document.createElement("audio"));
    const blocked: boolean[] = [];
    engine.onAudioBlocked((b) => blocked.push(b));
    engine.setSong(buildSong(parseAbc("L:1/4\nK:G\nG A B"), 0), 67);
    engine.update({ ...DEFAULT_SETTINGS, mp3Offset: 0 });

    // When the user taps play and the audio stays suspended
    engine.play();
    vi.advanceTimersByTime(1300);

    // Then the engine reports it, stops, and a new tap tries to resume again
    expect(blocked).toEqual([true]);
    expect(engine.isPlaying()).toBe(false);
    engine.toggle();
    expect(engine.isPlaying()).toBe(true);
    expect(SuspendedContext.last?.resumeCalls).toBe(2);
  });
});
