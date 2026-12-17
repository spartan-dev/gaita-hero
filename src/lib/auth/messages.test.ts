import { describe, expect, it } from "vitest";
import { authErrorMessage } from "@/lib/auth/messages";

const WAIT = "Espera un momento antes de pedir otro código.";
const INVALID = "El código no es válido o ya caducó. Pide uno nuevo.";
const GENERIC =
  "No pude completar el acceso. Inténtalo de nuevo en unos minutos.";

describe("authErrorMessage", () => {
  it("maps over_email_send_rate_limit and status 429 to the wait message", () => {
    expect(authErrorMessage({ code: "over_email_send_rate_limit" })).toBe(WAIT);
    expect(authErrorMessage({ status: 429 })).toBe(WAIT);
  });

  it("maps otp_expired to the invalid code message", () => {
    expect(authErrorMessage({ code: "otp_expired", status: 403 })).toBe(INVALID);
  });

  it("maps an unknown error to the generic message", () => {
    expect(authErrorMessage({ status: 500, code: "unexpected_failure" })).toBe(
      GENERIC,
    );
    expect(authErrorMessage({})).toBe(GENERIC);
  });
});
