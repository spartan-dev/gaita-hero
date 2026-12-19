"use client";

const SHOW_MP3 = false;

type Props = {
  fileName: string | null;
  offset: number;
  marking: boolean;
  volumes: { mp3: number; voice: number; metronome: number };
  onFile: (file: File) => void;
  onOffset: (v: number) => void;
  onMark: () => void;
  onVolumes: (v: { mp3: number; voice: number; metronome: number }) => void;
};

const round2 = (v: number): number => Math.round(v * 100) / 100;

export function Mp3Card(p: Props) {
  const volume = (key: keyof Props["volumes"], label: string) => (
    <label className="f">
      {label}
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(p.volumes[key] * 100)}
        onChange={(e) => p.onVolumes({ ...p.volumes, [key]: Number(e.target.value) / 100 })}
      />
    </label>
  );
  return (
    <div className="card">
      <h2>Mezcla</h2>
      {SHOW_MP3 && (
        <>
          <div className="row">
            <span className="file">
              Cargar mp3
              <input
                type="file"
                accept="audio/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) p.onFile(f);
                }}
              />
            </span>
            <span className="small">{p.fileName ?? "Sin pista"}</span>
          </div>
          <label className="f">
            Inicio de la melodía en el mp3 (segundos)
            <div className="row">
              <input
                type="number"
                step={0.05}
                value={p.offset}
                style={{ width: 110 }}
                onChange={(e) => p.onOffset(Number(e.target.value) || 0)}
              />
              <button type="button" onClick={() => p.onOffset(round2(p.offset - 0.05))}>
                −0.05
              </button>
              <button type="button" onClick={() => p.onOffset(round2(p.offset + 0.05))}>
                +0.05
              </button>
            </div>
          </label>
          <button type="button" onClick={p.onMark}>
            {p.marking ? "¡Pulsa en la primera nota!" : "Marcar primera nota"}
          </button>
          <p className="small" style={{ margin: 0 }}>
            Pulsa “Marcar primera nota”: el mp3 suena desde el principio. Vuelve a pulsar justo cuando entra la primera
            nota de la melodía. El tempo base debe coincidir con el de la grabación (usa Tap tempo). Al bajar la
            velocidad, el mp3 se alenta sin cambiar de tono (hasta el 25 %).
          </p>
          {volume("mp3", "Volumen mp3")}
        </>
      )}
      {volume("voice", "Volumen voz guía")}
      {volume("metronome", "Volumen metrónomo")}
    </div>
  );
}
