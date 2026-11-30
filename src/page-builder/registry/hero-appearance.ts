export const heroAppearances = ['contained', 'full-width', 'full-bleed'] as const;
export type HeroAppearance = typeof heroAppearances[number];
