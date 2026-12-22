import type { ResourceDocument } from './adminResources';

export const MAX_PROJECT_IMAGES = 10;
export const PROJECT_IMAGE_ALT_MAX = 240;
export type ProjectImage = { src: string; alt: string };

export function getProjectGallery(document: ResourceDocument): ProjectImage[] {
  if (document.gallery !== undefined) return document.gallery;
  if (typeof document.image !== 'string' || !document.image) return [];
  return [{ src: document.image, alt: String(document.imageAlt || '') }];
}
