"use server";

import { redirect } from "next/navigation";
import { parseEmail, parseOtp, safeNext } from "@/lib/auth/input";
import { AUTH_MESSAGES, authErrorMessage } from "@/lib/auth/messages";
import { createServerSupabase } from "@/lib/supabase/server";

export type LoginState = {
  step: "email" | "code";
  email: string;
  next: string;
  error: string | null;
};

const field = (form: FormData, name: string): unknown => form.get(name);

export const requestCode = async (
  prev: LoginState,
  form: FormData,
): Promise<LoginState> => {
  const next = safeNext(field(form, "next"));
  const email = parseEmail(field(form, "email"));
  if (email === null) {
    return {
      step: prev.step,
      email: "",
      next,
      error: AUTH_MESSAGES.invalidEmail,
    };
  }

  try {
    const supabase = await createServerSupabase();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true },
    });
    if (error) {
      console.error("signInWithOtp failed", error);
      return { step: prev.step, email, next, error: authErrorMessage(error) };
    }
  } catch (cause) {
    console.error("signInWithOtp threw", cause);
    return { step: prev.step, email, next, error: AUTH_MESSAGES.generic };
  }

  return { step: "code", email, next, error: null };
};

export const verifyCode = async (
  prev: LoginState,
  form: FormData,
): Promise<LoginState> => {
  const next = safeNext(field(form, "next"));
  const email = parseEmail(field(form, "email"));
  if (email === null) {
    return {
      step: "email",
      email: "",
      next,
      error: AUTH_MESSAGES.invalidEmail,
    };
  }
  const token = parseOtp(field(form, "code"));
  if (token === null) {
    return { step: "code", email, next, error: AUTH_MESSAGES.invalidCode };
  }

  try {
    const supabase = await createServerSupabase();
    const { error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: "email",
    });
    if (error) {
      console.error("verifyOtp failed", error);
      return { step: "code", email, next, error: authErrorMessage(error) };
    }
  } catch (cause) {
    console.error("verifyOtp threw", cause);
    return { step: "code", email, next, error: AUTH_MESSAGES.generic };
  }

  // redirect() works by throwing, so it stays outside the try/catch.
  redirect(safeNext(next));
};

export const signOut = async (): Promise<void> => {
  try {
    const supabase = await createServerSupabase();
    const { error } = await supabase.auth.signOut();
    if (error) console.error("signOut failed", error);
  } catch (cause) {
    console.error("signOut threw", cause);
  }
  redirect("/");
};
