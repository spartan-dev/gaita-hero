const EMAIL_MAX_LENGTH = 254;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
const OTP_PATTERN = /^\d{6}$/;

export const parseEmail = (raw: unknown): string | null => {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  if (email.length === 0 || email.length > EMAIL_MAX_LENGTH) return null;
  return EMAIL_PATTERN.test(email) ? email : null;
};

export const parseOtp = (raw: unknown): string | null => {
  if (typeof raw !== "string") return null;
  const code = raw.replace(/\s+/g, "");
  return OTP_PATTERN.test(code) ? code : null;
};

// Accepts only same-site paths. Blocks "//host" and "/\host" open redirects.
export const safeNext = (raw: unknown): string => {
  if (typeof raw !== "string") return "/";
  if (!raw.startsWith("/")) return "/";
  if (raw[1] === "/" || raw[1] === "\\") return "/";
  if (/[\u0000-\u001f\u007f]/.test(raw)) return "/";
  return raw;
};
