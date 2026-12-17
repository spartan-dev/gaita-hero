// Stops the server at startup when the public env variables are wrong.
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { publicEnv } = await import("@/lib/env");
  try {
    publicEnv();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
