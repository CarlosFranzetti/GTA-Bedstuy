/**
 * STORES3: everything the new shops sell that can be worn. Plain data: the garment fields name pieces of the existing wardrobe
 * (`textures/painters/pedWardrobe.ts`, `pedOutfits.ts`); only `entities/models/styleSpec.ts` reads them. Names are invented.
 */
import type { StyleSlot } from '@/core/PlayerStyle';

export interface StyleItem {
  id: string;
  slot: StyleSlot;
  name: string;
  price: number;
  /** the colour it shows on the rack */
  tint: string;
  /** top: a base top, or a layer (jacket) with the shirt under it */
  top?: [id: string, color: string, trim?: string];
  layer?: [id: string, color: string, under?: string, trim?: string];
  bottom?: [id: string, color: string];
  shoes?: [id: string, color: string];
  hat?: string;
  outfit?: [id: string, way: number];
  hair?: string;
  beard?: 'clean' | 'stubble' | 'beard' | 'mustache';
}

type Rest = Omit<StyleItem, 'id' | 'slot' | 'name' | 'price' | 'tint'>;
const items: StyleItem[] = [];
function add(id: string, slot: StyleSlot, name: string, price: number, tint: string, o: Rest): void { items.push({ id, slot, name, price, tint, ...o }); }

const top = (id: string, name: string, price: number, g: string, c: string, trim?: string): void => add(id, 'top', name, price, c, { top: [g, c, trim] });
const coat = (id: string, name: string, price: number, g: string, c: string, under: string): void => add(id, 'top', name, price, c, { layer: [g, c, under] });
const pants = (id: string, name: string, price: number, g: string, c: string): void => add(id, 'bottom', name, price, c, { bottom: [g, c] });
const feet = (id: string, name: string, price: number, g: string, c: string): void => add(id, 'shoes', name, price, c, { shoes: [g, c] });
const lid = (id: string, name: string, price: number, style: string, c: string): void => add(id, 'hat', name, price, c, { hat: style });
const fit = (id: string, name: string, price: number, c: string, outfit: string, way: number): void => add(id, 'outfit', name, price, c, { outfit: [outfit, way] });

// Hype Tax: new streetwear
fit('st-fit-ice', 'the Bodega Run set', 140, '#3a5078', 'oldTimerTallTee', 1);
fit('st-fit-track', 'the Court Date set', 120, '#243a52', 'oldTimerTallTee', 2);
top('st-tee', 'an oversized white tee', 25, 'tallTee', '#c4c4bc');
top('st-hood', 'a heavyweight moss hoodie', 55, 'hoodieDown', '#4a5a48');
coat('st-puffer', 'a black short puffer', 110, 'pufferShort', '#1c1c20', '#b8b8b0');
coat('st-bomber', 'a rust nylon bomber', 85, 'bomberNylon', '#8a4a32', '#1c1c20');
pants('st-baggy', 'baggy dark denim', 60, 'jeansBaggy', '#232b3b');
pants('st-cargo', 'olive cargo trousers', 55, 'cargo', '#4a4a40');
feet('st-highs', 'white high-tops', 75, 'sneakerHigh', '#c8c8c2');
lid('st-cap', 'a navy fitted cap', 28, 'cap', '#243a52');
lid('st-beanie', 'a burnt-orange beanie', 18, 'beanie', '#a8582a');
// Dead Man's Cardigan: thrift
fit('th-fit-deacon', "somebody's Sunday suit", 45, '#2f3442', 'churchDeacon', 0);
fit('th-fit-errand', 'the Retired Accountant', 30, '#8a8478', 'elderErrand', 0);
top('th-flannel', 'a red flannel, one button original', 9, 'flannel', '#7a3028');
top('th-sweater', 'a heather sweater that smells of attic', 11, 'sweater', '#8a7048');
coat('th-denim', 'a broken-in denim jacket', 18, 'denimJacket', '#5a7494', '#b0a894');
coat('th-trench', "a detective's trench, no detective", 35, 'trench', '#a89e88', '#3a3f48');
pants('th-chinos', 'tan chinos, previous owner taller', 8, 'chinos', '#a89a78');
pants('th-jeans', 'faded straight jeans', 10, 'jeansStraight', '#667f9a');
feet('th-loafers', 'brown loafers, broken in by a stranger', 14, 'loafer', '#5b3a24');
lid('th-fedora', 'a grey fedora with opinions', 12, 'fedora', '#5a5348');
lid('th-flat', 'a tweed flat cap', 8, 'flat', '#6a5c4c');
// Crease Anxiety: sneakers
feet('sn-white', 'all-white lows', 70, 'sneakerLow', '#cacac4');
feet('sn-black', 'blackout lows', 70, 'sneakerDark', '#1c1c20');
feet('sn-red', 'red high-tops', 95, 'sneakerHigh', '#8a3228');
feet('sn-blue', 'royal-blue high-tops', 95, 'sneakerHigh', '#2a4a7a');
feet('sn-runner', 'green running shoes', 80, 'runner', '#2d5a3a');
feet('sn-chunky', 'chunky grey dad shoes', 90, 'chunkySneaker', '#9a9a94');
feet('sn-canvas', 'mustard canvas lows', 40, 'canvasLow', '#9a8040');
feet('sn-slide', 'slides, for the confident', 20, 'slide', '#14161a');
// Wrong Size Screws: work gear
lid('hw-hard', 'a yellow hard hat', 22, 'hardhat', '#c8a21e');
coat('hw-vest', 'a hi-vis work vest', 16, 'workVest', '#b8a020', '#6c7078');
pants('hw-cargo', 'brown work trousers', 34, 'cargo', '#5b4a30');
feet('hw-boots', 'steel-toe boots', 65, 'workBoot', '#7a4a2a');
// Fade to Broke: hair and beard, paid each time
const cut = (id: string, name: string, price: number, hair: string): void => add(id, 'hair', name, price, '#1b1612', { hair });
cut('cut-fade', 'a fade', 25, 'fade'); cut('cut-crop', 'a crop', 22, 'crop'); cut('cut-short', 'short back and sides', 18, 'short'); cut('cut-afro', 'an afro shape-up', 30, 'afro');
cut('cut-waves', 'waves', 28, 'waves'); cut('cut-curly', 'a curl trim', 24, 'curly'); cut('cut-twists', 'twists', 45, 'twists'); cut('cut-locs', 'locs', 60, 'locs');
cut('cut-braids', 'braids', 55, 'braids'); cut('cut-bald', 'all of it, off', 12, 'bald');
const chin = (id: string, name: string, price: number, beard: StyleItem['beard']): void => add(id, 'beard', name, price, '#1b1612', { beard });
chin('beard-clean', 'a clean shave', 10, 'clean'); chin('beard-stubble', 'designer stubble', 8, 'stubble'); chin('beard-full', 'a lined-up full beard', 15, 'beard'); chin('beard-mo', 'a moustache, alone', 12, 'mustache');

export const STYLE_ITEMS: readonly StyleItem[] = items;
const byId = new Map(items.map((i) => [i.id, i]));
export const styleItem = (id: string): StyleItem | undefined => byId.get(id);
/** the items of a shop (the id's prefix), one slot */
export const stock = (prefix: string, slot: StyleSlot): StyleItem[] => items.filter((i) => i.slot === slot && i.id.startsWith(prefix));
