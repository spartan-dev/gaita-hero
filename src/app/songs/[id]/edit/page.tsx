import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getSong, isUuid } from "@/lib/songs/queries";
import { createServerSupabase } from "@/lib/supabase/server";
import { SongEditor } from "@/components/library/SongEditor";
import "@/components/library/library.css";

type Props = { params: Promise<{ id: string }> };

async function Edit({ params }: Props) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/songs/${id}/edit`);
  const song = await getSong(await createServerSupabase(), id);
  if (!song || song.ownerId !== user.id) notFound();
  return <SongEditor song={song} />;
}

export default function EditPage({ params }: Props) {
  return (
    <Suspense fallback={<p>Cargando…</p>}>
      <Edit params={params} />
    </Suspense>
  );
}
