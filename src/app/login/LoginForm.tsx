"use client";

import { useActionState } from "react";
import { requestCode, verifyCode, type LoginState } from "@/app/login/actions";

type Props = { next: string };

const reduce = async (
  prev: LoginState,
  form: FormData,
): Promise<LoginState> => {
  switch (form.get("intent")) {
    case "verify":
      return verifyCode(prev, form);
    case "reset":
      return { step: "email", email: "", next: prev.next, error: null };
    default:
      return requestCode(prev, form);
  }
};

export const LoginForm = ({ next }: Props): React.JSX.Element => {
  const [state, action, pending] = useActionState(reduce, {
    step: "email",
    email: "",
    next,
    error: null,
  });

  return (
    <form action={action} className="login-form">
      <input type="hidden" name="next" value={state.next} />
      {state.step === "email" ? (
        <>
          <label htmlFor="login-email">Correo electrónico</label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            defaultValue={state.email}
            required
          />
          <div role="alert" className="login-error">
            {state.error}
          </div>
          <button
            type="submit"
            name="intent"
            value="request"
            disabled={pending}
          >
            Enviarme un código
          </button>
        </>
      ) : (
        <>
          <input type="hidden" name="email" value={state.email} />
          <p>Te enviamos un código de 6 dígitos a {state.email}.</p>
          <label htmlFor="login-code">Código</label>
          <input
            id="login-code"
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={7}
            required
          />
          <div role="alert" className="login-error">
            {state.error}
          </div>
          <button type="submit" name="intent" value="verify" disabled={pending}>
            Entrar
          </button>
          <div className="login-secondary">
            <button type="submit" name="intent" value="reset" formNoValidate>
              Usar otro correo
            </button>
            <button
              type="submit"
              name="intent"
              value="request"
              formNoValidate
              disabled={pending}
            >
              Reenviar código
            </button>
          </div>
        </>
      )}
    </form>
  );
};
