import Link from "next/link";

export default function Home() {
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
      <main style={{ maxWidth: 1240, margin: "0 auto", padding: 16 }}>
        <p>La biblioteca de canciones llegará pronto.</p>
        <p>
          <Link href="/play">Abrir el reproductor</Link>
        </p>
      </main>
    </>
  );
}
