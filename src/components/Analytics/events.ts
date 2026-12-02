const contentTypes = {
  servicios: 'service',
  proyectos: 'project',
  blog: 'blog_article',
} as const;

type Section = keyof typeof contentTypes;
type Content = { content_type: (typeof contentTypes)[Section]; content_id: string };
type ContactChannel = 'whatsapp' | 'email' | 'phone';
type Placement = 'home_contact' | 'footer' | 'detail';
type PageType =
  | 'home' | 'company' | 'service_listing' | 'project_listing' | 'blog_listing'
  | 'service_detail' | 'project_detail' | 'blog_article';

export type AnalyticsEvent =
  | ({ event: 'page_view'; page_path: string; page_location: string; page_type: PageType } & NullableContent)
  | ({ event: 'content_view'; category_id: string | null } & Content)
  | ({ event: 'content_select'; source: 'home' | 'listing' } & Content)
  | { event: 'project_site_click'; content_type: 'project'; content_id: string }
  | ({ event: 'contact_click'; channel: ContactChannel; placement: Placement } & NullableContent);

type NullableContent = { [Key in keyof Content]: Content[Key] | null };
const noContent = { content_type: null, content_id: null };

const listingTypes = {
  servicios: 'service_listing',
  proyectos: 'project_listing',
  blog: 'blog_listing',
} as const;

const detailTypes = {
  service: 'service_detail',
  project: 'project_detail',
  blog_article: 'blog_article',
} as const;

export function getGtmId(value: string | undefined) {
  return value && /^GTM-[A-Z0-9]+$/.test(value) ? value : undefined;
}

function isContentId(id: string) {
  return id !== 'new' && id.length <= 100 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id);
}

function detailContent(path: string): Content | undefined {
  const match = /^\/(servicios|proyectos|blog)\/([^/]+)$/.exec(path);
  if (!match || !isContentId(match[2])) return;
  return { content_type: contentTypes[match[1] as Section], content_id: match[2] };
}

function pageType(path: string, content?: Content): PageType | undefined {
  if (content) return detailTypes[content.content_type];
  if (path === '/') return 'home';
  if (path === '/empresa') return 'company';
  const section = path.slice(1);
  if (path.startsWith('/') && Object.hasOwn(listingTypes, section)) return listingTypes[section as Section];
}

export function pageEvents(path: string, origin: string, categoryId?: string): AnalyticsEvent[] {
  const content = detailContent(path);
  const type = pageType(path, content);
  if (!type) return [];

  const events: AnalyticsEvent[] = [{
    event: 'page_view',
    page_path: path,
    page_location: `${origin}${path}`,
    page_type: type,
    ...(content ?? noContent),
  }];

  if (content) {
    events.push({
      event: 'content_view',
      ...content,
      category_id: categoryId && isContentId(categoryId) ? categoryId : null,
    });
  }

  return events;
}

export function clickEvent({
  path, selectionHref, projectSite, channel, placement,
}: {
  path: string;
  selectionHref?: string;
  projectSite?: boolean;
  channel?: string;
  placement?: string;
}): AnalyticsEvent | undefined {
  const content = detailContent(path);
  if (
    (channel === 'whatsapp' || channel === 'email' || channel === 'phone') &&
    (placement === 'home_contact' || placement === 'footer' || placement === 'detail')
  ) {
    return { event: 'contact_click', channel, placement, ...(content ?? noContent) };
  }

  if (projectSite && content?.content_type === 'project') {
    return { event: 'project_site_click', content_type: 'project', content_id: content.content_id };
  }

  const type = pageType(path, content);
  const selected = selectionHref && detailContent(selectionHref);
  if (selected && (type === 'home' || type?.endsWith('_listing'))) {
    return { event: 'content_select', source: type === 'home' ? 'home' : 'listing', ...selected };
  }
}
