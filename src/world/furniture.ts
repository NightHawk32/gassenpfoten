import type { Point } from './grid';

/**
 * Furniture for rooms (interior districts). A district lists pieces as
 * `"furniture": [{ "type": "bed", "x": 2, "y": 3 }]`; each blocks `w`×`h`
 * tiles from its top-left tile. Textures are `furn-<type>` (src/art/interior.ts),
 * drawn standing on the bottom of the footprint, so tall pieces reach up
 * over the wall behind them.
 *
 * - `use`: what pressing E next to it does (prompt `prompt.<use>`).
 * - `perch`: pixel position (from the footprint's top-left) where a home cat
 *   likes to sit or nap. The game finds the tile it hops up from.
 */
export type FurnitureUse = 'sleep' | 'computer' | 'books' | 'plant' | 'catbed' | 'calendar' | 'sofa';

export interface FurnitureType {
  w: number;
  h: number;
  use?: FurnitureUse;
  perch?: Point;
}

export const FURNITURE: Record<string, FurnitureType> = {
  bed: { w: 2, h: 3, use: 'sleep', perch: { x: 16, y: 34 } },
  sofa: { w: 3, h: 1, use: 'sofa', perch: { x: 32, y: 4 } },
  desk: { w: 2, h: 1, use: 'computer', perch: { x: 26, y: 2 } },
  bookshelf: { w: 2, h: 1, use: 'books', perch: { x: 16, y: -24 } },
  plant: { w: 1, h: 1, use: 'plant' },
  'plant-small': { w: 1, h: 1, use: 'plant' },
  'cat-bed': { w: 1, h: 1, use: 'catbed', perch: { x: 8, y: 11 } },
  'floor-lamp': { w: 1, h: 1 },
  // Tierheim
  'cat-tree': { w: 1, h: 1, perch: { x: 8, y: -14 } },
  counter: { w: 3, h: 1 },
  'advent-board': { w: 3, h: 1, use: 'calendar' },
  'xmas-tree-small': { w: 1, h: 1 },
};

export function furnitureType(type: string): FurnitureType {
  const f = FURNITURE[type];
  if (!f) throw new Error(`Unknown furniture "${type}"`);
  return f;
}
