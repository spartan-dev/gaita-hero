export const AUTH_MESSAGES = {
  invalidEmail: "Escribe un correo válido.",
  invalidCode: "El código tiene 6 dígitos.",
  wait: "Espera un momento antes de pedir otro código.",
  expired: "El código no es válido o ya caducó. Pide uno nuevo.",
  generic: "No pude completar el acceso. Inténtalo de nuevo en unos minutos.",
} as const;

// Maps an auth error to Spanish copy. The raw error message never reaches the user.
export const authErrorMessage = (error: {
  status?: number;
  code?: string;
}): string => {
  if (error.code === "over_email_send_rate_limit" || error.status === 429) {
    return AUTH_MESSAGES.wait;
  }
  if (error.code === "otp_expired") return AUTH_MESSAGES.expired;
  return AUTH_MESSAGES.generic;
};
