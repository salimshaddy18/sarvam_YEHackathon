import { useId } from "react";
import { patternOf, threadOf } from "@/lib/books/threads";
import type { ReadingDay } from "@/lib/habit";

const width = 120;
const edge = 6;
const hem = 14;
const tassel = 64;
const plain = "#eadfc6";
const thread = "#cdbb94";
const cord = "#8f3a2c";

/** Longer reading makes a wider row. An hour fills it. */
const rowOf = (day?: ReadingDay) =>
  day ? 9 + (Math.min(day.minutes, 60) / 60) * 9 : 4;

/** Small woven figures, side by side across the row. */
const patterns: ((x: number, y: number, r: number) => string)[] = [
  // Diamonds
  (x, y, r) => `M${x} ${y - r}l${r} ${r}l${-r} ${r}l${-r} ${-r}z`,
  // Temple steps
  (x, y, r) =>
    `M${x - r} ${y + r}v${-r * 0.7}h${r * 0.6}v${-r * 0.7}h${r * 0.8}v${r * 0.7}h${r * 0.6}v${r * 0.7}z`,
  // Triangles
  (x, y, r) => `M${x - r} ${y + r}l${r} ${-2 * r}l${r} ${2 * r}z`,
  // Crosses
  (x, y, r) =>
    `M${x - r} ${y - r * 0.35}h${r * 0.65}v${-r * 0.65}h${r * 0.7}v${r * 0.65}h${r * 0.65}v${r * 0.7}h${-r * 0.65}v${r * 0.65}h${-r * 0.7}v${-r * 0.65}h${-r * 0.65}z`,
  // Hourglasses
  (x, y, r) => `M${x - r} ${y - r}h${2 * r}l${-2 * r} ${2 * r}h${2 * r}z`,
  // Reeds
  (x, y, r) => `M${x - r * 0.4} ${y - r}h${r * 0.8}v${2 * r}h${-r * 0.8}z`,
];

function figures(slug: string, middle: number, height: number) {
  const draw = patterns[patternOf(slug, patterns.length)];
  const size = Math.min(5, height * 0.3);
  const count = 9;
  const step = (width - 2 * edge) / count;
  return Array.from({ length: count }, (_, i) =>
    draw(edge + step * (i + 0.5), middle, size),
  ).join("");
}

/**
 * A month of reading as a woven bookmark. Every day read is a row in the colour
 * of its book. A day without reading is a thin plain row, and the days to come
 * are loose threads. A month that is over ends in a tassel.
 */
export function Bookmark({
  days,
  dates,
  today,
  chosen,
  onChoose,
  label,
  className,
  ref,
}: {
  days: ReadingDay[];
  /** Every date of the month. */
  dates: string[];
  today: string;
  chosen?: string | null;
  onChoose?: (day: string) => void;
  label: string;
  className?: string;
  ref?: React.Ref<SVGSVGElement>;
}) {
  const id = useId();
  // Today is only woven once it has been read.
  const past = dates.filter(
    (date) => date < today || days.some(({ day }) => day === date),
  );
  const rows = past.reduce<
    { date: string; read?: ReadingDay; y: number; height: number }[]
  >((all, date) => {
    const read = days.find(({ day }) => day === date);
    const last = all.at(-1);
    const y = last ? last.y + last.height : hem;
    return [...all, { date, read, y, height: rowOf(read) }];
  }, []);
  const last = rows.at(-1);
  const woven = last ? last.y + last.height : hem;
  const loose = dates.length - past.length;
  const cloth = loose > 0 ? woven + 24 + loose * 6 : woven + hem;
  const height = loose > 0 ? cloth + 4 : cloth + tassel;

  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label={label}
      className={className}
    >
      <defs>
        {/* Over and under, so the flat colours look like cloth. */}
        <pattern id={id} width="4" height="3" patternUnits="userSpaceOnUse">
          <path d="M0 0h2v1.5h-2zM2 1.5h2v1.5h-2z" fill="#000" opacity=".12" />
          <path d="M2 0h2v.6h-2zM0 1.5h2v.6h-2z" fill="#fff" opacity=".16" />
        </pattern>
      </defs>

      {loose > 0 && (
        <path
          d={Array.from({ length: 19 }, (_, i) => {
            const x = edge + 1.5 + i * 5.83;
            // Cut by hand, so no two hang the same.
            return `M${x} ${woven - 1}q${((i * 7) % 5) - 2} ${(cloth - woven) / 2} ${((i * 3) % 4) - 1.5} ${cloth - woven - ((i * 5) % 9)}`;
          }).join("")}
          fill="none"
          stroke={thread}
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      )}

      <rect x="2" width={width - 4} height={hem} fill={cord} />
      <circle cx={width / 2} cy={hem / 2} r="3" fill={plain} />
      {rows.map(({ date, read, y, height }) => {
        if (!read)
          return (
            <rect
              key={date}
              x="2"
              y={y}
              width={width - 4}
              height={height}
              fill={plain}
            />
          );
        const [cloth, pattern] = threadOf(read.books[0]);
        const second = read.books[1] && threadOf(read.books[1])[0];
        const main = second ? height - 3 : height;
        return (
          <g
            key={date}
            onClick={onChoose && (() => onChoose(date))}
            className={onChoose && "cursor-pointer"}
          >
            <rect x="2" y={y} width={width - 4} height={height} fill={cloth} />
            <path
              d={figures(read.books[0], y + main / 2, main)}
              fill={pattern}
            />
            {second && (
              <rect
                x="2"
                y={y + main}
                width={width - 4}
                height="3"
                fill={second}
              />
            )}
          </g>
        );
      })}
      {loose === 0 && (
        <>
          <rect x="2" y={woven} width={width - 4} height={hem} fill={cord} />
          <path
            d={Array.from({ length: 13 }, (_, i) => {
              const x = width / 2 - 9 + i * 1.5;
              return `M${width / 2 + (i - 6) * 0.7} ${cloth + 16}L${x} ${height - ((i * 5) % 6)}`;
            }).join("")}
            stroke={cord}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path d={`M${width / 2} ${cloth}v10`} stroke={cord} strokeWidth="3" />
          <rect
            x={width / 2 - 6}
            y={cloth + 8}
            width="12"
            height="10"
            rx="4"
            fill={cord}
          />
          <path
            d={`M${width / 2 - 6} ${cloth + 16}h12`}
            stroke={plain}
            strokeWidth="1.5"
          />
        </>
      )}
      <rect
        x="2"
        width={width - 4}
        height={loose > 0 ? woven : cloth}
        fill={`url(#${id})`}
        pointerEvents="none"
      />
      {/* The firm edge on both sides. */}
      <path
        d={`M3.5 0V${loose > 0 ? woven : cloth}M${width - 3.5} 0V${loose > 0 ? woven : cloth}`}
        stroke={cord}
        strokeWidth="3"
        pointerEvents="none"
      />
      {rows.map(
        ({ date, y, height }) =>
          date === chosen && (
            <path
              key={date}
              d={`M0 ${y}h${width}M0 ${y + height}h${width}`}
              className="stroke-ink"
              strokeWidth="2"
              pointerEvents="none"
            />
          ),
      )}
    </svg>
  );
}
