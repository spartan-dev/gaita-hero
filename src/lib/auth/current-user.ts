import "server-only";
import { unstable_rethrow } from "next/navigation";
import { cache } from "react";
import { createServerSupabase } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string | null;
  displayName: string | null;
  isAdmin: boolean;
};

export const toCurrentUser = (
  claims: { sub: string; email?: string } | null,
  profile: { display_name: string | null } | null,
  isAdmin: boolean,
): CurrentUser | null => {
  if (claims === null) return null;
  return {
    id: claims.sub,
    email: claims.email ?? null,
    displayName: profile?.display_name ?? null,
    isAdmin,
  };
};

export const displayLabel = (user: CurrentUser): string => {
  if (user.displayName) return user.displayName;
  const local = user.email?.split("@")[0];
  return local ? local : "Anónimo";
};

// The admin flag is for display only. RLS guards the data.
const readCurrentUser = async (): Promise<CurrentUser | null> => {
  try {
    const supabase = await createServerSupabase();
    const { data, error } = await supabase.auth.getClaims();
    if (error) {
      console.error("getClaims failed", error);
      return null;
    }
    const claims = data?.claims;
    if (!claims) return null;

    const [profile, admin] = await Promise.all([
      supabase
        .from("profiles")
        .select("display_name")
        .eq("id", claims.sub)
        .maybeSingle(),
      supabase.rpc("is_admin"),
    ]);
    if (profile.error || admin.error) {
      console.error("current user lookup failed", profile.error ?? admin.error);
      return null;
    }
    return toCurrentUser(
      { sub: claims.sub, email: claims.email },
      profile.data,
      admin.data === true,
    );
  } catch (cause) {
    // Next internal signals (prerender, dynamic usage) must reach Next.
    unstable_rethrow(cause);
    console.error("current user lookup threw", cause);
    return null;
  }
};

export const getCurrentUser = cache(readCurrentUser);
