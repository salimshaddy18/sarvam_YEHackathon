import css from "./fun.module.css";

/** A room code, one letter to a tile. */
export function CodeTiles({ code }: { code: string }) {
  return (
    <p className="flex justify-center gap-2 font-serif text-title font-medium">
      <span className="sr-only">{code}</span>
      {[...code].map((letter, index) => (
        <span
          key={index}
          aria-hidden
          style={{ animationDelay: `${index * 80}ms` }}
          className={`grid h-16 w-12 place-items-center rounded-control border border-line bg-surface ${css.deal}`}
        >
          {letter}
        </span>
      ))}
    </p>
  );
}
