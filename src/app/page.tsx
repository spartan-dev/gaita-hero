import Link from "next/link";
import { Suspense } from "react";
import { SongList } from "@/components/library/SongList";
import { searchPublicSongs } from "@/lib/songs/queries";
import { createServerSupabase } from "@/lib/supabase/server";
import "@/components/library/library.css";

const LibraryResults = async ({
  searchParams,
}: {
  searchParams: PageProps<"/">["searchParams"];
}): Promise<React.JSX.Element> => {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q)?.trim().slice(0, 100) ?? "";
  const db = await createServerSupabase();
  const songs = await searchPublicSongs(db, query);
  return <SongList songs={songs} query={query} />;
};

export default function Home({
  searchParams,
}: PageProps<"/">): React.JSX.Element {
  return (
    <>
      <header className="site-header">
        <div className="in">
          <div>
            <h1>Gaita Hero</h1>
            <p>Tablatura de digitación para gaita medieval alemana (A/G)</p>
          </div>
        </div>
      </header>
      <main className="library">
        <form className="library-search" action="/" method="get">
          <label>
            Buscar por título
            <input type="search" name="q" maxLength={100} />
          </label>
          <button type="submit">Buscar</button>
        </form>
        <Suspense fallback={<p>Cargando canciones…</p>}>
          <LibraryResults searchParams={searchParams} />
        </Suspense>
        <p>
          <Link href="/play">Abrir el reproductor libre</Link>
        </p>
      </main>
    </>
  );
}
