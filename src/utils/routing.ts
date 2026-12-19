export interface RouteLocationLike {
  pathname: string;
  hash: string;
  search: string;
}

/**
 * Returns true when the URL targets the dedicated Admin Panel link:
 *   /admin  |  /admin/  |  #/admin  |  #admin  |  ?admin=1  |  ?view=admin
 */
export function isAdminRoute(loc: RouteLocationLike): boolean {
  const path = loc.pathname.toLowerCase().replace(/\/+$/, '');
  if (path === '/admin' || path.endsWith('/admin')) {
    return true;
  }
  const hash = loc.hash.toLowerCase().replace(/\/+$/, '');
  if (hash === '#/admin' || hash === '#admin') {
    return true;
  }
  const params = new URLSearchParams(loc.search);
  return params.get('admin') === '1' || params.get('view')?.toLowerCase() === 'admin';
}

export function normalizeAdminEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidAdminEmail(raw: string): boolean {
  const email = normalizeAdminEmail(raw);
  if (email.length < 5 || email.length > 128) return false;
  return /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email);
}

export function pushRoute(path: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (window.location.pathname + window.location.search + window.location.hash !== path) {
      window.history.pushState({}, '', path);
    }
  } catch {
    // Ignore history API restrictions inside sandboxed iframes
  }
}

export function isPreviewEnvironment(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return h === 'localhost' || h === '127.0.0.1' || h.endsWith('.run.app');
}
