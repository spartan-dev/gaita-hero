/** Builds a short silent 8-bit WAV as an object URL. */
const silentWavUrl = (): string => {
  const n = 800;
  const bytes = new Uint8Array(44 + n);
  const view = new DataView(bytes.buffer);
  const write = (offset: number, s: string): void => {
    for (let i = 0; i < s.length; i++) bytes[offset + i] = s.charCodeAt(i);
  };
  write(0, "RIFF");
  view.setUint32(4, 36 + n, true);
  write(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 8000, true);
  view.setUint32(28, 8000, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  write(36, "data");
  view.setUint32(40, n, true);
  bytes.fill(128, 44);
  return URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
};

type AudioSessionNavigator = Navigator & { audioSession?: { type: string } };

let keepAlive: HTMLAudioElement | null = null;

/**
 * Unlocks audio on iOS. It must run inside a user gesture.
 * It sets the playback session, loops a silent track and plays a one-sample buffer.
 */
export const unlockAudio = (ctx: AudioContext): void => {
  try {
    const nav = navigator as AudioSessionNavigator;
    if (nav.audioSession) nav.audioSession.type = "playback";
  } catch {
    // Older browsers have no audioSession.
  }
  try {
    if (!keepAlive) {
      keepAlive = new Audio(silentWavUrl());
      keepAlive.loop = true;
    }
    keepAlive.play().catch(() => undefined);
  } catch {
    // The silent track is a best-effort helper.
  }
  try {
    const src = ctx.createBufferSource();
    src.buffer = ctx.createBuffer(1, 1, 22050);
    src.connect(ctx.destination);
    src.start(0);
  } catch {
    // A failed one-sample buffer does not block playback.
  }
};

export const pauseKeepAlive = (): void => {
  keepAlive?.pause();
};
