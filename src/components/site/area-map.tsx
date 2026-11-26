import { aubeMap, type MapSide } from "@/content/aube-map";
import { area } from "@/content/troyes";
import { cn } from "@/lib/cn";

/** Where a name sits around its marker: offset, and how the text is anchored. */
function labelAt(side: MapSide, gap: number) {
  if (side === "left") return { dx: -gap, dy: 5, anchor: "end" as const };
  if (side === "right") return { dx: gap, dy: 5, anchor: "start" as const };
  if (side === "top") return { dx: 0, dy: -gap, anchor: "middle" as const };
  return { dx: 0, dy: gap + 11, anchor: "middle" as const };
}

/** Edge in the colour of the background, which keeps a name readable over the shapes. */
const halo = { paintOrder: "stroke", strokeLinejoin: "round" } as const;

/**
 * Map of the area served: Troyes and the neighbouring communes, each with its
 * marker, and the outline of the Aube in the corner. On phones the names of
 * the communes are too small to read, and are left to the text around the map.
 */
export function AreaMap({ className }: { className?: string }) {
  const { width, height, pxPerKm, inset } = aubeMap;
  const names = area.communes.map((commune) => commune.name).join(", ");
  const scaleKm = 2;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Carte de ${area.around} : ${area.name} et les communes voisines desservies (${names}).`}
      className={cn("h-auto w-full", className)}
    >
      {aubeMap.communes.map((commune) => (
        <path
          key={commune.name}
          d={commune.shape}
          className={cn("stroke-surface", commune.main ? "fill-primary/45" : "fill-primary/20")}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      ))}

      <path d={inset.outline} className="fill-accent stroke-primary/40" strokeWidth={1} strokeLinejoin="round" />
      <circle cx={inset.main.x} cy={inset.main.y} r={7} className="fill-primary/25" />
      <circle cx={inset.main.x} cy={inset.main.y} r={3.5} className="fill-primary" />
      <text
        x={inset.label.x}
        y={inset.label.y}
        textAnchor="middle"
        className="fill-primary text-[11.5px] font-semibold uppercase tracking-[0.14em]"
      >
        {area.department} ({area.departmentCode})
      </text>

      {aubeMap.communes.map((commune) => {
        const label = labelAt(commune.label.side, commune.main ? 0 : 11);
        const x = commune.x + label.dx + commune.label.dx;
        const y = commune.y + label.dy + commune.label.dy;
        return commune.main ? (
          <g key={commune.name}>
            <circle cx={commune.x} cy={commune.y} r={24} className="fill-primary/20" />
            <circle cx={commune.x} cy={commune.y} r={12} className="fill-primary stroke-surface" strokeWidth={4} />
            <text x={x} y={y} textAnchor={label.anchor} className="fill-navy stroke-surface text-[27px] font-bold" strokeWidth={6} style={halo}>
              {commune.name}
            </text>
          </g>
        ) : (
          <g key={commune.name}>
            <circle cx={commune.x} cy={commune.y} r={5} className="fill-surface stroke-primary" strokeWidth={3} />
            <text
              x={x}
              y={y}
              textAnchor={label.anchor}
              className="fill-navy stroke-surface text-[14.5px] font-semibold max-sm:hidden"
              strokeWidth={4.5}
              style={halo}
            >
              {commune.name}
            </text>
          </g>
        );
      })}

      <g transform={`translate(${width - 16 - scaleKm * pxPerKm} ${height - 12})`}>
        <path d={`M0 -5V0H${scaleKm * pxPerKm}V-5`} className="fill-none stroke-navy/50" strokeWidth={1.5} strokeLinejoin="round" />
        <text x={(scaleKm * pxPerKm) / 2} y={-8} textAnchor="middle" className="fill-navy/65 text-[12px] font-medium">
          {scaleKm} km
        </text>
      </g>
    </svg>
  );
}
