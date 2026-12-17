import Link from "next/link";

export default function SongNotFound(): React.JSX.Element {
  return (
    <main className="library">
      <p>Esta canción no existe o es privada.</p>
      <p>
        <Link href="/">Volver a la biblioteca</Link>
      </p>
    </main>
  );
}
