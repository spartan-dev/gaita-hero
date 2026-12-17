import { publicEnv } from "@/lib/env";

// Stops the server at startup when the public env variables are wrong.
export function register(): void {
  publicEnv();
}
