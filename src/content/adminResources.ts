import { socialNetworks } from './contact';
import type { RichBody } from './richBody';
import type { ProjectImage } from './projectGallery';

/** Shared form metadata. Client validation is feedback; the server enforces validation and persistence. */
export type ResourceName = 'services' | 'categories' | 'projects' | 'blog' | 'company' | 'contact';
export type ContentField = { key: string; label: string; kind: 'text' | 'textarea' | 'image' | 'url' | 'email' | 'category' | 'phone' | 'checkbox'; max: number; required?: boolean };
type ResourceDefinition = { label: string; singular: string; publicPath: string; fields: ContentField[]; singleton?: boolean };

const title: ContentField = { key: 'title', label: 'Título', kind: 'text', max: 160, required: true };
const description: ContentField = { key: 'description', label: 'Descripción breve / SEO', kind: 'textarea', max: 320, required: true };
const body: ContentField = { key: 'body', label: 'Contenido (texto plano)', kind: 'textarea', max: 40000 };
const image: ContentField = { key: 'image', label: 'Imagen', kind: 'image', max: 2048 };
const imageAlt: ContentField = { key: 'imageAlt', label: 'Descripción de la imagen', kind: 'text', max: 240 };
const category: ContentField = { key: 'categoryId', label: 'Categoría', kind: 'category', max: 100 };
const url: ContentField = { key: 'url', label: 'Enlace externo (https)', kind: 'url', max: 2048 };
const projectFields: ContentField[] = [
  { key: 'company', label: 'Empresa', kind: 'text', max: 160 },
  { key: 'categoryLabel', label: 'Etiqueta del proyecto', kind: 'text', max: 160 },
  { key: 'logo', label: 'Logo de la empresa', kind: 'image', max: 2048 },
  { key: 'logoAlt', label: 'Descripción del logo', kind: 'text', max: 240 },
];

export const resourceDefinitions: Record<ResourceName, ResourceDefinition> = {
  services: { label: 'Servicios', singular: 'Servicio', publicPath: '/servicios', fields: [title, description, body, image, imageAlt, category, url] },
  categories: { label: 'Categorías', singular: 'Categoría', publicPath: '', fields: [title, { ...description, required: false }] },
  projects: { label: 'Proyectos', singular: 'Proyecto', publicPath: '/proyectos', fields: [title, description, body, image, imageAlt, category, url, ...projectFields] },
  blog: {
    label: 'Blog',
    singular: 'Artículo',
    publicPath: '/blog',
    fields: [
      title,
      { ...description, label: 'Resumen del artículo' },
      { ...body, required: true },
      image,
      imageAlt,
      category,
      { key: 'seoTitle', label: 'Título SEO (opcional)', kind: 'text', max: 70 },
      { key: 'seoDescription', label: 'Metadescripción (opcional)', kind: 'textarea', max: 160 },
      { ...image, key: 'seoImage', label: 'Imagen para compartir (opcional)' },
      { ...imageAlt, key: 'seoImageAlt', label: 'Descripción de la imagen para compartir' },
    ],
  },
  company: { label: 'Empresa', singular: 'Perfil de empresa', publicPath: '/empresa', singleton: true, fields: [title, description, body, image, imageAlt, { key: 'email', label: 'Correo público', kind: 'email', max: 254 }, url] },
  contact: {
    label: 'Contacto y redes', singular: 'Configuración de contacto', publicPath: '', singleton: true,
    fields: [
      { key: 'email', label: 'Correo público', kind: 'email', max: 254 },
      { key: 'phone', label: 'Teléfono con código de país (ej. +52)', kind: 'phone', max: 40 },
      { key: 'whatsapp', label: 'WhatsApp con código de país, sin + ni espacios', kind: 'phone', max: 15 },
      { key: 'whatsappMessage', label: 'Mensaje inicial de WhatsApp', kind: 'textarea', max: 500 },
      { key: 'whatsappVisible', label: 'Mostrar WhatsApp', kind: 'checkbox', max: 0 },
      { key: 'address', label: 'Dirección pública', kind: 'textarea', max: 500 },
      { key: 'mapsUrl', label: 'Enlace a Google Maps (https)', kind: 'url', max: 2048 },
      ...socialNetworks.flatMap((network): ContentField[] => [
        { key: `${network.key}Url`, label: `URL de ${network.label}`, kind: 'url', max: 2048 },
        { key: `${network.key}Visible`, label: `Mostrar ${network.label}`, kind: 'checkbox', max: 0 },
      ]),
    ],
  },
};

export function isResource(value: string): value is ResourceName {
  return Object.hasOwn(resourceDefinitions, value);
}

export type ResourceDocument = {
  published: boolean;
  richBody?: RichBody;
  gallery?: ProjectImage[];
} & Record<string, string | boolean | RichBody | ProjectImage[] | undefined>;
export type ResourceRecord = { id: string; revision: number; document: ResourceDocument };

export function emptyResource(resource: ResourceName): ResourceDocument {
  return { ...Object.fromEntries(resourceDefinitions[resource].fields.map(field => [field.key, field.kind === 'checkbox' ? false : ''])), published: false };
}
