/**
 * The cameo's switch (docs/swarm/tasks/MCBIBBIMS4.md): on in hosted and native builds, off with `VITE_MCBIBBIMS=0`, and never in the single file
 * (which has no real map for him to stand on). Variables are read by name so the build can fold this away and drop his names with it.
 * `vite.config.ts` (`cameoPeople`) applies the same rule to his files.
 */
export const CAMEO_ON: boolean = import.meta.env.VITE_HOSTED === '1' && import.meta.env.VITE_MCBIBBIMS !== '0';

/** FRIENDS1: Los Fiesta and Berserker Berkshire, the same rule under their own switch `VITE_FRIENDS=0` (docs/swarm/tasks/FRIENDS1.md) */
export const FRIENDS_ON: boolean = import.meta.env.VITE_HOSTED === '1' && import.meta.env.VITE_FRIENDS !== '0';
