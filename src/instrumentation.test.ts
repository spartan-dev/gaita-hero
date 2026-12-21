import { afterEach, expect, it, vi } from "vitest";
import { register } from "./instrumentation";

afterEach(() => vi.unstubAllEnvs());

it("rejects Node startup with the missing variable name", async () => {
  // Given
  vi.stubEnv("NEXT_RUNTIME", "nodejs");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
  // When
  const startup = register();
  // Then
  await expect(startup).rejects.toThrow("NEXT_PUBLIC_SUPABASE_URL");
});

it("skips Node environment validation on Edge", async () => {
  // Given
  vi.stubEnv("NEXT_RUNTIME", "edge");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
  // When
  const startup = register();
  // Then
  await expect(startup).resolves.toBeUndefined();
});
