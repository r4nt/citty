export const RELOAD_GUARD_KEY = 'citty_auto_updated_to';

/**
 * Builds a cache-busted URL with `?v=<version>` while preserving any other query params and hash.
 * Forces mobile Safari/Chrome to fetch fresh `index.html` even if GitHub Pages cached the old one.
 */
export function buildCacheBustedUrl(currentHref: string, nextVersion: string): string {
  const url = new URL(currentHref);
  url.searchParams.set('v', nextVersion);
  return url.toString();
}

/**
 * Pure helper to determine if a fetched remote version should trigger an auto-update reload.
 */
export function shouldTriggerAutoUpdate(
  currentVersion: string,
  remoteVersion: string | null | undefined,
  lastReloadedVersion: string | null | undefined,
): boolean {
  if (!remoteVersion || typeof remoteVersion !== 'string') return false;
  const trimmed = remoteVersion.trim();
  if (!trimmed || trimmed === currentVersion) return false;
  if (lastReloadedVersion === trimmed) return false;
  return true;
}

export interface AutoUpdateOptions {
  currentVersion: string;
  /** Return true when the player is mid-modal/mid-puzzle so we prompt instead of interrupting. */
  isBusy: () => boolean;
  /** Called if an update is found while busy (or to show a brief "Updating..." toast). */
  onUpdateReady: (newVersion: string, applyUpdate: () => void, autoApplying: boolean) => void;
}

/**
 * Periodically & on tab-resume checks `./version.json?t=...` (`cache: 'no-store'`).
 * When a newer build is deployed on GitHub Pages, automatically reloads with `?v=<version>`
 * so mobile browsers never get stuck on a stale 10-minute cached `index.html`.
 */
export function startAutoUpdateChecker(options: AutoUpdateOptions): () => void {
  let checking = false;
  let lastCheckAt = 0;
  let pendingVersion: string | null = null;

  const applyUpdate = (version: string) => {
    try {
      sessionStorage.setItem(RELOAD_GUARD_KEY, version);
    } catch {
      // Ignore storage restrictions
    }
    window.location.replace(buildCacheBustedUrl(window.location.href, version));
  };

  const checkNow = async (force = false) => {
    const now = Date.now();
    if (checking) return;
    if (!force && now - lastCheckAt < 15_000) return;
    checking = true;
    lastCheckAt = now;

    try {
      const resp = await fetch(`./version.json?t=${now}`, { cache: 'no-store' });
      if (!resp.ok) return;
      const data = (await resp.json()) as { version?: string };
      let lastReloaded: string | null = null;
      try {
        lastReloaded = sessionStorage.getItem(RELOAD_GUARD_KEY);
      } catch {
        lastReloaded = null;
      }

      if (!shouldTriggerAutoUpdate(options.currentVersion, data.version, lastReloaded)) {
        return;
      }
      const nextVer = data.version!.trim();
      pendingVersion = nextVer;

      if (!options.isBusy()) {
        options.onUpdateReady(nextVer, () => applyUpdate(nextVer), true);
        window.setTimeout(() => applyUpdate(nextVer), 450);
      } else {
        options.onUpdateReady(nextVer, () => applyUpdate(nextVer), false);
      }
    } catch {
      // Offline or transient network error — silently ignore
    } finally {
      checking = false;
    }
  };

  const onVisibility = () => {
    if (document.visibilityState === 'visible') {
      if (pendingVersion && !options.isBusy()) {
        applyUpdate(pendingVersion);
      } else {
        void checkNow(false);
      }
    }
  };
  const onFocus = () => {
    void checkNow(false);
  };

  // Immediate check on startup so stale cached mobile tabs self-heal in <1s!
  void checkNow(true);
  const timer = window.setInterval(() => void checkNow(false), 30_000);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('focus', onFocus);

  return () => {
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('focus', onFocus);
  };
}

/** Convenience helper returning both a stop callback and a manual check/apply hook when modals close. */
export function createAutoUpdateController(options: AutoUpdateOptions): {
  stop: () => void;
  notifyIdle: () => void;
} {
  let checking = false;
  let lastCheckAt = 0;
  let pendingVersion: string | null = null;

  const applyUpdate = (version: string) => {
    try {
      sessionStorage.setItem(RELOAD_GUARD_KEY, version);
    } catch {
      // Ignore storage restrictions
    }
    window.location.replace(buildCacheBustedUrl(window.location.href, version));
  };

  const checkNow = async (force = false) => {
    const now = Date.now();
    if (checking) return;
    if (!force && now - lastCheckAt < 10_000) return;
    checking = true;
    lastCheckAt = now;

    try {
      const resp = await fetch(`./version.json?t=${now}`, { cache: 'no-store' });
      if (!resp.ok) return;
      const data = (await resp.json()) as { version?: string };
      let lastReloaded: string | null = null;
      try {
        lastReloaded = sessionStorage.getItem(RELOAD_GUARD_KEY);
      } catch {
        lastReloaded = null;
      }

      if (!shouldTriggerAutoUpdate(options.currentVersion, data.version, lastReloaded)) {
        return;
      }
      const nextVer = data.version!.trim();
      pendingVersion = nextVer;

      if (!options.isBusy()) {
        options.onUpdateReady(nextVer, () => applyUpdate(nextVer), true);
        window.setTimeout(() => applyUpdate(nextVer), 450);
      } else {
        options.onUpdateReady(nextVer, () => applyUpdate(nextVer), false);
      }
    } catch {
      // Offline or transient network error
    } finally {
      checking = false;
    }
  };

  const onVisibility = () => {
    if (document.visibilityState === 'visible') {
      if (pendingVersion && !options.isBusy()) applyUpdate(pendingVersion);
      else void checkNow(false);
    }
  };
  const onFocus = () => void checkNow(false);

  void checkNow(true);
  const timer = window.setInterval(() => void checkNow(false), 30_000);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('focus', onFocus);

  return {
    stop: () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onFocus);
    },
    notifyIdle: () => {
      if (pendingVersion && !options.isBusy()) {
        applyUpdate(pendingVersion);
      }
    },
  };
}
