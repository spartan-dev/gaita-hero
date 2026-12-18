import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { SongEditor } from "@/components/library/SongEditor";
import "@/components/library/library.css";

async function Upload() {
  if (!(await getCurrentUser())) redirect("/login?next=/upload");
  return <SongEditor />;
}

export default function UploadPage() {
  return (
    <Suspense fallback={<p>Cargando…</p>}>
      <Upload />
    </Suspense>
  );
}
