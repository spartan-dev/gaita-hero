import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  signInWithOtp: vi.fn(),
  verifyOtp: vi.fn(),
  signOut: vi.fn(),
}));

class RedirectError extends Error {
  constructor(public readonly url: string) {
    super(`redirect:${url}`);
  }
}

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabase: async (): Promise<{ auth: typeof auth }> => ({ auth }),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string): never => {
    throw new RedirectError(url);
  },
}));

import {
  requestCode,
  signOut,
  verifyCode,
  type LoginState,
} from "@/app/login/actions";

const INVALID = "El código no es válido o ya caducó. Pide uno nuevo.";
const GENERIC =
  "No pude completar el acceso. Inténtalo de nuevo en unos minutos.";

const initial: LoginState = {
  step: "email",
  email: "",
  next: "/",
  error: null,
};

const form = (values: Record<string, string>): FormData => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("requestCode", () => {
  it("sends a code and moves to the code step for a valid email", async () => {
    // Given Supabase accepts the request
    auth.signInWithOtp.mockResolvedValue({ error: null });
    // When a valid email is submitted
    const state = await requestCode(
      initial,
      form({ email: " Ana@Gaita.local ", next: "/songs/1" }),
    );
    // Then a code is requested and the step changes
    expect(auth.signInWithOtp).toHaveBeenCalledWith({
      email: "ana@gaita.local",
      options: { shouldCreateUser: true },
    });
    expect(state).toEqual({
      step: "code",
      email: "ana@gaita.local",
      next: "/songs/1",
      error: null,
    });
  });

  it("returns an error and does not call Supabase for a bad email", async () => {
    const state = await requestCode(initial, form({ email: "nope" }));
    expect(auth.signInWithOtp).not.toHaveBeenCalled();
    expect(state.step).toBe("email");
    expect(state.error).toBe("Escribe un correo válido.");
  });

  it("sanitizes an unsafe next value", async () => {
    auth.signInWithOtp.mockResolvedValue({ error: null });
    const state = await requestCode(
      initial,
      form({ email: "a@b.co", next: "//evil.com" }),
    );
    expect(state.next).toBe("/");
  });

  it("shows the mapped message and never the raw Supabase message", async () => {
    auth.signInWithOtp.mockResolvedValue({
      error: { status: 429, code: "over_email_send_rate_limit", message: "RAW" },
    });
    const state = await requestCode(initial, form({ email: "a@b.co" }));
    expect(state.step).toBe("email");
    expect(state.error).toBe("Espera un momento antes de pedir otro código.");
  });

  it("returns the generic message when the network call throws", async () => {
    auth.signInWithOtp.mockRejectedValue(new Error("fetch failed"));
    const state = await requestCode(initial, form({ email: "a@b.co" }));
    expect(state.error).toBe(GENERIC);
    expect(console.error).toHaveBeenCalled();
  });
});

describe("verifyCode", () => {
  const codeState: LoginState = { ...initial, step: "code", email: "a@b.co" };

  it("redirects to next after a valid code", async () => {
    auth.verifyOtp.mockResolvedValue({ error: null });
    await expect(
      verifyCode(
        codeState,
        form({ email: "a@b.co", code: "123 456", next: "/songs/1" }),
      ),
    ).rejects.toMatchObject({ url: "/songs/1" });
    expect(auth.verifyOtp).toHaveBeenCalledWith({
      email: "a@b.co",
      token: "123456",
      type: "email",
    });
  });

  it("redirects to / when next is an open redirect", async () => {
    auth.verifyOtp.mockResolvedValue({ error: null });
    await expect(
      verifyCode(
        codeState,
        form({ email: "a@b.co", code: "123456", next: "//evil.com" }),
      ),
    ).rejects.toMatchObject({ url: "/" });
  });

  it("stays on the code step with the invalid code message when Supabase returns otp_expired", async () => {
    auth.verifyOtp.mockResolvedValue({
      error: { status: 403, code: "otp_expired", message: "RAW" },
    });
    const state = await verifyCode(
      codeState,
      form({ email: "a@b.co", code: "000000", next: "/x" }),
    );
    expect(state).toEqual({
      step: "code",
      email: "a@b.co",
      next: "/x",
      error: INVALID,
    });
  });

  it("returns an error and does not call Supabase for a 5-digit code", async () => {
    const state = await verifyCode(
      codeState,
      form({ email: "a@b.co", code: "12345" }),
    );
    expect(auth.verifyOtp).not.toHaveBeenCalled();
    expect(state.step).toBe("code");
    expect(state.error).toBe("El código tiene 6 dígitos.");
  });

  it("returns the generic message when the network call throws", async () => {
    auth.verifyOtp.mockRejectedValue(new Error("fetch failed"));
    const state = await verifyCode(
      codeState,
      form({ email: "a@b.co", code: "123456" }),
    );
    expect(state.error).toBe(GENERIC);
  });
});

describe("signOut", () => {
  it("signs out and redirects to /", async () => {
    auth.signOut.mockResolvedValue({ error: null });
    await expect(signOut()).rejects.toMatchObject({ url: "/" });
    expect(auth.signOut).toHaveBeenCalled();
  });
});
