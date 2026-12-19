"use client";

import type { PlayerSettings } from "@/lib/player/settings";

type Props = {
  playing: boolean;
  settings: PlayerSettings;
  measureCount: number;
  onToggle: () => void;
  onRewind: () => void;
  onChange: (patch: Partial<PlayerSettings>) => void;
};

const PRESETS = [10, 25, 50, 75, 100] as const;

export function Controls({ playing, settings: s, measureCount, onToggle, onRewind, onChange }: Props) {
  const speedPct = Math.round(s.speed * 100);
  const check = (key: "metronome" | "countIn" | "voice" | "drone", label: string) => (
    <label className="chip">
      <input type="checkbox" checked={s[key]} onChange={(e) => onChange({ [key]: e.target.checked })} />
      {label}
    </label>
  );
  return (
    <div className="bar">
      <button type="button" className="play" onClick={onToggle}>
        {playing ? "❚❚ Pausa" : "▶ Tocar"}
      </button>
      <button type="button" onClick={onRewind}>
        ⏮ Inicio
      </button>
      <div className="spd">
        <span>Velocidad</span>
        <input
          type="range"
          min={10}
          max={150}
          step={5}
          value={speedPct}
          aria-label="Velocidad"
          onChange={(e) => onChange({ speed: Number(e.target.value) / 100 })}
        />
        <b>{speedPct}%</b>
      </div>
      <div className="grp">
        {PRESETS.map((v) => (
          <button type="button" key={v} onClick={() => onChange({ speed: v / 100 })}>
            {v}%
          </button>
        ))}
      </div>
      <label className="spd">
        <span>Volumen</span>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={Math.round(s.masterVolume * 100)}
          aria-label="Volumen"
          onChange={(e) => onChange({ masterVolume: Number(e.target.value) / 100 })}
        />
        <b>{Math.round(s.masterVolume * 100)}%</b>
      </label>
      <div className="grp">
        {check("metronome", "Metrónomo")}
        {check("countIn", "Cuenta inicial")}
        {check("voice", "Voz guía")}
        {check("drone", "Roncón")}
      </div>
      <div className="grp loop">
        <label className="chip">
          <input
            type="checkbox"
            checked={s.loop.on}
            onChange={(e) => onChange({ loop: { ...s.loop, on: e.target.checked } })}
          />
          Repetir compases
        </label>
        <input
          type="number"
          min={1}
          max={measureCount}
          value={s.loop.from}
          aria-label="Desde compás"
          onChange={(e) => onChange({ loop: { ...s.loop, from: Number(e.target.value) || 1 } })}
        />
        <span>a</span>
        <input
          type="number"
          min={1}
          max={measureCount}
          value={s.loop.to}
          aria-label="Hasta compás"
          onChange={(e) => onChange({ loop: { ...s.loop, to: Number(e.target.value) || 1 } })}
        />
      </div>
      <div className="spd">
        <span>Zoom</span>
        <input
          type="range"
          min={50}
          max={200}
          step={10}
          value={Math.round(s.zoom * 100)}
          aria-label="Zoom"
          onChange={(e) => onChange({ zoom: Number(e.target.value) / 100 })}
        />
      </div>
    </div>
  );
}
