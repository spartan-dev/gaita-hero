import { Suspense } from "react";
import { LoginForm } from "@/app/login/LoginForm";
import { safeNext } from "@/lib/auth/input";
import "./login.css";

export const metadata = { title: "Entrar · Gaita Hero" };

const LoginContent = async ({
  searchParams,
}: {
  searchParams: PageProps<"/login">["searchParams"];
}): Promise<React.JSX.Element> => {
  const { next } = await searchParams;
  return <LoginForm next={safeNext(Array.isArray(next) ? next[0] : next)} />;
};

export default function LoginPage({
  searchParams,
}: PageProps<"/login">): React.JSX.Element {
  return (
    <main className="login">
      <h1>Entrar a Gaita Hero</h1>
      <Suspense fallback={null}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
