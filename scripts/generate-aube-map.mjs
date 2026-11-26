#!/usr/bin/env node
/**
 * Draws the map of the area served: Troyes and the neighbouring communes, with
 * the outline of the Aube in a corner to place them.
 *
 *   node scripts/generate-aube-map.mjs
 *
 * Reads the commune boundaries from the public geo.api.gouv.fr and writes
 * src/content/aube-map.ts. Run it again after adding a commune to
 * src/content/troyes.ts, and add the commune to SERVED below.
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const SOURCE = "https://geo.api.gouv.fr/departements/10/communes?fields=nom,code,centre,contour&format=json";

const MAIN = "Troyes";

/** Served communes, and where their name sits around the marker. */
const SERVED = {
  Troyes: { side: "right", dx: 20, dy: -14 },
  "Sainte-Savine": { side: "left", dy: 4 },
  "Saint-André-les-Vergers": { side: "left", dy: 9 },
  "La Chapelle-Saint-Luc": { side: "left", dy: -4 },
  "Saint-Julien-les-Villas": { side: "right" },
  "Pont-Sainte-Marie": { side: "right", dy: -4 },
  "Les Noës-près-Troyes": { side: "left", dy: -4 },
  "Rosières-près-Troyes": { side: "bottom", dx: -30 },
  "Saint-Parres-aux-Tertres": { side: "right" },
  Bréviandes: { side: "right", dy: 6 },
  "Saint-Germain": { side: "left" },
  "La Rivière-de-Corps": { side: "left", dy: -8 },
  "Creney-près-Troyes": { side: "right" },
};

const MAP = { width: 590, height: 440, box: { x: 65, y: 22, width: 400, height: 396 } };
/** Where the outline of the department sits, in the empty corner of the map. */
const INSET = { x: 18, y: 18, width: 132, height: 112 };

const rings = (geometry) =>
  geometry.type === "Polygon" ? geometry.coordinates : geometry.coordinates.flat();

/** Rings bounding a set of communes: the edges that belong to one commune only. */
function outline(communes) {
  const key = ([lon, lat]) => `${lon},${lat}`;
  const edges = new Map();
  for (const commune of communes) {
    for (const ring of rings(commune.contour)) {
      for (let i = 0; i < ring.length - 1; i++) {
        const [a, b] = [ring[i], ring[i + 1]];
        if (key(a) === key(b)) continue;
        const id = [key(a), key(b)].sort().join("|");
        if (edges.has(id)) edges.set(id, null);
        else edges.set(id, [a, b]);
      }
    }
  }
  const next = new Map();
  const link = (a, b) => next.set(key(a), [...(next.get(key(a)) ?? []), b]);
  for (const edge of edges.values()) {
    if (!edge) continue;
    link(edge[0], edge[1]);
    link(edge[1], edge[0]);
  }
  const seen = new Set();
  const loops = [];
  for (const edge of edges.values()) {
    if (!edge || seen.has(key(edge[0]))) continue;
    const loop = [];
    let previous = null;
    let current = edge[0];
    while (current && !seen.has(key(current))) {
      seen.add(key(current));
      loop.push(current);
      const following = next.get(key(current)).find((p) => !previous || key(p) !== key(previous));
      previous = current;
      current = following;
    }
    if (loop.length > 3) loops.push(loop);
  }
  return loops.sort((a, b) => b.length - a.length);
}

function bounds(points) {
  const lons = points.map((p) => p[0]);
  const lats = points.map((p) => p[1]);
  return { west: Math.min(...lons), east: Math.max(...lons), south: Math.min(...lats), north: Math.max(...lats) };
}

/** Flat projection, good enough at this scale, fitted and centred in a box. */
function projection(points, box) {
  const b = bounds(points);
  const squeeze = Math.cos((((b.north + b.south) / 2) * Math.PI) / 180);
  const spanX = (b.east - b.west) * squeeze;
  const spanY = b.north - b.south;
  const scale = Math.min(box.width / spanX, box.height / spanY);
  const left = box.x + (box.width - spanX * scale) / 2;
  const top = box.y + (box.height - spanY * scale) / 2;
  const project = ([lon, lat]) => [left + (lon - b.west) * squeeze * scale, top + (b.north - lat) * scale];
  /** One degree of latitude is 111.2 km. */
  project.pxPerKm = scale / 111.2;
  return project;
}

/** Douglas-Peucker on an open line. */
function simplify(points, tolerance) {
  const keep = new Array(points.length).fill(false);
  keep[0] = keep[points.length - 1] = true;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [first, last] = stack.pop();
    const [ax, ay] = points[first];
    const [bx, by] = points[last];
    const length = Math.hypot(bx - ax, by - ay) || 1;
    let worst = 0;
    let index = -1;
    for (let i = first + 1; i < last; i++) {
      const distance = Math.abs((by - ay) * points[i][0] - (bx - ax) * points[i][1] + bx * ay - by * ax) / length;
      if (distance > worst) [worst, index] = [distance, i];
    }
    if (worst > tolerance) {
      keep[index] = true;
      stack.push([first, index], [index, last]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

const round = (n) => Math.round(n * 10) / 10;

function pathOf(ring, project, tolerance) {
  const points = ring.map(project);
  // Split the closed ring at its farthest point so both halves simplify well.
  let far = 0;
  for (let i = 1; i < points.length; i++) {
    if (Math.hypot(points[i][0] - points[0][0], points[i][1] - points[0][1]) > Math.hypot(points[far][0] - points[0][0], points[far][1] - points[0][1])) far = i;
  }
  const halves = [simplify(points.slice(0, far + 1), tolerance), simplify([...points.slice(far), points[0]], tolerance)];
  const simple = [...halves[0], ...halves[1].slice(1, -1)];
  return `M${simple.map(([x, y]) => `${round(x)} ${round(y)}`).join("L")}Z`;
}

const response = await fetch(SOURCE);
if (!response.ok) throw new Error(`geo.api.gouv.fr answered ${response.status}`);
const communes = await response.json();
const byName = new Map(communes.map((c) => [c.nom, c]));
const find = (name) => {
  const commune = byName.get(name);
  if (!commune) throw new Error(`No commune named "${name}" in the Aube`);
  return commune;
};
const centre = (commune) => commune.centre.coordinates;

const served = Object.keys(SERVED).map(find);
const toMap = projection(served.flatMap((c) => rings(c.contour).flat()), MAP.box);

const [border] = outline(communes);
const toInset = projection(border, INSET);
const [insetX, insetY] = toInset(centre(find(MAIN)));

const map = {
  width: MAP.width,
  height: MAP.height,
  pxPerKm: round(toMap.pxPerKm),
  inset: {
    outline: pathOf(border, toInset, 0.35),
    main: { x: round(insetX), y: round(insetY) },
    /** Under the outline, for its name. */
    label: { x: INSET.x + INSET.width / 2, y: INSET.y + INSET.height + 14 },
  },
  communes: served
    // The main commune last, so that it is drawn over its neighbours.
    .sort((a, b) => Number(a.nom === MAIN) - Number(b.nom === MAIN))
    .map((commune) => {
      const [x, y] = toMap(centre(commune));
      const { side, dx = 0, dy = 0 } = SERVED[commune.nom];
      return {
        name: commune.nom,
        main: commune.nom === MAIN,
        shape: rings(commune.contour)
          .map((ring) => pathOf(ring, toMap, 0.6))
          .join(""),
        x: round(x),
        y: round(y),
        label: { side, dx, dy },
      };
    }),
};

const file = `/**
 * Map of the area served. Generated by scripts/generate-aube-map.mjs from the
 * commune boundaries of geo.api.gouv.fr: do not edit by hand.
 */
export type MapSide = "left" | "right" | "top" | "bottom";

export const aubeMap: {
  width: number;
  height: number;
  pxPerKm: number;
  /** Outline of the department, in a corner of the map. */
  inset: { outline: string; main: { x: number; y: number }; label: { x: number; y: number } };
  communes: {
    name: string;
    main: boolean;
    shape: string;
    x: number;
    y: number;
    label: { side: MapSide; dx: number; dy: number };
  }[];
} = ${JSON.stringify(map, null, 2)};
`;

const target = path.join(root, "src/content/aube-map.ts");
await writeFile(target, file);
console.log(`Wrote ${path.relative(root, target)} (${(file.length / 1024).toFixed(1)} kB)`);
console.log(`${map.communes.length} communes, ${map.pxPerKm} px per km.`);
