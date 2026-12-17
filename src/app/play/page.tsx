import type { Metadata } from "next";
import { Suspense } from "react";
import { Player } from "@/components/player/Player";

export const metadata: Metadata = {
  title: "Reproductor · Gaita Hero",
};

export default function PlayPage() {
  return (
    <Suspense fallback={<p style={{ padding: 16 }}>Cargando el reproductor…</p>}>
      <Player songKey="scratch" />
    </Suspense>
  );
}
