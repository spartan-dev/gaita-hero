// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeAudioContext, fakeMedia } from "@/test/fake-audio";
import { parseAbc } from "../abc";
import { DEFAULT_SETTINGS } from "../settings";
import { buildSong } from "../song";
import { createEngine } from "./engine";

const settings = (patch: Partial<typeof DEFAULT_SETTINGS> = {}) => ({ ...DEFAULT_SETTINGS, ...patch, mp3Offset: 0 });

/** Advances the fake audio clock and the scheduler timer together, 20 ms per step. */
const run = (ms: number): void => {
  const ctx = FakeAudioContext.last;
  for (let t = 0; t < ms; t += 20) {
    if (ctx) ctx.currentTime += 0.02;
    vi.advanceTimersByTime(20);
  }
};

beforeEach(() => {
  vi.useFakeTimers();
  FakeAudioContext.initialState = "running";
  vi.stubGlobal("AudioContext", FakeAudioContext);
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);
  URL.createObjectURL = () => "blob:silent";
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("engine with blocked audio", () => {
  it("stops and reports blocked audio so the next tap retries", () => {
    // Given a context that cannot start
    FakeAudioContext.initialState = "suspended";
    const engine = createEngine(fakeMedia());
    const blocked: boolean[] = [];
    engine.onAudioBlocked((b) => blocked.push(b));
    engine.setSong(buildSong(parseAbc("L:1/4\nK:G\nG A B"), 0), 67);
    engine.update(settings());

    // When the user taps play and the audio stays suspended
    engine.play();
    vi.advanceTimersByTime(1300);

    // Then the engine reports it, stops, and a new tap tries to resume again
    expect(blocked).toEqual([true]);
    expect(engine.isPlaying()).toBe(false);
    engine.toggle();
    expect(engine.isPlaying()).toBe(true);
    expect(FakeAudioContext.last?.resumeCalls).toBe(2);
  });
});

describe("engine mp3 handling", () => {
  it("ends an open mark when playback starts", () => {
    const engine = createEngine(fakeMedia());
    engine.setSong(buildSong(parseAbc("L:1/4\nK:G\nG A B"), 0), 67);
    engine.update(settings());
    engine.setMp3("blob:track");
    expect(engine.startMark()).toBe(true);
    engine.play();
    expect(engine.isMarking()).toBe(false);
  });

  it("ends an open mark when a new mp3 loads", () => {
    const engine = createEngine(fakeMedia());
    engine.setSong(buildSong(parseAbc("L:1/4\nK:G\nG A B"), 0), 67);
    engine.update(settings());
    engine.setMp3("blob:track");
    engine.startMark();
    engine.setMp3("blob:other");
    expect(engine.isMarking()).toBe(false);
  });

  it("keeps the mp3 silent during the count-in, then starts it at the offset", () => {
    // Given an mp3 whose melody starts at 0 s and a one-bar count-in
    const media = fakeMedia();
    media.currentTime = 42;
    const engine = createEngine(media);
    engine.setSong(buildSong(parseAbc("L:1/4\nM:2/4\nK:G\nG A | B c |"), 0), 67);
    engine.update(settings({ countIn: true }));
    engine.setMp3("blob:track");

    // When play starts
    engine.play();

    // Then the mp3 does not play from its old position
    expect(media.playCalls).toEqual([]);
    run(1500);
    expect(media.playCalls.length).toBe(1);
    expect(media.playCalls[0]).toBeLessThan(0.3);
  });

  it("does not play the mp3 below 25 % speed", () => {
    const media = fakeMedia();
    const engine = createEngine(media);
    engine.setSong(buildSong(parseAbc("L:1/4\nK:G\nG A B c"), 0), 67);
    engine.update(settings({ countIn: false, speed: 0.1 }));
    engine.setMp3("blob:track");
    engine.play();
    run(400);
    expect(media.playCalls).toEqual([]);
    expect(media.paused).toBe(true);
  });
});

describe("engine loop timing", () => {
  it("schedules the first note of each loop pass on time", () => {
    // Given a one-bar loop at a tempo whose bar end falls between scheduler ticks
    const engine = createEngine(fakeMedia());
    const song = buildSong(parseAbc("L:1/4\nM:2/4\nK:G\nG A | B c |"), 0);
    engine.setSong(song, 67);
    engine.update(settings({ countIn: false, metronome: false, bpm: 97, loop: { on: true, from: 1, to: 1 } }));

    // When the loop wraps once
    engine.play();
    run(1600);

    // Then the second G (392 Hz) starts exactly one bar after the first
    const gs = (FakeAudioContext.last?.started ?? [])
      .filter((s) => s.kind === "osc" && Math.abs(s.freq - 440 * 2 ** ((67 + 2 - 69) / 12)) < 0.01)
      .map((s) => s.at);
    const barSeconds = song.barLen * (60 / (97 * song.unit));
    expect(gs.length).toBeGreaterThanOrEqual(2);
    expect(gs[1] - gs[0]).toBeCloseTo(barSeconds, 5);
  });
});
