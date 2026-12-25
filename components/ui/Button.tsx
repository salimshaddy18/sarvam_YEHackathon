import type { ComponentProps } from "react";

const styles = {
  primary: "bg-accent text-on-accent",
  quiet: "border border-line text-ink hover:border-muted",
};

type Props = ComponentProps<"button"> & { variant?: keyof typeof styles };

/** Use one primary button per screen. Everything else is quiet. */
export function Button({ variant = "primary", className = "", ...props }: Props) {
  return (
    <button
      className={`min-h-12 cursor-pointer rounded-control px-6 font-medium transition-transform duration-(--fast) ease-glide active:scale-[0.98] disabled:cursor-default disabled:opacity-60 ${styles[variant]} ${className}`}
      {...props}
    />
  );
}
