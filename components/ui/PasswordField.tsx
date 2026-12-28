"use client";

import { useState, type ComponentProps } from "react";
import { useI18n } from "@/lib/i18n/client";
import { TextField } from "./TextField";

/** A password, with a way to look at what you typed. */
export function PasswordField(
  props: Omit<ComponentProps<typeof TextField>, "type" | "action">,
) {
  const { auth: t } = useI18n().messages;
  const [shown, setShown] = useState(false);
  return (
    <TextField
      {...props}
      type={shown ? "text" : "password"}
      action={
        <button
          type="button"
          aria-label={shown ? t.hidePassword : t.showPassword}
          onClick={() => setShown(!shown)}
          className="h-12 min-w-16 cursor-pointer px-2 text-sm font-medium text-accent"
        >
          {shown ? t.hide : t.show}
        </button>
      }
    />
  );
}
