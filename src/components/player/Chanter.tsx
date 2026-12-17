import type { Fingering, Instrument } from "@/lib/player/instruments/types";

type Props = {
  instrument: Instrument;
  fingering: Fingering | null;
  id?: string;
  className?: string;
};

const DUDELSACK_Y = [24, 46, 64, 82, 110, 128, 146, 164] as const;
const DUDELSACK_R = [6, 5.5, 5.5, 5.5, 5.5, 3.6, 5.5, 5.5] as const;

/** Hole positions. The Dudelsack uses its real layout; other instruments get even spacing. */
const holeGeometry = (inst: Instrument): { y: number; r: number }[] => {
  const n = inst.holeLabels.length;
  if (inst.id === "dudelsack-ag") return DUDELSACK_Y.map((y, k) => ({ y, r: DUDELSACK_R[k] }));
  return Array.from({ length: n }, (_, k) => ({ y: 24 + (k * 140) / Math.max(1, n - 1), r: 5.5 }));
};

/** Draws the chanter with closed holes filled. The first hole (thumb) sits on the back side. */
export function Chanter({ instrument, fingering, id, className = "" }: Props) {
  return (
    <svg className={`ch ${className}`} id={id} viewBox="0 0 64 200" aria-hidden="true">
      <path className="tb" d="M23 4h14v8h-1v160l12 24H12l12-24V12h-1z" />
      <text className="tl" x="47" y="12">
        {instrument.holeLabels[0]}
      </text>
      {holeGeometry(instrument).map((h, k) => (
        <circle
          key={k}
          className={`h${fingering?.[k] === "1" ? " c" : ""}`}
          data-k={k}
          cx={k ? 30 : 52}
          cy={h.y}
          r={h.r}
        />
      ))}
    </svg>
  );
}
