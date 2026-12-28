"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  changeUsername,
  keepAccount,
  removeAccount,
  savePassword,
  saveVisibility,
  type AccountState,
} from "@/app/(app)/profile/account/actions";
import { forgetDevice, renameOnDevice } from "@/components/reading/storage";
import { Button } from "@/components/ui/Button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { PasswordField } from "@/components/ui/PasswordField";
import { TextField } from "@/components/ui/TextField";
import { useI18n } from "@/lib/i18n/client";
import { steady } from "@/lib/steady";

type Action = (state: AccountState, form: FormData) => Promise<AccountState>;

/** Keeps what they typed when the connection drops. */
const steadily = (action: Action) =>
  steady(action, (_, form) => ({
    problem: "failed" as const,
    values: {
      username: String(form.get("username") ?? ""),
      email: String(form.get("email") ?? ""),
    },
  }));

/** What waits on this device is kept under the username, so it moves along. */
const moving =
  (action: Action, was: string): Action =>
  async (state, form) => {
    const next = await action(state, form);
    if (next.done && next.values) renameOnDevice(was, next.values.username);
    return next;
  };

const keepSteadily = steadily(keepAccount);
const usernameSteadily = steadily(changeUsername);
const passwordSteadily = steadily(savePassword);
const visibilitySteadily = steady(saveVisibility, () => false);

/** The form's state, with the first wrong field in focus and errors in words. */
function useAccountForm(action: Action) {
  const { authErrors } = useI18n().messages;
  const [state, run, pending] = useActionState<AccountState, FormData>(
    action,
    {},
  );
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.errors)
      form.current
        ?.querySelector<HTMLInputElement>("[aria-invalid=true]")
        ?.focus();
  }, [state]);
  const error = (field: keyof NonNullable<AccountState["errors"]>) =>
    state.errors?.[field] && authErrors[state.errors[field]];
  return {
    state,
    pending,
    error,
    form: { ref: form, action: run, noValidate: true },
    problem: state.problem && authErrors[state.problem],
  };
}

function Result({ good, bad }: { good?: string | false; bad?: string }) {
  return (
    <p
      role="status"
      className={`not-empty:mt-4 ${bad ? "text-danger" : "text-muted"}`}
    >
      {bad || good}
    </p>
  );
}

/** For guests: an email and a password, and everything here is theirs to keep. */
export function KeepAccount({ was }: { was: string }) {
  const { account: t, auth } = useI18n().messages;
  const { state, form, error, problem, pending } = useAccountForm((now, data) =>
    moving(keepSteadily, was)(now, data),
  );
  return (
    <form {...form} className="mt-6">
      <div className="grid gap-4">
        <TextField
          name="username"
          label={auth.username}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          defaultValue={state.values?.username}
          error={error("username")}
        />
        <TextField
          name="email"
          type="email"
          label={auth.email}
          autoComplete="email"
          defaultValue={state.values?.email}
          error={error("email")}
        />
        <PasswordField
          name="password"
          label={auth.password}
          hint={auth.passwordHint}
          autoComplete="new-password"
          error={error("password")}
        />
      </div>
      <Button disabled={pending} className="mt-6 w-full">
        {pending ? auth.wait : t.keep}
      </Button>
      <Result bad={problem} good={state.confirm && auth.confirmEmail} />
    </form>
  );
}

export function ChangeUsername({ username }: { username: string }) {
  const { account: t, auth } = useI18n().messages;
  const { state, form, error, problem, pending } = useAccountForm((now, data) =>
    moving(usernameSteadily, username)(now, data),
  );
  return (
    <form {...form} className="max-w-[448px]">
      <TextField
        name="username"
        label={auth.username}
        hint={t.usernameHint}
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        defaultValue={state.values?.username ?? username}
        error={error("username")}
      />
      <Button variant="quiet" disabled={pending} className="mt-4">
        {pending ? auth.wait : t.changeUsername}
      </Button>
      <Result bad={problem} good={state.done && t.saved} />
    </form>
  );
}

export function ChangePassword() {
  const { account: t, auth } = useI18n().messages;
  const { state, form, error, problem, pending } =
    useAccountForm(passwordSteadily);
  return (
    <form {...form} className="max-w-[448px]">
      <div className="grid gap-4">
        <PasswordField
          name="current"
          label={t.passwordNow}
          autoComplete="current-password"
          error={error("current")}
        />
        <PasswordField
          name="password"
          label={t.passwordNew}
          hint={auth.passwordHint}
          autoComplete="new-password"
          error={error("password")}
        />
      </div>
      <Button variant="quiet" disabled={pending} className="mt-4">
        {pending ? auth.wait : t.changePassword}
      </Button>
      <Result bad={problem} good={state.done && t.passwordDone} />
    </form>
  );
}

/** Saves at once, like a switch. */
export function Visibility({ saved }: { saved: "public" | "friends" }) {
  const { account: t, authErrors } = useI18n().messages;
  const [picked, setPicked] = useState(saved);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  const pick = (next: typeof saved) =>
    start(async () => {
      const before = picked;
      setPicked(next);
      setFailed(false);
      if (await visibilitySteadily(next)) return;
      setPicked(before);
      setFailed(true);
    });
  return (
    <fieldset className="max-w-[448px]">
      <legend className="sr-only">{t.whoSees}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {(["friends", "public"] as const).map((choice) => (
          <label
            key={choice}
            className="flex min-h-12 cursor-pointer items-center gap-2 rounded-control border border-line px-4 py-2 has-checked:border-accent"
          >
            <input
              type="radio"
              name="visibility"
              value={choice}
              checked={picked === choice}
              disabled={pending}
              onChange={() => pick(choice)}
              className="size-4 shrink-0 accent-accent"
            />
            {choice === "friends" ? t.onlyFriends : t.everyone}
          </label>
        ))}
      </div>
      <p className="mt-2 text-sm text-pretty text-muted">{t.whoSeesHint}</p>
      <Result bad={failed ? authErrors.failed : undefined} />
    </fieldset>
  );
}

/** Asks for the password, so a phone left open is not enough. */
export function DeleteAccount({
  username,
  guest,
}: {
  username: string;
  guest: boolean;
}) {
  const { account: t, auth, authErrors } = useI18n().messages;
  const [password, setPassword] = useState("");
  return (
    <ConfirmButton
      label={t.delete}
      text={t.deleteAsk}
      keep={t.keepMine}
      onYes={async () => {
        if (!guest && !password) return authErrors.passwordMissing;
        const problem = await removeAccount(password);
        if (problem) return authErrors[problem];
        forgetDevice(username);
        // A fresh start: nothing of theirs stays in this tab.
        window.location.replace("/");
        return true;
      }}
    >
      {!guest && (
        <div className="mt-4">
          <PasswordField
            name="sure"
            label={auth.password}
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
      )}
    </ConfirmButton>
  );
}
