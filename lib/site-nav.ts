/**
 * The header's navigation, in one place.
 *
 * The desktop bar and the mobile sheet render this same list, so a destination
 * cannot exist on one and be missing from the other — which is how the phone
 * ended up with a hundred rows the desktop never had.
 */
export interface SiteNavLink {
  label: string;
  href: string;
  /** `prefix` lights the link on every page beneath it, not just its index. */
  match?: 'exact' | 'prefix';
  /** When set, `prefix` active state uses this path instead of `href`. */
  activePrefix?: string;
}

export const SITE_NAV: readonly SiteNavLink[] = [
  { label: 'Components', href: '/docs', match: 'prefix' },
  { label: 'Blogs', href: '/blog', match: 'prefix' },
  { label: 'Colors', href: '/colors' },
  {
    label: 'Blocks',
    href: '/blocks/ai-assistants',
    match: 'prefix',
    activePrefix: '/blocks',
  },
];

export function isNavLinkActive(link: SiteNavLink, pathname: string | null) {
  if (!pathname) return false;
  const activePath = link.activePrefix ?? link.href;
  if (link.match === 'prefix')
    return pathname === activePath || pathname.startsWith(`${activePath}/`);
  return pathname === link.href;
}
