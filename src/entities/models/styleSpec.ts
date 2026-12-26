/**
 * STORES3: the generated people's side of `core/PlayerStyle`: makes the look a `Worn` asks for and returns its variant. The player's
 * own roster look is the base (skin, face, build); bought garments are laid over it. This is the file new people models replace.
 */
import { BARE, type Worn } from '@/core/PlayerStyle';
import { styleItem } from '@/game/style/catalogue';
import { PED_SPECS, pedVariantIndex, registerSpec, type PedSpec, type HairStyle, type HatStyle } from '@/textures/painters/ped';
import { composeSpec, dress } from '@/textures/painters/pedWardrobe';

/** the variant to build, or 'player' when nothing of the shops' is on */
export function styleVariant(worn: Worn): number | 'player' {
  const on = Object.values(worn).map((id) => (id === BARE ? undefined : styleItem(id!))).filter((i) => !!i);
  const bare = worn.hat === BARE;
  if (!on.length && !bare) return 'player';
  const base = PED_SPECS[pedVariantIndex('player')];
  let spec: PedSpec = { ...base, face: { ...base.face } };
  const of = (slot: string): ReturnType<typeof styleItem> => on.find((i) => i!.slot === slot);
  const outfit = of('outfit')?.outfit;
  if (outfit) {
    const o = composeSpec(1, { group: base.group, sex: 'm', age: 'adult' }, { outfit: outfit[0], way: outfit[1], season: 'mild' });
    const top = { ...o.top }, bottom = { ...o.bottom };
    delete top.off; delete bottom.off;
    spec = { ...spec, top, bottom, shoes: o.shoes, hat: o.hat, hatColor: o.hatColor, hatTrim: o.hatTrim, gear: o.gear, gearColor: o.gearColor };
  }
  const t = of('top');
  if (t?.top) spec = { ...spec, ...dress({ top: t.top }) };
  if (t?.layer) spec = { ...spec, ...dress({ layer: [t.layer[0], t.layer[1], t.layer[2] ?? spec.top.under ?? spec.top.color] }) };
  const b = of('bottom')?.bottom, s = of('shoes')?.shoes, h = of('hat');
  if (b) spec = { ...spec, ...dress({ bottom: b }) };
  if (s) spec = { ...spec, ...dress({ shoes: s }) };
  if (h?.hat) spec = { ...spec, ...dress({ hat: h.hat as HatStyle, hatColor: h.tint }) };
  if (bare) spec = { ...spec, hat: 'none' };
  // a hood belongs to its top: another top takes it away
  if (t && !h && !bare && (spec.hat === 'hood' || spec.hat === 'hoodDown')) spec = { ...spec, hat: 'none' };
  const hair = of('hair')?.hair, beard = of('beard')?.beard;
  if (hair) spec = { ...spec, hair: hair as HairStyle };
  if (beard) spec.face = { ...spec.face, stubble: beard === 'stubble', beard: beard === 'beard', mustache: beard === 'mustache' };
  const seen = JSON.stringify([base.id, spec.top, spec.bottom, spec.shoes, spec.hat, spec.hatColor, spec.hair, spec.face, spec.gear]);
  let n = 2166136261;
  for (let i = 0; i < seen.length; i++) n = Math.imul(n ^ seen.charCodeAt(i), 16777619);
  return registerSpec({ ...spec, id: `worn-${(n >>> 0).toString(36)}`, seed: base.seed ?? base.id, role: 'player', weight: 0 });
}
