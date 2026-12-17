/** Test doubles for the Web Audio and media boundary. Only the members the engine uses exist. */

type Param = {
  value: number;
  setValueAtTime: () => void;
  linearRampToValueAtTime: () => void;
  exponentialRampToValueAtTime: () => void;
  cancelScheduledValues: () => void;
};

const param = (): Param => ({
  value: 0,
  setValueAtTime: () => undefined,
  linearRampToValueAtTime: () => undefined,
  exponentialRampToValueAtTime: () => undefined,
  cancelScheduledValues: () => undefined,
});

export type StartedSource = { kind: string; freq: number; at: number };

export class FakeAudioContext {
  static initialState: "running" | "suspended" = "running";
  static last: FakeAudioContext | null = null;
  state: string = FakeAudioContext.initialState;
  currentTime = 0;
  destination = {};
  resumeCalls = 0;
  started: StartedSource[] = [];

  constructor() {
    FakeAudioContext.last = this;
  }

  resume(): Promise<void> {
    this.resumeCalls++;
    return this.state === "running" ? Promise.resolve() : new Promise(() => undefined);
  }

  close(): Promise<void> {
    return Promise.resolve();
  }

  private node(kind: string) {
    const frequency = param();
    return {
      connect: () => undefined,
      start: (at = 0) => {
        this.started.push({ kind, freq: frequency.value, at });
      },
      stop: () => undefined,
      gain: param(),
      frequency,
      Q: param(),
      type: "",
      onended: null,
      buffer: null,
    };
  }

  createGain() {
    return this.node("gain");
  }
  createOscillator() {
    return this.node("osc");
  }
  createBiquadFilter() {
    return this.node("filter");
  }
  createBufferSource() {
    return this.node("buffer");
  }
  createBuffer() {
    return {};
  }
}

export type FakeMedia = HTMLAudioElement & { playCalls: number[] };

/** A media element that records the currentTime of each play() call. */
export const fakeMedia = (): FakeMedia => {
  const media = {
    paused: true,
    currentTime: 0,
    duration: 600,
    volume: 1,
    playbackRate: 1,
    src: "",
    playCalls: [] as number[],
    play(): Promise<void> {
      media.paused = false;
      media.playCalls.push(media.currentTime);
      return Promise.resolve();
    },
    pause(): void {
      media.paused = true;
    },
    removeAttribute(): void {
      media.src = "";
    },
  };
  return media as unknown as FakeMedia;
};
