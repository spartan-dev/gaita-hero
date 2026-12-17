"use client";

import { DEMOS } from "@/lib/player/demos";

type Props = {
  source: string;
  status: { text: string; error: string | null };
  onSourceChange: (text: string) => void;
  onLoad: (text: string) => void;
};

export function SongInput({ source, status, onSourceChange, onLoad }: Props) {
  const openFile = async (file: File): Promise<void> => {
    if (/\.mxl$/i.test(file.name)) {
      onLoad("");
      return;
    }
    const text = await file.text();
    if (!text.trim().startsWith("<")) onSourceChange(text);
    onLoad(text);
  };

  return (
    <div className="card">
      <h2>Canción</h2>
      <div className="row">
        <select
          aria-label="Ejemplos"
          value=""
          onChange={(e) => {
            if (e.target.value === "") return;
            const demo = DEMOS[Number(e.target.value)];
            onSourceChange(demo.abc);
            onLoad(demo.abc);
          }}
        >
          <option value="">Ejemplos…</option>
          {DEMOS.map((d, i) => (
            <option key={d.title} value={i}>
              {d.title}
            </option>
          ))}
        </select>
        <span className="file">
          Abrir .abc / .musicxml
          <input
            type="file"
            accept=".abc,.txt,.xml,.musicxml,.mxl"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void openFile(f);
            }}
          />
        </span>
      </div>
      <textarea
        spellCheck={false}
        aria-label="Partitura en notación ABC"
        value={source}
        onChange={(e) => onSourceChange(e.target.value)}
      />
      <div className="row">
        <button type="button" onClick={() => onLoad(source)}>
          Cargar partitura
        </button>
        <span className="small">Pega aquí la melodía en notación ABC.</span>
      </div>
      <div className="status">
        {status.error ? <span className="bad">{status.error}</span> : <span>{status.text}</span>}
      </div>
    </div>
  );
}
