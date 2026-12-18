"use client";

import { useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/browser";

type Props = { id: string; owner: string; published: boolean; title: string };

export function Visibility({ id, owner, published, title }: Props) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function toggle(): Promise<void> {
    setBusy(true);
    try {
      const { error } = await createBrowserSupabase()
        .from("songs")
        .update({ visibility: published ? "private" : "public" })
        .eq("id", id)
        .eq("owner_id", owner)
        .select("id")
        .single();
      if (error) throw new Error("Check song permissions.", { cause: error });
      window.location.reload();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <>
      <label className="studio-line">
        <input
          type="checkbox"
          role="switch"
          aria-label={`Publicar ${title}`}
          checked={published}
          disabled={busy}
          onChange={toggle}
        />
        {published ? "Pública" : "Privada"}
      </label>
      {failed && (
        <span role="alert">
          No se pudo cambiar la visibilidad. Comprueba tu sesión y vuelve a
          intentarlo.
        </span>
      )}
    </>
  );
}
