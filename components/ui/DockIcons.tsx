import type { ReactNode } from "react";

/*
 * The dock's icons, drawn from Lucide (ISC licence) and split into parts so
 * each can move in its own way. The movements are in globals.css.
 */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="overflow-visible"
    >
      {children}
    </svg>
  );
}

/** The leaning book tips over to rest against the others. */
export function LibraryIcon() {
  return (
    <Icon>
      <rect width="8" height="18" x="3" y="3" rx="1" />
      <path d="M7 3v18" />
      <path
        className="icon-lean"
        d="M20.4 18.9c.2.5-.1 1.1-.6 1.3l-1.9.7c-.5.2-1.1-.1-1.3-.6L11.1 5.1c-.2-.5.1-1.1.6-1.3l1.9-.7c.5-.2 1.1.1 1.3.6Z"
      />
    </Icon>
  );
}

/** The two pages open out from the spine. */
export function ReadingIcon() {
  return (
    <Icon>
      <path d="M12 5v16" />
      <path
        className="icon-open"
        d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"
      />
    </Icon>
  );
}

/** The swords come in from each side and cross. */
export function BattleIcon() {
  return (
    <Icon>
      <g className="icon-sword-left">
        <path d="M14.5 17.5 3.586 6.586A2 2 0 0 1 3 5.172V3h2.172a2 2 0 0 1 1.414.586L17.5 14.5" />
        <path d="m13 19 6-6" />
        <path d="m16 16 4 4" />
        <path d="m19 21 2-2" />
      </g>
      <g className="icon-sword-right">
        <path d="m14.828 6.172 2.586-2.586A2 2 0 0 1 18.828 3H21v2.172a2 2 0 0 1-.586 1.414l-2.586 2.586" />
        <path d="m5 14 4 4" />
        <path d="m5 21-2-2" />
        <path d="M7.5 16.5 4 20" />
      </g>
    </Icon>
  );
}

/** The person looks up into the frame. */
export function ProfileIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="10" />
      <g className="icon-greet">
        <circle cx="12" cy="10" r="3" />
        <path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662" />
      </g>
    </Icon>
  );
}
