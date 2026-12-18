import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createServerSupabase } from "@/lib/supabase/server";
import { Visibility } from "./Visibility";
import "@/components/library/library.css";

async function MySongs() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/me");
  const db = await createServerSupabase();
  const { data, error } = await db
    .from("songs")
    .select("id,title,visibility,hidden_by_admin,note_count,measure_count")
    .eq("owner_id", user.id)
    .order("title");
  if (error)
    return (
      <p role="alert">
        No se pudieron cargar tus canciones. Comprueba la conexión y recarga la
        página.
      </p>
    );
  if (!data.length)
    return (
      <p>
        Aún no tienes canciones. Sube una partitura ABC o MusicXML para empezar.
      </p>
    );
  return (
    <ul className="library-list">
      {data.map((song) => (
        <li key={song.id} className="library-row">
          <Link className="library-title" href={`/songs/${song.id}`}>
            {song.title}
          </Link>
          <span className="library-meta">
            {song.note_count} notas · {song.measure_count} compases
          </span>
          {song.hidden_by_admin && <span>Oculta por moderación</span>}
          <div className="studio-line">
            <Visibility
              id={song.id}
              owner={user.id}
              published={song.visibility === "public"}
              title={song.title}
            />
            <Link href={`/songs/${song.id}/edit`}>Editar</Link>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function MySongsPage() {
  return (
    <main className="library studio">
      <div className="studio-line">
        <h1>Mis canciones</h1>
        <Link href="/upload">Subir canción</Link>
      </div>
      <Suspense fallback={<p>Cargando…</p>}>
        <MySongs />
      </Suspense>
    </main>
  );
}
