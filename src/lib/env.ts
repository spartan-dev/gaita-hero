export type PublicEnv = {
  supabaseUrl: string;
  supabasePublishableKey: string;
};

const HINT = 'Copy .env.example to .env.local and run "npx supabase status".';

const isHttpUrl = (value: string): boolean => {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
};

export const readPublicEnv = (
  source: Record<string, string | undefined>,
): PublicEnv => {
  const url = source.NEXT_PUBLIC_SUPABASE_URL;
  const key = source.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const problems: string[] = [];

  if (!url) {
    problems.push("NEXT_PUBLIC_SUPABASE_URL is missing");
  } else if (!isHttpUrl(url)) {
    problems.push("NEXT_PUBLIC_SUPABASE_URL must be an http or https URL");
  }
  if (!key) {
    problems.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing");
  }

  if (problems.length > 0 || !url || !key) {
    throw new Error(`Invalid environment: ${problems.join("; ")}. ${HINT}`);
  }
  return { supabaseUrl: url, supabasePublishableKey: key };
};

// Each variable is named literally so Next.js can inline it in the browser bundle.
export const publicEnv = (): PublicEnv =>
  readPublicEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
