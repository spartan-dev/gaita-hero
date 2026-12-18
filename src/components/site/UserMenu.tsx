import Link from "next/link";
import { signOut } from "@/app/login/actions";
import { displayLabel, getCurrentUser } from "@/lib/auth/current-user";

export const UserMenu = async (): Promise<React.JSX.Element> => {
  const user = await getCurrentUser();

  if (user === null) {
    return (
      <Link className="site-bar-link" href="/login">
        Entrar
      </Link>
    );
  }

  return (
    <div className="site-bar-user">
      <Link className="site-bar-link" href="/me">Mis canciones</Link>
      <span className="site-bar-name">{displayLabel(user)}</span>
      {user.isAdmin ? <span className="site-bar-badge">Admin</span> : null}
      <form action={signOut}>
        <button type="submit" className="site-bar-signout">
          Salir
        </button>
      </form>
    </div>
  );
};
