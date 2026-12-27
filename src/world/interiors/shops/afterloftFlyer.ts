/**
 * The Afterloft flyer on the record shop's door and wall. It belongs to the cameo, so it goes with him: with `VITE_MCBIBBIMS=0` and in the single file
 * this is null, the bundler drops the painting, and the shops hang a flyer of their own instead (scripts/dev/cameo-check.mjs proves it on real builds).
 */
import { paintFlyer } from '@/game/npc/mcbibbimsFlyer';

// spelled out here, not imported: the bundler only drops the painting when the test is in this file
export const cameoFlyer: typeof paintFlyer | null = import.meta.env.VITE_HOSTED === '1' && import.meta.env.VITE_MCBIBBIMS !== '0' ? paintFlyer : null;
