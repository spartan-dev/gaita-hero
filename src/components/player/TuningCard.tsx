"use client";

import { useState } from "react";
import { commitBpm } from "@/lib/player/bpm";
import type { Instrument } from "@/lib/player/instruments/types";
import { TRANSPOSE_OPTIONS } from "@/lib/player/transpose";

type Props = {
  instrument: Instrument;
  transpose: number;
  tuning: number;
  alternatives: string[];
  bpm: number;
  onTranspose: (v: number) => void;
  onAuto: () => void;
  onTuning: (v: number) => void;
  onAlternatives: (v: string[]) => void;
  onBpm: (v: number) => void;
  onTap: () => void;
};

const shiftLabel = (v: number): string =>
  `${v > 0 ? "+" : ""}${v}${v === -2 ? " (tono real de gaita en LA)" : v === 0 ? " (sin cambio)" : ""}`;

export function TuningCard(p: Props) {
  const [draft, setDraft] = useState(String(p.bpm));
  const [shownBpm, setShownBpm] = useState(p.bpm);
  if (shownBpm !== p.bpm) {
    // The tempo changed outside the field (tap tempo or a new score): show the new value.
    setShownBpm(p.bpm);
    setDraft(String(p.bpm));
  }
  const commit = (): void => {
    const v = commitBpm(draft, p.bpm);
    setDraft(String(v));
    if (v !== p.bpm) p.onBpm(v);
  };
  const fa2 = p.instrument.alternatives.find((a) => a.id === "fa2");
  return (
    <div className="card">
      <h2>Afinación y transporte</h2>
      <label className="f">
        Transportar partitura (semitonos)
        <div className="row">
          <select value={p.transpose} onChange={(e) => p.onTranspose(Number(e.target.value))}>
            {TRANSPOSE_OPTIONS.map((v) => (
              <option key={v} value={v}>
                {shiftLabel(v)}
              </option>
            ))}
          </select>
          <button type="button" onClick={p.onAuto}>
            Auto
          </button>
        </div>
      </label>
      <p className="small" style={{ margin: 0 }}>
        Usa −2 si la partitura está en el tono real de una gaita en LA. Con Auto se elige el transporte que deja
        menos notas fuera de rango.
      </p>
      <label className="f">
        La voz guía suena como
        <select value={p.tuning} onChange={(e) => p.onTuning(Number(e.target.value))}>
          {p.instrument.tunings.map((t) => (
            <option key={t.id} value={t.semitones}>
              {t.label}
            </option>
          ))}
        </select>
      </label>
      {fa2 && (
        <label className="f">
          Digitación de Fa natural
          <select
            value={p.alternatives.includes("fa2") ? "1" : "0"}
            onChange={(e) =>
              p.onAlternatives(
                e.target.value === "1"
                  ? [...p.alternatives.filter((a) => a !== "fa2"), "fa2"]
                  : p.alternatives.filter((a) => a !== "fa2"),
              )
            }
          >
            <option value="0">Fa 1 (I2 abierto)</option>
            <option value="1">{fa2.label}</option>
          </select>
        </label>
      )}
      <label className="f">
        Tempo base (negra = BPM, o la unidad del Q: del ABC)
        <div className="row">
          <input
            type="number"
            min={20}
            max={300}
            value={draft}
            style={{ width: 100 }}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit();
            }}
          />
          <button type="button" onClick={p.onTap}>
            Tap tempo
          </button>
        </div>
      </label>
    </div>
  );
}
