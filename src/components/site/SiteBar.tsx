import Link from "next/link";
import { Suspense } from "react";
import { UserMenu } from "@/components/site/UserMenu";
import "./site.css";

export const SiteBar = (): React.JSX.Element => (
  <nav className="site-bar" aria-label="Sitio">
    <div className="site-bar-in">
      <div className="site-bar-links">
        <Link className="site-bar-link" href="/">
          Biblioteca
        </Link>
        <Link className="site-bar-link" href="/play">
          Reproductor
        </Link>
      </div>
      <Suspense fallback={null}>
        <UserMenu />
      </Suspense>
    </div>
  </nav>
);
