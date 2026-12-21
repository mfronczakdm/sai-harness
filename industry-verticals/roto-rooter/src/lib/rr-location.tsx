'use client';

/**
 * The visitor's chosen Roto-Rooter location (app logic, disclosed in the demo script: Sitecore Personalize has no
 * "chosen location" rule). A location is chosen by the ZIP / city search (LocationFinder, Home hero) or by visiting a
 * city page (LocationDetails). It is remembered in a cookie; the header location bar, the Home hero and the Home red bar
 * read it. Every value comes from the location's LocationDetails record in Sitecore; labels come from the site Dictionary.
 */

import { JSX, useCallback, useEffect, useState } from 'react';
import { useMessages } from 'next-intl';
import { useSitecore } from '@sitecore-content-sdk/nextjs';

export type RRLink = { href: string; text?: string };

export type RRLocation = {
  city: string;
  state: string;
  phone: string;
  /** the location page */
  page: string;
  booking?: RRLink;
  heroTitle?: string;
  promo?: RRLink;
};

const COOKIE = 'rr_location';
const EVENT = 'rr-location-change';
const MAX_AGE = 60 * 60 * 24 * 30;

export function readLocation(): RRLocation | null {
  if (typeof document === 'undefined') return null;
  const raw = document.cookie
    .split('; ')
    .find((c) => c.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  if (!raw) return null;
  try {
    const loc = JSON.parse(decodeURIComponent(raw)) as RRLocation;
    return loc?.city && loc?.page ? loc : null;
  } catch {
    return null;
  }
}

export function saveLocation(loc: RRLocation): void {
  if (typeof document === 'undefined') return;
  const current = readLocation();
  const value = encodeURIComponent(JSON.stringify(loc));
  document.cookie = `${COOKIE}=${value}; path=/; max-age=${MAX_AGE}; SameSite=Lax`;
  if (JSON.stringify(current) !== JSON.stringify(loc)) window.dispatchEvent(new Event(EVENT));
}

export function clearLocation(): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${COOKIE}=; path=/; max-age=0; SameSite=Lax`;
  window.dispatchEvent(new Event(EVENT));
}

/** The chosen location, read after mount (so server and first client render match) and kept current. */
export function useChosenLocation(): RRLocation | null {
  const [loc, setLoc] = useState<RRLocation | null>(null);
  useEffect(() => {
    const update = () => setLoc(readLocation());
    update();
    window.addEventListener(EVENT, update);
    return () => window.removeEventListener(EVENT, update);
  }, []);
  return loc;
}

/** A phrase from the site Dictionary (Sitecore), or the fallback when the entry is missing. */
export function useDictionary(): (key: string, fallback?: string) => string {
  const { page } = useSitecore();
  const messages = useMessages() as Record<string, Record<string, unknown>> | undefined;
  const site = page?.siteName || '';
  const dict = (messages?.[site] ?? {}) as Record<string, unknown>;
  return useCallback(
    (key: string, fallback = '') => {
      const v = dict[key];
      return typeof v === 'string' && v ? v : fallback;
    },
    [dict]
  );
}

export type SearchState = { status: 'idle' | 'searching' | 'notfound' | 'error'; query: string };

/** ZIP / city search against /api/locations; on a match the location is remembered and its page opened. */
export function useLocationSearch(): { state: SearchState; search: (query: string) => Promise<void> } {
  const { page } = useSitecore();
  const [state, setState] = useState<SearchState>({ status: 'idle', query: '' });
  const search = useCallback(
    async (query: string) => {
      const q = query.trim();
      if (!q) return;
      setState({ status: 'searching', query: q });
      try {
        const params = new URLSearchParams({ q, site: page?.siteName || '', locale: page?.locale || 'en' });
        const res = await fetch(`/api/locations?${params.toString()}`, { cache: 'no-store' });
        if (res.status === 404) {
          setState({ status: 'notfound', query: q });
          return;
        }
        if (!res.ok) throw new Error(String(res.status));
        const loc = (await res.json()) as RRLocation;
        saveLocation(loc);
        window.location.assign(loc.page);
      } catch {
        setState({ status: 'error', query: q });
      }
    },
    [page?.siteName, page?.locale]
  );
  return { state, search };
}

/** Status line under a ZIP search box (Dictionary: LocationFinderSearching, LocationFinderNotFound). */
export const SearchMessage = ({ state }: { state: SearchState }): JSX.Element | null => {
  const t = useDictionary();
  if (state.status === 'idle') return null;
  const text =
    state.status === 'searching'
      ? t('LocationFinderSearching', 'Searching…')
      : t('LocationFinderNotFound', 'No location found.');
  return (
    <p className={`rr-finder-msg rr-finder-msg--${state.status}`} role="status" aria-live="polite">
      {text}
    </p>
  );
};

/** Rendered by a location page: visiting it chooses that location (as on the live site). */
export const RememberLocation = ({ location }: { location: RRLocation | null }): JSX.Element | null => {
  const key = location ? JSON.stringify(location) : '';
  useEffect(() => {
    if (key) saveLocation(JSON.parse(key) as RRLocation);
  }, [key]);
  return null;
};

/** "tel:" href for a phone number as written in the record. */
export const telHref = (phone: string): string => `tel:${phone.replace(/[^0-9+]/g, '')}`;
