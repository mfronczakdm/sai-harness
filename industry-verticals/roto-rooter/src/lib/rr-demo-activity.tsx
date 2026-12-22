'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Demo activity capture for the Roto-Rooter Field service app (industry-verticals/roto-rooter/service-app).
 *
 * Off unless BOTH are true:
 *  - NEXT_PUBLIC_SERVICE_APP_URL is set (the service app's base URL), and
 *  - the visitor opened the site once with ?demoAs=<customer> (e.g. ?demoAs=frank-thomas); ?demoAs=off stops it.
 * Then page views, FLO questions, offer clicks and outbound links are posted to <service app>/api/events, and the
 * technician's job brief shows them within seconds.
 *
 * This stands in for a CDP / Personalize event stream, which this environment cannot use (no analytics identifier).
 * It is a disclosed demo workaround (harness rule R24): in a production build the same events would come from
 * Sitecore's own tracking, keyed to the signed-in customer.
 */

const KEY = 'rr-demo-as';
const endpoint = () => (process.env.NEXT_PUBLIC_SERVICE_APP_URL || '').replace(/\/+$/, '');

function customer(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function rrTrack(type: 'page_view' | 'flo_question' | 'offer_click' | 'link_click' | 'search', data: { path?: string; title?: string; text?: string } = {}) {
  const base = endpoint(), who = customer();
  if (!base || !who || typeof window === 'undefined') return;
  const body = JSON.stringify({ customer: who, type, path: data.path ?? window.location.pathname, title: data.title, text: data.text });
  // text/plain keeps it a simple CORS request (no preflight); the service app parses the JSON body.
  const blob = new Blob([body], { type: 'text/plain' });
  if (!navigator.sendBeacon?.(`${base}/api/events`, blob)) {
    fetch(`${base}/api/events`, { method: 'POST', body, headers: { 'Content-Type': 'text/plain' }, keepalive: true }).catch(() => {});
  }
}

export default function DemoActivityTracker() {
  const pathname = usePathname();

  // ?demoAs=<customer> starts the demo identity; ?demoAs=off clears it.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get('demoAs');
    if (p === null) return;
    try {
      if (p === '' || p === 'off') localStorage.removeItem(KEY);
      else if (/^[a-z0-9-]{2,40}$/.test(p)) localStorage.setItem(KEY, p);
    } catch { /* storage blocked */ }
  }, []);

  // A page view per route change (after the page has its title).
  useEffect(() => {
    if (!pathname) return;
    const t = setTimeout(() => rrTrack('page_view', { path: pathname, title: document.title.replace(/\s*[|·-]\s*Roto-Rooter.*$/i, '') }), 600);
    return () => clearTimeout(t);
  }, [pathname]);

  // Offer clicks (promo components, coupon links) and outbound links.
  useEffect(() => {
    const onClick = (ev: MouseEvent) => {
      const a = (ev.target as HTMLElement | null)?.closest?.('a');
      if (!a) return;
      const href = a.getAttribute('href') || '';
      const text = (a.textContent || '').trim().slice(0, 120);
      const promo = a.closest('[class*="promo"], [class*="Promo"]');
      if (promo || /coupon/i.test(href)) {
        const heading = promo?.querySelector('h1, h2, h3')?.textContent?.trim();
        rrTrack('offer_click', { title: heading || text, text });
      } else if (/^https?:\/\//i.test(href) && !href.includes(window.location.host)) {
        rrTrack('link_click', { path: href, title: text });
      }
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  return null;
}
