import type { ComponentProps } from "react";

const variants = {
  primary: "bg-accent text-on-accent",
  quiet: "border border-line text-ink hover:border-muted",
};

/** The same look for links that act like buttons. */
export const buttonStyle = (variant: keyof typeof variants) =>
  `inline-flex min-h-12 cursor-pointer items-center justify-center rounded-control px-6 py-2 text-center font-medium transition-transform duration-(--fast) ease-glide active:scale-[0.98] [&>svg]:shrink-0 disabled:cursor-default disabled:opacity-60 ${variants[variant]}`;

type Props = ComponentProps<"button"> & { variant?: keyof typeof variants };

/** Use one primary button per screen. Everything else is quiet. */
export function Button({ variant = "primary", className = "", ...props }: Props) {
  return (
    <button className={`${buttonStyle(variant)} ${className}`} {...props} />
  );
}
