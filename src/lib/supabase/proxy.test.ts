import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type CookieToSet = {
  name: string;
  value: string;
  options: Record<string, unknown>;
};
type SetAll = (
  cookies: CookieToSet[],
  headers: Record<string, string>,
) => void;

const state = vi.hoisted(() => ({
  onGetClaims: (setAll: unknown): void => void setAll,
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: (
    _url: string,
    _key: string,
    config: { cookies: { setAll: SetAll } },
  ) => ({
    auth: {
      getClaims: async (): Promise<{ data: null; error: null }> => {
        state.onGetClaims(config.cookies.setAll);
        return { data: null, error: null };
      },
    },
  }),
}));

import { updateSession } from "./proxy";

describe("updateSession", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54421");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_abc");
    state.onGetClaims = () => {};
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("passes a request with no session through with status 200", async () => {
    // Given a request without cookies
    const request = new NextRequest("http://localhost:3000/");
    // When the session is updated
    const response = await updateSession(request);
    // Then the response is a plain pass-through
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });

  it("writes the cookies that the client sets during getClaims to the response", async () => {
    // Given a client that refreshes the session during getClaims
    state.onGetClaims = (setAll) => {
      (setAll as SetAll)(
        [{ name: "sb-x-auth-token", value: "v", options: {} }],
        {},
      );
    };
    const request = new NextRequest("http://localhost:3000/");
    // When the session is updated
    const response = await updateSession(request);
    // Then the response carries the refreshed cookie
    expect(response.cookies.get("sb-x-auth-token")?.value).toBe("v");
  });

  it("copies cache headers from the client to the response", async () => {
    // Given a client that returns cache headers with the refreshed cookies
    state.onGetClaims = (setAll) => {
      (setAll as SetAll)([], { "Cache-Control": "private, no-store" });
    };
    const request = new NextRequest("http://localhost:3000/");
    // When the session is updated
    const response = await updateSession(request);
    // Then the response carries the header
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });
});
