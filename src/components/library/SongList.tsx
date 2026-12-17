import Link from "next/link";
import type { SongSummary } from "@/lib/songs/queries";

export const SongList = ({
  songs,
  query,
}: {
  songs: SongSummary[];
  query: string;
}): React.JSX.Element => {
  if (songs.length === 0) {
    return (
      <p className="library-empty">
        {query
          ? `No hay canciones que coincidan con «${query}».`
          : "Todavía no hay canciones públicas."}
      </p>
    );
  }
  return (
    <ul className="library-list">
      {songs.map((song) => (
        <li key={song.id}>
          <Link href={`/songs/${song.id}`} className="library-row">
            <span className="library-title">{song.title}</span>
            {song.composer ? (
              <span className="library-composer">{song.composer}</span>
            ) : null}
            <span className="library-meta">
              por {song.authorName} · {song.measureCount} compases
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
};
