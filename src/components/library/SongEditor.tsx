"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { readTextFile } from "@/lib/read-text-file";
import { MAX_BYTES, previewScore } from "@/lib/songs/preview";
import type { SongDetail } from "@/lib/songs/queries";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { noteNameWithOctave } from "@/lib/player/notes";

type Props = {
  song?: Pick<SongDetail, "id" | "title" | "source" | "visibility" | "ownerId">;
};

export function SongEditor({ song }: Props) {
  const router = useRouter();
  const [source, setSource] = useState(song?.source ?? "");
  const [title, setTitle] = useState(song?.title ?? "");
  const [preview, setPreview] = useState<ReturnType<typeof previewScore>>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function review(text: string) {
    setPreview(undefined);
    setError("");
    try {
      const result = previewScore(text);
      setPreview(result);
      if (!title.trim() || title === preview?.title) setTitle(result.title);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Revisa la partitura.");
    }
  }

  async function open(file: File): Promise<void> {
    setPreview(undefined);
    if (file.size > MAX_BYTES || /\.mxl$/i.test(file.name)) {
      setError(
        "Elige un archivo ABC o MusicXML sin comprimir de hasta 500 KiB."
      );
      return;
    }
    setBusy(true);
    const result = await readTextFile(file);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setSource(result.text);
    review(result.text);
  }

  async function save(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (busy || !title.trim() || !preview || source !== preview.fields.source)
      return;
    const visibility = new FormData(event.currentTarget).get("public")
      ? "public"
      : "private";
    const row = { ...preview.fields, title: title.trim(), visibility };
    setBusy(true);
    try {
      const songs = createBrowserSupabase().from("songs");
      const request = song
        ? songs.update(row).eq("id", song.id).eq("owner_id", song.ownerId)
        : songs.insert(row);
      const { data, error } = await request.select("id").single();
      if (error)
        throw new Error("Check song permissions and session.", {
          cause: error,
        });
      router.push("/songs/" + data.id);
      router.refresh();
    } catch {
      setBusy(false);
      setError(
        "No se pudo guardar. Comprueba tu sesión y la conexión e inténtalo de nuevo."
      );
    }
  }

  return (
    <main className="library studio">
      <h1>{song ? "Editar canción" : "Subir canción"}</h1>
      <form onSubmit={save}>
        <fieldset disabled={busy}>
          <label>
            Abrir ABC o MusicXML
            <input
              type="file"
              accept=".abc,.txt,.xml,.musicxml"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void open(file);
              }}
            />
          </label>
          <label>
            Partitura
            <textarea
              rows={10}
              spellCheck={false}
              placeholder="Pega aquí tu partitura ABC o MusicXML"
              value={source}
              onChange={(event) => {
                setSource(event.target.value);
                setPreview(undefined);
                setError("");
              }}
            />
          </label>
          <button type="button" onClick={() => review(source)}>
            Revisar partitura
          </button>
          {preview && (
            <div role="status">
              {preview.fields.note_count} notas · {preview.fields.measure_count}{" "}
              compases
              {preview.outside.length > 0 && (
                <div>
                  Fuera de rango sin transponer:{" "}
                  {preview.outside.map(noteNameWithOctave).join(", ")}
                </div>
              )}
            </div>
          )}
          <label>
            Título
            <input
              required
              maxLength={200}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <label className="studio-line">
            <input
              type="checkbox"
              name="public"
              defaultChecked={song?.visibility === "public"}
            />
            Publicar en la biblioteca
          </label>
          {error && <div role="alert">{error}</div>}
          <button
            className="save-song"
            disabled={!preview || !title.trim() || title.length > 200}
          >
            {busy ? "Procesando…" : "Guardar canción"}
          </button>
        </fieldset>
      </form>
    </main>
  );
}
