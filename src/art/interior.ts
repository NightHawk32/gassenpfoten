import Phaser from 'phaser';
import { adventDoor, ADVENT_DOORS } from '../systems/season';

/*
 * Furniture for rooms (own work, CC0): the player's flat and the Tierheim.
 * Every texture is `furn-<type>` (see src/world/furniture.ts), as wide as its
 * footprint and drawn standing on its bottom edge. Light comes from the top left.
 */

type Ctx = CanvasRenderingContext2D;

function rect(c: Ctx, color: string, x: number, y: number, w: number, h: number): void {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}

/** Pixel offsets inside textures where a light glows at night (e.g. the lamp shade). */
export const FURNITURE_GLOWS: Record<string, { x: number; y: number; color: number; scale: number }[]> = {
  'floor-lamp': [{ x: 8, y: 6, color: 0xffd58a, scale: 0.9 }],
  desk: [{ x: 11, y: 6, color: 0x8ac8ff, scale: 0.35 }],
};

function make(scene: Phaser.Scene, key: string, w: number, h: number, draw: (c: Ctx) => void): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h)!;
  draw(tex.getContext());
  tex.refresh();
}

const OUT = '#2a1c16';
const WOOD = '#8a5a34';
const WOOD_D = '#5e3a22';
const WOOD_L = '#a8784a';

function bed(c: Ctx): void {
  // 32×56: headboard at the top, blanket towards you.
  rect(c, OUT, 0, 0, 32, 56);
  rect(c, WOOD_D, 1, 1, 30, 12);
  rect(c, WOOD, 2, 2, 28, 9);
  rect(c, WOOD_L, 2, 2, 28, 2);
  rect(c, '#f2ede4', 2, 11, 28, 43); // sheet
  rect(c, '#ffffff', 5, 13, 22, 8); // pillow
  rect(c, '#dcd6ca', 5, 19, 22, 2);
  rect(c, '#4a6a9a', 2, 24, 28, 30); // blanket
  rect(c, '#5a7cb0', 2, 24, 28, 4);
  rect(c, '#e8e4dc', 2, 24, 28, 2); // turned-down sheet
  for (let y = 31; y < 54; y += 6) for (let x = 5; x < 30; x += 8) rect(c, '#e8c860', x + ((y / 6) % 2) * 4, y, 2, 2);
  rect(c, '#3a5480', 2, 52, 28, 2);
  rect(c, WOOD_D, 1, 54, 30, 2);
}

function sofa(c: Ctx): void {
  // 48×28: backrest, two cushions, armrests.
  const F = '#6a8a5a';
  const FD = '#4e6a42';
  const FL = '#86a676';
  rect(c, OUT, 0, 0, 48, 28);
  rect(c, FD, 1, 1, 46, 26);
  rect(c, F, 6, 2, 36, 10); // backrest
  rect(c, FL, 6, 2, 36, 2);
  rect(c, FL, 6, 12, 17, 8); // seat cushions
  rect(c, FL, 25, 12, 17, 8);
  rect(c, F, 6, 18, 17, 2);
  rect(c, F, 25, 18, 17, 2);
  rect(c, FD, 23, 12, 2, 8);
  rect(c, F, 1, 6, 5, 20); // armrests
  rect(c, F, 42, 6, 5, 20);
  rect(c, FL, 1, 6, 5, 2);
  rect(c, FL, 42, 6, 5, 2);
  rect(c, FD, 6, 20, 36, 6); // front
  rect(c, '#e8c860', 9, 5, 7, 6); // a throw pillow
  rect(c, '#c8a040', 9, 9, 7, 2);
  rect(c, WOOD_D, 3, 26, 3, 2);
  rect(c, WOOD_D, 42, 26, 3, 2);
}

function desk(c: Ctx): void {
  // 32×30: monitor and keyboard on top, drawers on the right.
  rect(c, OUT, 3, 0, 17, 12); // monitor
  rect(c, '#3a3a48', 4, 1, 15, 10);
  rect(c, '#5aa0d8', 5, 2, 13, 7);
  rect(c, '#8ac8f0', 5, 2, 13, 2);
  rect(c, '#e8f0f8', 7, 5, 6, 1);
  rect(c, '#e8f0f8', 7, 7, 4, 1);
  rect(c, '#3a3a48', 10, 11, 3, 2);
  rect(c, OUT, 0, 12, 32, 18);
  rect(c, WOOD_L, 1, 13, 30, 3); // desk top
  rect(c, '#d8d4cc', 5, 13, 11, 2); // keyboard
  rect(c, '#b4b0a8', 5, 14, 11, 1);
  rect(c, '#d8d4cc', 17, 13, 3, 2); // mouse
  rect(c, '#e85a4a', 24, 12, 4, 3); // mug
  rect(c, WOOD, 1, 16, 30, 3);
  rect(c, WOOD_D, 2, 19, 3, 10); // leg
  rect(c, WOOD, 19, 19, 11, 10); // drawers
  rect(c, WOOD_D, 19, 23, 11, 1);
  rect(c, '#e8c860', 23, 21, 3, 1);
  rect(c, '#e8c860', 23, 26, 3, 1);
}

function bookshelf(c: Ctx): void {
  // 32×40: four shelves of books, a little plant on top.
  rect(c, OUT, 0, 0, 32, 40);
  rect(c, WOOD, 1, 1, 30, 38);
  rect(c, WOOD_L, 1, 1, 30, 2);
  const colours = ['#b84a4a', '#4a6ab0', '#e8c860', '#5a9a5a', '#8a5aa0', '#e88a5a', '#3a3a48', '#d8d4cc'];
  let n = 3;
  for (let shelf = 0; shelf < 4; shelf++) {
    const top = 4 + shelf * 9;
    rect(c, WOOD_D, 3, top, 26, 8);
    let x = 3;
    while (x < 28) {
      const w = 2 + (n % 3 === 0 ? 1 : 0);
      const h = 5 + (n % 4 === 1 ? 2 : n % 2);
      if ((n * 7 + shelf) % 11 === 0) {
        x += 3; // a gap
      } else {
        rect(c, colours[n % colours.length], x, top + 8 - h, w, h);
        rect(c, 'rgba(255,255,255,0.25)', x, top + 8 - h, 1, h);
      }
      x += w;
      n += 3;
    }
    rect(c, WOOD_L, 1, top + 8, 30, 1);
  }
}

function plant(c: Ctx): void {
  // 16×30: a big leafy plant in a terracotta pot.
  const leaves: [number, number, number, number, string][] = [
    [3, 2, 5, 9, '#3f7a42'], [9, 0, 5, 10, '#4c8c4c'], [1, 9, 6, 6, '#36683a'], [9, 8, 6, 7, '#3f7a42'],
    [5, 6, 6, 12, '#2f5a30'], [6, 1, 3, 4, '#5aa05a'],
  ];
  for (const [x, y, w, h, col] of leaves) rect(c, col, x, y, w, h);
  rect(c, '#2a4a2a', 7, 12, 2, 8);
  rect(c, OUT, 3, 19, 10, 11);
  rect(c, '#c0663a', 4, 20, 8, 9);
  rect(c, '#d8804e', 4, 20, 8, 2);
  rect(c, '#9a4a2a', 4, 27, 8, 2);
}

function plantSmall(c: Ctx): void {
  // 16×20: a small pot with red flowers (a Christmas star).
  rect(c, '#3f7a42', 4, 6, 8, 5);
  rect(c, '#c83a3a', 3, 2, 4, 4);
  rect(c, '#c83a3a', 9, 2, 4, 4);
  rect(c, '#e85a4a', 6, 0, 4, 4);
  rect(c, '#f0c832', 7, 3, 2, 2);
  rect(c, OUT, 4, 11, 8, 9);
  rect(c, '#e8e4dc', 5, 12, 6, 7);
  rect(c, '#c8c4bc', 5, 17, 6, 2);
}

function catBed(c: Ctx): void {
  // 16×16: a round cushion with a raised rim.
  rect(c, OUT, 1, 5, 14, 10);
  rect(c, OUT, 3, 4, 10, 12);
  rect(c, '#b84a6a', 2, 6, 12, 8);
  rect(c, '#b84a6a', 4, 5, 8, 10);
  rect(c, '#d86a8a', 4, 5, 8, 2);
  rect(c, '#f2e2d0', 4, 8, 8, 5);
  rect(c, '#e2ccb8', 4, 11, 8, 2);
}

function floorLamp(c: Ctx): void {
  // 16×36: a standard lamp with a fabric shade.
  rect(c, OUT, 3, 1, 10, 10);
  rect(c, '#f2d8a0', 4, 2, 8, 8);
  rect(c, '#fff0c8', 4, 2, 8, 2);
  rect(c, '#d8b878', 4, 9, 8, 1);
  rect(c, '#3a3440', 7, 11, 2, 22);
  rect(c, OUT, 4, 33, 8, 3);
  rect(c, '#4a4450', 5, 33, 6, 2);
}

function catTree(c: Ctx): void {
  // 16×36: a sisal post with two platforms.
  rect(c, '#c8a878', 6, 8, 4, 24);
  for (let y = 9; y < 32; y += 2) rect(c, '#a8885a', 6, y, 4, 1);
  for (const [y, w] of [[5, 16], [19, 12]] as const) {
    const x = (16 - w) / 2;
    rect(c, OUT, x, y, w, 5);
    rect(c, '#8a6aa0', x + 1, y + 1, w - 2, 3);
    rect(c, '#a88ac0', x + 1, y + 1, w - 2, 1);
  }
  rect(c, '#e8c860', 12, 24, 2, 4); // dangling toy
  rect(c, OUT, 1, 31, 14, 5);
  rect(c, '#8a6aa0', 2, 32, 12, 3);
}

function counter(c: Ctx): void {
  // 48×26: the shelter's reception desk with a bell and a cat-shaped sign.
  rect(c, '#e8e4dc', 30, 0, 12, 9); // sign
  rect(c, OUT, 30, 0, 12, 1);
  rect(c, '#3a3440', 33, 3, 6, 4);
  rect(c, '#3a3440', 33, 2, 1, 1);
  rect(c, '#3a3440', 38, 2, 1, 1);
  rect(c, '#3a3440', 35, 9, 2, 3);
  rect(c, OUT, 0, 11, 48, 15);
  rect(c, '#e8e4dc', 1, 12, 46, 3);
  rect(c, '#6a9a8a', 1, 15, 46, 10);
  rect(c, '#5a8a7a', 1, 22, 46, 3);
  rect(c, '#f0c832', 8, 9, 5, 3); // bell
  rect(c, '#c8a020', 8, 11, 5, 1);
  rect(c, '#f4f0e6', 18, 10, 8, 3); // papers
  for (let x = 4; x < 46; x += 9) rect(c, '#e8e4dc', x, 18, 5, 2);
}

function adventBoard(c: Ctx): void {
  // 48×40: the Cat Lendar, 24 little doors on a wooden board (6×4).
  const today = adventDoor() ?? 0;
  rect(c, OUT, 0, 0, 48, 34);
  rect(c, '#8a2a2a', 1, 1, 46, 32);
  rect(c, '#a83a3a', 1, 1, 46, 3);
  rect(c, '#f0c832', 21, 2, 6, 1); // a star on top
  rect(c, '#f0c832', 23, 1, 2, 3);
  for (let i = 0; i < ADVENT_DOORS; i++) {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const x = 3 + col * 7;
    const y = 6 + row * 7;
    const open = i + 1 <= today;
    if (open) {
      rect(c, '#2a1c16', x, y, 6, 6);
      // A tiny cat face peeks out.
      rect(c, '#e8e4dc', x + 1, y + 2, 4, 3);
      rect(c, '#e8e4dc', x + 1, y + 1, 1, 1);
      rect(c, '#e8e4dc', x + 4, y + 1, 1, 1);
      rect(c, '#2a2a30', x + 2, y + 3, 1, 1);
      rect(c, '#f0c8a0', x + 6, y, 1, 6); // the door, swung open
    } else {
      rect(c, (i * 5) % 3 === 0 ? '#f4ead8' : (i * 5) % 3 === 1 ? '#e8c860' : '#c8dcc8', x, y, 6, 6);
      rect(c, '#2a1c16', x + 4, y + 3, 1, 1);
    }
  }
  rect(c, WOOD_D, 6, 34, 3, 6);
  rect(c, WOOD_D, 39, 34, 3, 6);
}

function smallTree(c: Ctx): void {
  // 16×28: a little decorated fir in a pot.
  for (let y = 2; y < 21; y++) {
    const half = 1 + Math.floor(((y - 2) * 6) / 18);
    rect(c, y % 5 === 0 ? '#1e4a2c' : '#2e6a3e', 8 - half, y, half * 2, 1);
  }
  rect(c, '#f0c832', 7, 0, 2, 2);
  for (const [x, y, col] of [[6, 7, '#d83a3a'], [10, 11, '#5aa8f0'], [5, 15, '#f0c832'], [10, 18, '#d83a3a']] as const) {
    rect(c, col, x, y, 1, 1);
  }
  rect(c, OUT, 4, 21, 8, 7);
  rect(c, '#c83a3a', 5, 22, 6, 5);
}

/** Creates the furniture textures, a door wreath and a toy mouse. Called once from BootScene. */
export function registerInterior(scene: Phaser.Scene): void {
  make(scene, 'furn-bed', 32, 56, bed);
  make(scene, 'furn-sofa', 48, 28, sofa);
  make(scene, 'furn-desk', 32, 30, desk);
  make(scene, 'furn-bookshelf', 32, 40, bookshelf);
  make(scene, 'furn-plant', 16, 30, plant);
  make(scene, 'furn-plant-small', 16, 20, plantSmall);
  make(scene, 'furn-cat-bed', 16, 16, catBed);
  make(scene, 'furn-floor-lamp', 16, 36, floorLamp);
  make(scene, 'furn-cat-tree', 16, 36, catTree);
  make(scene, 'furn-counter', 48, 26, counter);
  make(scene, 'furn-advent-board', 48, 40, adventBoard);
  make(scene, 'furn-xmas-tree-small', 16, 28, smallTree);

  // Advent wreath on the Tierheim door (12×12).
  make(scene, 'door-wreath', 12, 12, (c) => {
    rect(c, '#1e4a2c', 2, 0, 8, 12);
    rect(c, '#1e4a2c', 0, 2, 12, 8);
    rect(c, '#2e6a3e', 1, 1, 10, 10);
    c.clearRect(4, 4, 4, 4);
    rect(c, '#d83a3a', 5, 9, 2, 3);
    rect(c, '#d83a3a', 4, 10, 4, 2);
    for (const [x, y] of [[2, 3], [8, 2], [9, 7], [2, 8]]) rect(c, '#d83a3a', x, y, 1, 1);
  });

  // A grey toy mouse on a string (8×6).
  make(scene, 'toy-mouse', 8, 6, (c) => {
    rect(c, '#2a2a30', 1, 1, 6, 4);
    rect(c, '#9a96a0', 2, 2, 5, 3);
    rect(c, '#b4b0ba', 2, 2, 4, 1);
    rect(c, '#e8a0b0', 6, 1, 1, 1);
    rect(c, '#e8a0b0', 7, 3, 1, 1);
    rect(c, '#2a2a30', 0, 4, 1, 1);
  });
}
