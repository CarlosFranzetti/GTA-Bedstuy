/**
 * The cameos' own loading pictures, each only with its person's switch on (src/entities/models/cameoOn.ts). Their files are in
 * cameo/<folder>/painted/, not in public/: vite.config.ts (`cameoPeople`) ships them under the same rule, so a build without
 * somebody holds neither the picture nor the name.
 */
import { CAMEO_ON, FRIENDS_ON } from '@/entities/models/cameoOn';
import type { PaintedPicture } from './paintedList';

export const PAINTED_FRIENDS: readonly PaintedPicture[] = FRIENDS_ON ? [
  { id: 'los', lead: 'Los Fiesta is at every door with two records and an opinion.', line: 'He plays at two. He arrived at nine.', caption: 'Los Fiesta outside Coyotto at night with records in his hand', pos: '54% 20%', posUp: '48% 35%' },
  { id: 'berserker', lead: 'Berserker Berkshire brings the screens. The shoot starts when he arrives.', line: 'The light is good for nine more minutes.', caption: 'Berserker Berkshire with his cart of screens at golden hour', pos: '54% 20%', posUp: '56% 30%' },
] : [];
export const PAINTED_CAMEO: readonly PaintedPicture[] = CAMEO_ON ? [
  { id: 'mcbibbims', lead: 'McBibbims promotes the Afterloft. It opens when you should be home.', line: 'Doors at four. Not four-ish. Four.', caption: 'McBibbims at the Afterloft door at sunrise with a flyer', pos: '50% 20%', posUp: '48% 30%' },
] : [];
