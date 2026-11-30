import { TILE } from '../art/tiles';
import { furnitureType, type FurnitureUse } from './furniture';
import { WorldGrid, type Point } from './grid';

/**
 * A district (area) is pure data: an ASCII map plus named spots and exits,
 * stored as src/world/districts/<id>.json and registered in
 * districts/index.ts (see docs/EXTENDING.md). The engine builds tiles,
 * collision and scenery from it.
 *
 * Map legend:
 *   # edge · . cobbles · g grass · R roof · W wall · w window · D door
 *   H Rathaus · h Rathaus window · A arcade · ~ water · o fountain rim
 *   s steps · c church roof · C church wall · i church window · d church door
 *   V vent (warm) · L street lamp · T tree · B bench
 *   Neckar: m quay (Neckarmauer, walkable) · M river wall · Z plaster house
 *   z plaster window · Y tower wall · y tower window · P tower roof
 *   j jetty · K Stocherkahn (walkable) · b bridge deck · N bridge parapet
 *   Bota: G greenhouse glass · q greenhouse roof · , gravel path (walkable)
 *   X hedge · e flower/herb bed
 *   Rooms: F wooden floor · f rug · Q shelter tiles · U wallpaper wall ·
 *   I shelter wall · u room window · O door mat (walkable, put the exit here)
 *
 * An exit may also sit on a door (D) in a house front: walking into the door
 * enters the house (an interior district). Cats never use doors.
 */
export interface Exit extends Point {
  /** Where this exit leads. Omitted = a dead end where cats come and go. */
  to?: { district: string; entry: string };
  /** Free-text remark for whoever edits the map; ignored by the game. */
  note?: string;
}

/** A piece of furniture in a room (types in src/world/furniture.ts). */
export interface FurniturePlacement extends Point {
  type: string;
}

export interface PlacedFurniture extends FurniturePlacement {
  w: number;
  h: number;
  use?: FurnitureUse;
  /** Pixel position where a cat sits or naps on it, if cats like it. */
  perch?: Point;
  /** Walkable tile next to it from where a cat hops up. */
  from?: Point;
}

export interface DistrictDef {
  id: string;
  /** What the area looks like, for whoever edits the map; ignored by the game. */
  description?: string;
  /** Rows of map characters, all the same length. */
  map: string[];
  /** Named places where cats sit, NPCs stand or quest things happen (tile coordinates). */
  spots: Record<string, Point[]>;
  /** Alleys out of the district. */
  exits: Exit[];
  /** Named arrival points; 'start' is used for a new game. */
  entries: Record<string, Point>;
  /** Optional: district stays locked until this story flag is set. */
  requiresFlag?: string;
  /** Optional: only open while this calendar event is on (src/data/events.json), e.g. the Tierheim. */
  requiresEvent?: string;
  /** A room: no weather, no snow, softer night. */
  interior?: boolean;
  /** The player's own flat: the bed is here and an adopted cat lives here. */
  home?: boolean;
  /** Furniture standing in a room; it blocks its tiles. */
  furniture?: FurniturePlacement[];
}

export interface District {
  def: DistrictDef;
  width: number;
  height: number;
  tiles: number[][];
  grid: WorldGrid;
  /** Window tiles, lit at night. */
  windows: Point[];
  lamps: Point[];
  trees: Point[];
  benches: Point[];
  furniture: PlacedFurniture[];
  /** Exits through house doors (cats don't use these). */
  doors: Exit[];
}

const WALKABLE = new Set(['.', 'g', 'A', 's', 'V', 'm', 'j', 'K', 'b', ',', 'F', 'f', 'Q', 'O']);

const BASE_TILE: Record<string, number> = {
  '#': TILE.VOID,
  g: TILE.GRASS,
  R: TILE.ROOF,
  W: TILE.WALL,
  w: TILE.WINDOW,
  D: TILE.DOOR,
  H: TILE.RATHAUS,
  h: TILE.RATHAUS_WINDOW,
  A: TILE.ARCADE,
  '~': TILE.WATER,
  o: TILE.RIM,
  s: TILE.STEPS,
  c: TILE.CHURCH_ROOF,
  C: TILE.CHURCH_WALL,
  i: TILE.CHURCH_WINDOW,
  d: TILE.CHURCH_DOOR,
  V: TILE.VENT,
  T: TILE.GRASS,
  m: TILE.QUAY,
  M: TILE.MAUER,
  Y: TILE.TOWER,
  y: TILE.TOWER_WINDOW,
  P: TILE.CHURCH_ROOF,
  j: TILE.JETTY,
  K: TILE.BOAT,
  b: TILE.BRIDGE,
  N: TILE.PARAPET,
  G: TILE.GLASS,
  q: TILE.GLASS_ROOF,
  ',': TILE.GRAVEL,
  X: TILE.HEDGE,
  e: TILE.BED,
  F: TILE.FLOOR,
  f: TILE.RUG,
  Q: TILE.SHELTER_FLOOR,
  U: TILE.WALLPAPER,
  I: TILE.SHELTER_WALL,
  u: TILE.ROOM_WINDOW,
  O: TILE.DOORMAT,
};

const PLASTER_WALLS = [TILE.PLASTER_A, TILE.PLASTER_B, TILE.PLASTER_C];
const PLASTER_WINDOWS = [TILE.PLASTER_WINDOW_A, TILE.PLASTER_WINDOW_B, TILE.PLASTER_WINDOW_C];

/**
 * Plaster houses cycle through three colours. A house is a run of Z/z in a
 * row; give neighbouring houses a gap (another tile) so they count as two.
 */
function plasterColour(row: string, x: number): number {
  let runs = 0;
  for (let i = 0; i <= x; i++) if ('Zz'.includes(row[i]) && !'Zz'.includes(row[i - 1] ?? '')) runs++;
  return (runs - 1) % 3;
}

const COBBLES = [TILE.COBBLE, TILE.COBBLE_2, TILE.COBBLE_3];

/** Lamps and benches stand on whatever ground is next to them: cobbles, grass or gravel. */
function groundAround(map: string[], x: number, y: number): string {
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) {
    const c = map[y + dy]?.[x + dx];
    if (c && WALKABLE.has(c)) return c;
  }
  return '.';
}

export function buildDistrict(def: DistrictDef): District {
  const { map } = def;
  const height = map.length;
  const width = map[0].length;
  if (map.some((r) => r.length !== width)) throw new Error(`District "${def.id}": map rows differ in length`);

  const tiles: number[][] = [];
  const solid: boolean[] = [];
  const windows: Point[] = [];
  const lamps: Point[] = [];
  const trees: Point[] = [];
  const benches: Point[] = [];

  for (let y = 0; y < height; y++) {
    const row: number[] = [];
    for (let x = 0; x < width; x++) {
      const ch = map[y][x];
      const ground = ch === 'L' || ch === 'B' ? groundAround(map, x, y) : ch;
      let id = BASE_TILE[ground] ?? COBBLES[(x * 7 + y * 13) % 3];
      // Roof rows above a wall get a gutter edge.
      const below = map[y + 1]?.[x];
      if (ch === 'R' && below !== 'R') id = TILE.ROOF_EDGE;
      if ((ch === 'c' || ch === 'P') && below !== ch) id = TILE.ROOF_SLATE_EDGE;
      if (ch === 'U' && below && WALKABLE.has(below)) id = TILE.WALLPAPER_BASE;
      if (ch === 'I' && below && WALKABLE.has(below)) id = TILE.SHELTER_WALL_BASE;
      if (ch === 'Z') id = PLASTER_WALLS[plasterColour(map[y], x)];
      if (ch === 'z') id = PLASTER_WINDOWS[plasterColour(map[y], x)];
      if (ch === 'K' && map[y][x - 1] !== 'K') id = TILE.BOAT_L;
      else if (ch === 'K' && map[y][x + 1] !== 'K') id = TILE.BOAT_R;
      row.push(id);

      solid.push(!WALKABLE.has(ch));
      if ('whizy'.includes(ch)) windows.push({ x, y });
      if (ch === 'L') lamps.push({ x, y });
      if (ch === 'T') trees.push({ x, y });
      if (ch === 'B') benches.push({ x, y });
    }
    tiles.push(row);
  }

  const grid = new WorldGrid(width, height, solid);
  // A door with an exit can be walked into.
  const doors = def.exits.filter((e) => e.to && map[e.y]?.[e.x] === 'D');
  for (const d of doors) grid.setSolid(d.x, d.y, false);
  const check = (what: string, p: Point) => {
    if (grid.isSolid(p.x, p.y)) throw new Error(`District "${def.id}": ${what} at ${p.x},${p.y} is not walkable`);
  };
  for (const [name, points] of Object.entries(def.spots)) points.forEach((p) => check(`spot "${name}"`, p));
  def.exits.forEach((p) => check('exit', p));
  for (const [name, p] of Object.entries(def.entries)) check(`entry "${name}"`, p);

  const furniture = placeFurniture(def, grid);
  return { def, width, height, tiles, grid, windows, lamps, trees, benches, furniture, doors };
}

/** Blocks the furniture's tiles and works out where cats hop up onto it. */
function placeFurniture(def: DistrictDef, grid: WorldGrid): PlacedFurniture[] {
  const reserved = new Map<string, string>();
  for (const [name, points] of Object.entries(def.spots)) points.forEach((p) => reserved.set(`${p.x},${p.y}`, `spot "${name}"`));
  for (const [name, p] of Object.entries(def.entries)) reserved.set(`${p.x},${p.y}`, `entry "${name}"`);
  def.exits.forEach((p) => reserved.set(`${p.x},${p.y}`, 'an exit'));

  const placed = (def.furniture ?? []).map((f) => {
    const type = furnitureType(f.type);
    for (let y = f.y; y < f.y + type.h; y++) {
      for (let x = f.x; x < f.x + type.w; x++) {
        const what = `District "${def.id}": ${f.type} at ${x},${y}`;
        if (grid.isSolid(x, y)) throw new Error(`${what} is not on walkable ground`);
        const clash = reserved.get(`${x},${y}`);
        if (clash) throw new Error(`${what} blocks ${clash}`);
        reserved.set(`${x},${y}`, f.type);
      }
    }
    return { ...f, w: type.w, h: type.h, use: type.use, perchAt: type.perch };
  });
  for (const f of placed) for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) grid.setSolid(x, y, true);

  return placed.map(({ perchAt, ...f }) => {
    if (!perchAt) return f;
    const perch = { x: f.x * 16 + perchAt.x, y: f.y * 16 + perchAt.y };
    // The walkable neighbour tile closest to the perch.
    let from: Point | undefined;
    let best = Infinity;
    for (let y = f.y - 1; y <= f.y + f.h; y++) {
      for (let x = f.x - 1; x <= f.x + f.w; x++) {
        if (grid.isSolid(x, y)) continue;
        const d = Math.hypot(x * 16 + 8 - perch.x, y * 16 + 8 - perch.y);
        if (d < best) {
          best = d;
          from = { x, y };
        }
      }
    }
    if (!from) throw new Error(`District "${def.id}": cats can't reach the ${f.type} at ${f.x},${f.y}`);
    return { ...f, perch, from };
  });
}
