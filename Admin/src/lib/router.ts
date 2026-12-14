/**
 * URL routing for the admin console — deep links, refresh-safety, browser Back.
 *
 * Before this, the selected page lived only in React state: F5 dropped the
 * operator back to Dashboard, the Back button left the console, and a link to
 * one specific user / job / complaint could not be shared with a colleague.
 *
 * Route shape: /admin/<page>?open=<publicId>&status=<filter>&query=<search>
 *   open  — the record whose detail drawer should be open on arrival
 *   query — the search text the page should start with
 */

export type AdminPageId =
  | 'dashboard'
  | 'growth'
  | 'trust'
  | 'announce'
  | 'kyc'
  | 'hirers'
  | 'users'
  | 'roles'
  | 'jobs'
  | 'complaints'
  | 'payments'
  | 'finance'
  | 'config'
  | 'audit';

export type AppRoute = {
  page: AdminPageId;
  openId: string | null;
  status: string | null;
  query: string | null;
};

const ADMIN_PAGES: ReadonlySet<string> = new Set<string>([
  'dashboard',
  'growth',
  'trust',
  'announce',
  'kyc',
  'hirers',
  'users',
  'roles',
  'jobs',
  'complaints',
  'payments',
  'finance',
  'config',
  'audit',
]);

/** Same-tab navigation signal (pushState never fires popstate on its own). */
export const NAV_EVENT = 'swon-navigate';

export function parseLocation(pathname: string, search: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '');
  const parts = clean.split('/').filter(Boolean);
  const params = new URLSearchParams(search);

  // Anything that is not /admin/<page> opens the dashboard; an unknown page id
  // must never render a blank body.
  const rawPage = parts[0] === 'admin' ? (parts[1] ?? 'dashboard') : 'dashboard';
  const page: AdminPageId = ADMIN_PAGES.has(rawPage) ? (rawPage as AdminPageId) : 'dashboard';

  const open = params.get('open');
  const status = params.get('status');
  const query = params.get('query');

  return {
    page,
    openId: open ? decodeURIComponent(open) : null,
    status: status || null,
    query: query || null,
  };
}

export function buildPath(route: AppRoute): string {
  const params = new URLSearchParams();
  if (route.openId) params.set('open', route.openId);
  if (route.status) params.set('status', route.status);
  if (route.query) params.set('query', route.query);
  const q = params.toString();
  return `/admin/${route.page}${q ? `?${q}` : ''}`;
}

/** Read the current URL as a route (used for the first render). */
export function currentRoute(): AppRoute {
  return parseLocation(window.location.pathname, window.location.search);
}

/**
 * Push (or replace) the URL, then let the app re-read it. Listeners subscribe
 * to both `popstate` (Back/Forward) and NAV_EVENT (our own navigation) so the
 * URL stays the single source of truth for which page is showing.
 */
export function navigateTo(route: Partial<AppRoute> & { page: Required<AppRoute>['page'] }, replace = false): void {
  const next: AppRoute = {
    page: route.page,
    openId: route.openId ?? null,
    status: route.status ?? null,
    query: route.query ?? null,
  };
  const target = buildPath(next);
  const here = `${window.location.pathname}${window.location.search}`;
  if (here !== target) {
    if (replace) window.history.replaceState(null, '', target);
    else window.history.pushState(null, '', target);
  }
  window.dispatchEvent(new CustomEvent(NAV_EVENT));
}

/** Make sure a reload of the shell keeps the page it is showing. */
export function ensureUrl(route: AppRoute): void {
  const here = window.location.pathname.replace(/\/+$/, '');
  if (here === buildPath(route).split('?')[0]) return;
  if (!here.startsWith('/admin')) window.history.replaceState(null, '', buildPath(route));
}
