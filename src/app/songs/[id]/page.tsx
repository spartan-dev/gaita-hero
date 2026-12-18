import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Player } from "@/components/player/Player";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getSong } from "@/lib/songs/queries";
import { createServerSupabase } from "@/lib/supabase/server";
import "@/components/library/library.css";

const NOT_FOUND_TITLE = "Canción no encontrada · Gaita Hero";

export async function generateMetadata({
  params,
}: PageProps<"/songs/[id]">): Promise<Metadata> {
  const { id } = await params;
  const db = await createServerSupabase();
  const song = await getSong(db, id);
  return { title: song ? `${song.title} · Gaita Hero` : NOT_FOUND_TITLE };
}

const SongPlayer = async ({
  params,
}: {
  params: PageProps<"/songs/[id]">["params"];
}): Promise<React.JSX.Element> => {
  const { id } = await params;
  const db = await createServerSupabase();
  const [song, currentUser] = await Promise.all([
    getSong(db, id),
    getCurrentUser(),
  ]);
  if (!song) notFound();
  const isOwner = currentUser?.id === song.ownerId;
  return (
    <>
      <div className="song-meta">
        <p>por {song.authorName}</p>
        {isOwner && <Link href={`/songs/${song.id}/edit`}>Editar canción</Link>}
        {isOwner && song.visibility === "private" && (
          <p>
            <span className="badge">Privada</span>
          </p>
        )}
        {isOwner && song.hiddenByAdmin && (
          <p role="status">
            Un administrador ocultó esta canción: {song.hiddenReason}
          </p>
        )}
      </div>
      <Player savedTitle={song.title} initialSource={song.source} songKey={song.id} editable={false} />
    </>
  );
};

export default function SongPage({
  params,
}: PageProps<"/songs/[id]">): React.JSX.Element {
  return (
    <Suspense fallback={<p style={{ padding: 16 }}>Cargando la canción…</p>}>
      <SongPlayer params={params} />
    </Suspense>
  );
}
