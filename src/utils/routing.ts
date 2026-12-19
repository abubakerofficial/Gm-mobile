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

export interface AuthProviderInfoLike {
  providerId?: string | null;
  email?: string | null;
}

export interface AuthUserLike {
  email?: string | null;
  emailVerified?: boolean;
  providerData?: Array<AuthProviderInfoLike | null | undefined>;
}

export interface ResolvedUserEmail {
  email: string;
  isVerified: boolean;
  fromGoogleProvider: boolean;
}

/**
 * Resolves the signed-in user's email safely even when Firebase leaves
 * top-level `user.email` as `null` (for example, when "Multiple accounts per
 * email" is enabled alongside Google Sign-In).
 */
export function getUserEmailInfo(user: AuthUserLike | null | undefined): ResolvedUserEmail {
  if (!user) {
    return { email: '', isVerified: false, fromGoogleProvider: false };
  }
  const topLevel = typeof user.email === 'string' ? normalizeAdminEmail(user.email) : '';
  if (topLevel) {
    const hasGoogle = Boolean(
      user.providerData?.some((p) => p?.providerId === 'google.com' && typeof p.email === 'string' && normalizeAdminEmail(p.email) === topLevel)
    );
    return {
      email: topLevel,
      isVerified: Boolean(user.emailVerified || hasGoogle),
      fromGoogleProvider: hasGoogle && !user.emailVerified,
    };
  }
  const googleProvider = user.providerData?.find(
    (p) => p?.providerId === 'google.com' && typeof p.email === 'string' && p.email.trim().length > 0
  );
  if (googleProvider?.email) {
    return {
      email: normalizeAdminEmail(googleProvider.email),
      isVerified: true,
      fromGoogleProvider: true,
    };
  }
  const anyProvider = user.providerData?.find(
    (p) => typeof p?.email === 'string' && p.email.trim().length > 0
  );
  if (anyProvider?.email) {
    return {
      email: normalizeAdminEmail(anyProvider.email),
      isVerified: Boolean(user.emailVerified),
      fromGoogleProvider: false,
    };
  }
  return { email: '', isVerified: false, fromGoogleProvider: false };
}
