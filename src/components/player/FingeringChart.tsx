import type { Instrument } from "@/lib/player/instruments/types";
import { noteNameEn, noteNameEs } from "@/lib/player/notes";
import { Chanter } from "./Chanter";

/** Reference chart of every fingering of the instrument. */
export function FingeringChart({ instrument }: { instrument: Instrument }) {
  return (
    <section className="ref">
      <h2>Tabla de digitación usada</h2>
      <p className="small">
        {instrument.name}. Notas escritas en clave de Sol. Revisa que coincida con tu flauta de práctica.
      </p>
      <div className="grid">
        {instrument.chart.map((entry) => {
          const alt = typeof entry === "string" ? instrument.alternatives.find((a) => a.id === entry) : undefined;
          const midi = alt ? alt.midi : Number(entry);
          const fingering = alt ? alt.fingering : instrument.fingerings[midi];
          return (
            <div className="nc" key={String(entry)}>
              <Chanter instrument={instrument} fingering={fingering ?? null} />
              <b>
                {noteNameEn(midi)}
                {alt ? " (2)" : ""}
              </b>
              <span>
                {noteNameEs(midi)}
                {alt ? " horquilla" : ""}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
