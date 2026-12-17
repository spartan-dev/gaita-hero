import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  getClaims: vi.fn(),
  single: vi.fn(),
  select: vi.fn(),
  rpc: vi.fn(),
  from: vi.fn(),
}));

class NextInternalError extends Error {}

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  unstable_rethrow: (err: unknown): void => {
    if (err instanceof NextInternalError) throw err;
  },
}));
vi.mock("@/lib/supabase/server", () => ({
  createServerSupabase: async (): Promise<unknown> => ({
    auth: { getClaims: db.getClaims },
    from: db.from,
    rpc: db.rpc,
  }),
}));

import {
  displayLabel,
  getCurrentUser,
  toCurrentUser,
  type CurrentUser,
} from "@/lib/auth/current-user";

const user = (over: Partial<CurrentUser> = {}): CurrentUser => ({
  id: "u1",
  email: "ana@example.com",
  displayName: null,
  isAdmin: false,
  ...over,
});

describe("toCurrentUser", () => {
  it("returns null when there are no claims", () => {
    // Given no claims
    // When the user is built
    const result = toCurrentUser(null, null, false);
    // Then there is no user
    expect(result).toBeNull();
  });

  it("builds the user from claims, profile and the admin flag", () => {
    // Given claims, a profile and the admin flag
    // When the user is built
    const result = toCurrentUser(
      { sub: "u1", email: "ana@example.com" },
      { display_name: "Ana" },
      true,
    );
    // Then all fields are mapped
    expect(result).toEqual({
      id: "u1",
      email: "ana@example.com",
      displayName: "Ana",
      isAdmin: true,
    });
  });
});

describe("displayLabel", () => {
  it("labels a user with no display name by the part of the email before @", () => {
    // Given a user with an email only
    // When the label is built
    // Then it is the local part
    expect(displayLabel(user())).toBe("ana");
  });

  it("labels a user with no display name and no email as Anónimo", () => {
    // Given a user with neither
    // When the label is built
    // Then it is the fallback
    expect(displayLabel(user({ email: null }))).toBe("Anónimo");
  });

  it("labels a user by the display name when it exists", () => {
    // Given a user with a display name
    // When the label is built
    // Then it is the display name
    expect(displayLabel(user({ displayName: "Ana G" }))).toBe("Ana G");
  });
});

describe("getCurrentUser", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    db.from.mockReturnValue({ select: db.select });
    db.select.mockReturnValue({
      eq: () => ({ maybeSingle: db.single }),
    });
  });

  it("returns null when claims are missing", async () => {
    // Given a visitor without a session
    db.getClaims.mockResolvedValue({ data: null, error: null });
    // When the user is read
    const result = await getCurrentUser();
    // Then there is no user and no profile query
    expect(result).toBeNull();
    expect(db.from).not.toHaveBeenCalled();
  });

  it("reads only display_name and the is_admin flag for a signed-in visitor", async () => {
    // Given a valid session
    db.getClaims.mockResolvedValue({
      data: { claims: { sub: "u1", email: "ana@example.com" } },
      error: null,
    });
    db.single.mockResolvedValue({ data: { display_name: "Ana" }, error: null });
    db.rpc.mockResolvedValue({ data: true, error: null });
    // When the user is read
    const result = await getCurrentUser();
    // Then the profile query is explicit and the user is complete
    expect(db.select).toHaveBeenCalledWith("display_name");
    expect(db.rpc).toHaveBeenCalledWith("is_admin");
    expect(result).toMatchObject({
      id: "u1",
      displayName: "Ana",
      isAdmin: true,
    });
  });

  it("returns null and logs when Supabase throws", async () => {
    // Given a client that throws
    db.getClaims.mockRejectedValue(new Error("network"));
    // When the user is read
    const result = await getCurrentUser();
    // Then the bar treats the visitor as signed out
    expect(result).toBeNull();
    expect(console.error).toHaveBeenCalled();
  });

  it("returns null and logs when a query returns an error", async () => {
    // Given a profile query that fails
    db.getClaims.mockResolvedValue({
      data: { claims: { sub: "u1" } },
      error: null,
    });
    db.single.mockResolvedValue({ data: null, error: { message: "boom" } });
    db.rpc.mockResolvedValue({ data: false, error: null });
    // When the user is read
    const result = await getCurrentUser();
    // Then the visitor counts as signed out
    expect(result).toBeNull();
    expect(console.error).toHaveBeenCalled();
  });

  it("rethrows an error that Next marks as internal", async () => {
    // Given a client call that fails with a Next internal signal
    db.getClaims.mockRejectedValue(new NextInternalError("prerender"));
    // When the user is read
    // Then the error reaches Next and is not logged as a failure
    await expect(getCurrentUser()).rejects.toBeInstanceOf(NextInternalError);
    expect(console.error).not.toHaveBeenCalled();
  });
});
