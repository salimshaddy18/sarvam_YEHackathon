import type { ComponentProps, ReactNode } from "react";

type Props = Omit<ComponentProps<"input">, "id"> & {
  name: string;
  label: string;
  hint?: string;
  error?: string;
  /** A small control inside the right edge, such as Show password. */
  action?: ReactNode;
};

export function TextField({ name, label, hint, error, action, ...props }: Props) {
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      <div className="relative mt-1">
        <input
          id={name}
          name={name}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? `${name}-note` : undefined}
          className={`h-12 w-full rounded-control border bg-surface px-4 text-ink ${action ? "pr-16" : ""} ${error ? "border-danger" : "border-muted"}`}
          {...props}
        />
        {action && <div className="absolute inset-y-0 right-0">{action}</div>}
      </div>
      {note && (
        <p
          id={`${name}-note`}
          className={`mt-1 text-sm ${error ? "text-danger" : "text-muted"}`}
        >
          {note}
        </p>
      )}
    </div>
  );
}
