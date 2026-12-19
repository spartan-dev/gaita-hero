"use client";

import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { browser } from "react-dom";
import { createEngine, type Engine, type EngineSettings } from "@/lib/player/audio/engine";
import { DEMOS } from "@/lib/player/demos";
import { drawHighway, type HighwayColors } from "@/lib/player/highway/draw";
import { computeLayout } from "@/lib/player/highway/layout";
import { getInstrument } from "@/lib/player/instruments/registry";
import { createObjectUrlSlot } from "@/lib/object-url";
import { noteNameWithOctave } from "@/lib/player/notes";
import { panelInfo, type PanelInfo } from "@/lib/player/panel";
import { parseScoreText } from "@/lib/player/parse";
import type { ParsedScore } from "@/lib/player/score";
import { browserStorage, loadSettings, saveSettings, type PlayerSettings } from "@/lib/player/settings";
import { buildSong, loopRange, outOfRange } from "@/lib/player/song";
import { autoTranspose } from "@/lib/player/transpose";
import { Chanter } from "./Chanter";
import { Controls } from "./Controls";
import { FingeringChart } from "./FingeringChart";
import { Mp3Card } from "./Mp3Card";
import { SongInput } from "./SongInput";
import { SongStatus } from "./SongStatus";
import { TuningCard } from "./TuningCard";
import "./player.css";

type Props = {
  /** Score text to load first. Without it, the player loads the last saved ABC or the first demo. */
  initialSource?: string;
  savedTitle?: string;
  /** Key for the per-song mp3 offset. */
  songKey: string;
  /** Shows the paste box and the file picker. Defaults to true. */
  editable?: boolean;
};

type LoadResult = { score: ParsedScore | null; error: string | null };

const MXL_MESSAGE = "El .mxl viene comprimido: expórtalo como MusicXML sin comprimir (.musicxml).";

const tryParse = (text: string): LoadResult => {
  if (!text.trim()) return { score: null, error: MXL_MESSAGE };
  try {
    return { score: parseScoreText(text), error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { score: null, error: `No pude leer la partitura: ${message}` };
  }
};

const readColors = (probe: HTMLElement): HighwayColors => {
  const read = (v: string): string => {
    probe.style.color = `var(${v})`;
    return getComputedStyle(probe).color;
  };
  return {
    panel: read("--panel"),
    ink: read("--ink"),
    mut: read("--mut"),
    line: read("--line"),
    acc: read("--acc"),
    bad: read("--bad"),
    wine: read("--wine"),
  };
};

const toEngineSettings = (s: PlayerSettings, songKey: string): EngineSettings => ({
  speed: s.speed,
  bpm: s.bpm,
  metronome: s.metronome,
  countIn: s.countIn,
  voice: s.voice,
  voiceId: s.voiceId,
  drone: s.drone,
  tuning: s.tuning,
  loop: s.loop,
  volumes: {
    voice: s.volumes.voice * s.masterVolume,
    metronome: s.volumes.metronome * s.masterVolume,
    mp3: s.volumes.mp3 * s.masterVolume,
  },
  mp3Offset: s.mp3Offsets[songKey] ?? 0,
});

const samePanel = (a: PanelInfo, b: PanelInfo): boolean =>
  a.name === b.name &&
  a.nameEs === b.nameEs &&
  a.fingering === b.fingering &&
  a.upcoming === b.upcoming &&
  a.next === b.next &&
  a.measure === b.measure &&
  a.count === b.count;

/** The full practice player: tablature, side panel, controls and setting cards. Browser only. */
export function Player({ savedTitle, initialSource, songKey, editable = true }: Props) {
  use(browser("The player reads settings from localStorage and uses Web Audio."));

  const [settings, setSettings] = useState<PlayerSettings>(() => loadSettings(browserStorage(window)));
  const [source, setSource] = useState<string>(() => initialSource ?? settings.lastAbc ?? DEMOS[0].abc);
  const [loaded, setLoaded] = useState<LoadResult>(() => tryParse(source));
  const [playing, setPlaying] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [marking, setMarking] = useState(false);
  const [mp3Name, setMp3Name] = useState<string | null>(null);
  const [panel, setPanel] = useState<PanelInfo | null>(null);

  const instrument = getInstrument(settings.instrumentId);
  const score = loaded.score;
  const song = useMemo(() => (score ? buildSong(score, settings.transpose) : null), [score, settings.transpose]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const probeRef = useRef<HTMLElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const mp3SlotRef = useRef<ReturnType<typeof createObjectUrlSlot> | null>(null);
  const live = useRef({ settings, song, instrument });
  const taps = useRef<number[]>([]);
  const drag = useRef<{ x: number; pos: number } | null>(null);

  useEffect(() => {
    live.current = { settings, song, instrument };
  }, [settings, song, instrument]);

  const change = useCallback((patch: Partial<PlayerSettings>) => {
    setSettings((s) => ({ ...s, ...patch }));
  }, []);

  // Engine lifetime.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const engine = createEngine(audio);
    engine.onStateChange(() => {
      setPlaying(engine.isPlaying());
      setMarking(engine.isMarking());
    });
    engine.onAudioBlocked(setBlocked);
    engineRef.current = engine;
    const mp3Slot = createObjectUrlSlot();
    mp3SlotRef.current = mp3Slot;
    return () => {
      engine.destroy();
      mp3Slot.clear();
      mp3SlotRef.current = null;
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (song) engineRef.current?.setSong(song, instrument.droneRootMidi);
  }, [song, instrument]);

  useEffect(() => {
    engineRef.current?.update(toEngineSettings(settings, songKey));
    saveSettings(browserStorage(window), settings);
  }, [settings, songKey]);

  // Draw loop.
  useEffect(() => {
    const canvas = canvasRef.current;
    const probe = probeRef.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !probe || !g) return;
    let size = { w: 0, h: 0, dpr: 1 };
    const resize = (): void => {
      const r = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      size = { w: r.width, h: r.height, dpr };
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    let colors = readColors(probe);
    let frame = 0;
    let raf = 0;
    let lastPanel: PanelInfo | null = null;
    const tick = (): void => {
      raf = requestAnimationFrame(tick);
      if (frame++ % 30 === 0) colors = readColors(probe);
      const { settings: s, song: sg, instrument: inst } = live.current;
      const engine = engineRef.current;
      if (!size.w || !sg || !engine) return;
      const pos = engine.position();
      const layout = computeLayout({
        width: size.w,
        height: size.h,
        zoom: s.zoom,
        beatLen: sg.beatLen,
        holeGroups: inst.holeGroups,
      });
      g.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
      drawHighway(g, {
        song: sg,
        inst,
        alts: s.alternatives,
        pos,
        width: size.w,
        height: size.h,
        layout,
        colors,
        loop: s.loop.on ? loopRange(sg, s.loop.from, s.loop.to) : null,
      });
      const info = panelInfo({
        song: sg,
        inst,
        alts: s.alternatives,
        pos,
        countInEnd: engine.countInEnd(),
        playing: engine.isPlaying(),
      });
      if (!lastPanel || !samePanel(lastPanel, info)) {
        lastPanel = info;
        setPanel(info);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  // Space bar toggles play.
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement | null;
      if (e.code !== "Space" || /INPUT|TEXTAREA|SELECT|BUTTON/.test(target?.tagName ?? "")) return;
      e.preventDefault();
      engineRef.current?.toggle();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const loadText = (text: string): void => {
    engineRef.current?.pause();
    engineRef.current?.seek(0);
    const result = tryParse(text);
    if (!result.score) {
      setLoaded((prev) => ({ score: prev.score, error: result.error }));
      return;
    }
    setLoaded(result);
    const bpm = result.score.bpm;
    setSettings((s) => ({
      ...s,
      bpm,
      lastAbc: songKey === "scratch" && !text.trim().startsWith("<") ? text : s.lastAbc,
    }));
  };

  const status = useMemo(() => {
    if (!song) return { text: "", error: loaded.error };
    const bad = outOfRange(song, instrument, settings.alternatives);
    const badCount = song.notes.filter((n) => bad.includes(n.written)).length;
    const head = `${song.notes.length} notas · ${song.measureCount} compases · compás ${song.num}/${song.den}. `;
    if (loaded.error) return { text: head, error: loaded.error };
    if (bad.length) {
      return {
        text: head,
        error: `${head}${badCount} notas fuera del rango de la gaita (${bad.map(noteNameWithOctave).join(", ")}). Prueba con Auto.`,
      };
    }
    return { text: `${head}Todas las notas caben en la gaita.`, error: null };
  }, [song, instrument, settings.alternatives, loaded.error]);

  const tap = (): void => {
    if (!song) return;
    const t = performance.now();
    const prev = taps.current;
    const list = (prev.length && t - prev[prev.length - 1] > 2000 ? [] : prev).concat(t).slice(-6);
    taps.current = list;
    if (list.length < 2) return;
    const interval = (list[list.length - 1] - list[0]) / (list.length - 1);
    change({ bpm: Math.round(((60000 / interval) * song.beatLen) / song.unit) });
  };

  const mark = (): void => {
    const engine = engineRef.current;
    if (!engine) return;
    if (!engine.isMarking()) {
      if (!engine.startMark()) {
        setMp3Name("Primero carga un mp3");
        return;
      }
      setMarking(true);
      return;
    }
    const offset = engine.finishMark();
    setMarking(false);
    setSettings((s) => ({ ...s, mp3Offsets: { ...s.mp3Offsets, [songKey]: offset } }));
  };

  const info = panel;
  const meas = song ? `compás ${info?.measure ?? 1} de ${song.measureCount}` : "";

  return (
    <>
      <header className="site-header">
        <div className="in">
          <div>
            <h1>Gaita Hero</h1>
            <p>Tablatura de digitación para gaita medieval alemana (A/G)</p>
          </div>
          <div className="song-title">{savedTitle ?? song?.title ?? ""}</div>
        </div>
      </header>
      <main className="player">
        <section className="stage">
          <canvas
            ref={canvasRef}
            className="hw"
            aria-label="Tablatura en movimiento: una fila por agujero"
            onPointerDown={(e) => {
              const engine = engineRef.current;
              if (!engine || engine.isPlaying() || !song) return;
              drag.current = { x: e.clientX, pos: engine.position() };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              const engine = engineRef.current;
              const canvas = canvasRef.current;
              if (!d || !engine || !song || !canvas) return;
              const layout = computeLayout({
                width: canvas.getBoundingClientRect().width,
                height: canvas.getBoundingClientRect().height,
                zoom: settings.zoom,
                beatLen: song.beatLen,
                holeGroups: instrument.holeGroups,
              });
              engine.seek(d.pos - (e.clientX - d.x) / layout.pxPerWhole);
            }}
            onPointerUp={() => {
              drag.current = null;
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
          />
          <div className="side">
            {info && info.count > 0 && <div className="count">{info.count}</div>}
            <div className={`big-name${info?.bad ? " bad" : ""}`}>{info?.name ?? "–"}</div>
            <div className="big-es">{info?.nameEs ?? ""}</div>
            <Chanter
              instrument={instrument}
              fingering={info?.fingering ?? null}
              className={`big${info?.upcoming ? " pre" : ""}`}
            />
            <div className="next-name">{info?.next ?? ""}</div>
            <div className="meas">{meas}</div>
          </div>
        </section>
        <Controls
          playing={playing}
          settings={settings}
          measureCount={song?.measureCount ?? 1}
          onToggle={() => engineRef.current?.toggle()}
          onRewind={() => engineRef.current?.rewind()}
          onChange={change}
        />
        {!editable && <SongStatus status={status} />}
        {mp3Name && settings.speed < 0.25 && (
          <p className="small">Por debajo del 25 % el mp3 no suena. La voz guía y el metrónomo siguen.</p>
        )}
        {blocked && (
          <p className="small warn">
            El navegador no deja sonar el audio: sube el volumen, quita el modo silencio del teléfono y vuelve a pulsar
            Tocar.
          </p>
        )}
        <p className="small">
          Arrastra la tablatura en pausa para moverte. Barra espaciadora: tocar/pausa. Círculo relleno = tapado,
          contorno = abierto. {instrument.holeLabels[0]} = pulgar, I = mano izquierda, D = mano derecha.
        </p>
      </main>
      <section className="cards">
        {editable && (
          <SongInput
            source={source}
            status={status}
            onSourceChange={setSource}
            onLoad={loadText}
            onError={(error) => setLoaded((prev) => ({ score: prev.score, error }))}
          />
        )}
        <TuningCard
          instrument={instrument}
          transpose={settings.transpose}
          tuning={settings.tuning}
          alternatives={settings.alternatives}
          bpm={settings.bpm}
          onTranspose={(v) => change({ transpose: v })}
          onAuto={() => score && change({ transpose: autoTranspose(score, instrument, settings.alternatives) })}
          onTuning={(v) => change({ tuning: v })}
          onAlternatives={(v) => change({ alternatives: v })}
          onBpm={(v) => change({ bpm: v })}
          onTap={tap}
        />
        <Mp3Card
          fileName={mp3Name}
          offset={settings.mp3Offsets[songKey] ?? 0}
          marking={marking}
          volumes={settings.volumes}
          onFile={(f) => {
            const slot = mp3SlotRef.current;
            if (!slot) return;
            engineRef.current?.setMp3(slot.set(f));
            setMp3Name(f.name);
          }}
          onOffset={(v) => setSettings((s) => ({ ...s, mp3Offsets: { ...s.mp3Offsets, [songKey]: v } }))}
          onMark={mark}
          onVolumes={(v) => change({ volumes: v })}
        />
      </section>
      <FingeringChart instrument={instrument} />
      <audio ref={audioRef} preload="auto" />
      <i ref={probeRef} hidden />
    </>
  );
}
