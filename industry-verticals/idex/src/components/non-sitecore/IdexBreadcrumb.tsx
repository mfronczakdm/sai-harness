'use client';

import { JSX } from 'react';
import { Field, Link, LinkField, useSitecore } from '@sitecore-content-sdk/nextjs';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';

/* A URL segment as a crumb label: "company-news" -> "Company News" (IDEX and division acronyms upper-case). */
export const idexCrumbLabel = (segment: string): string =>
  decodeURIComponent(segment)
    .split('-')
    .map((w) =>
      /^(idex|hst|fmt|fsdp)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)
    )
    .join(' ');

/* The page path without a leading locale segment. */
export const useIdexPathSegments = (): string[] => {
  const pathname = usePathname() || '/';
  return pathname
    .split('/')
    .filter(Boolean)
    .filter((s, i) => !(i === 0 && /^[a-z]{2}(-[a-z]{2})?$/i.test(s)));
};

/* Breadcrumb drawn from the page path (Home > ancestors > [optional crumb] > this page); the last crumb is the page's own Title.
   The optional crumb is a Link field (an editor-set section landing page, e.g. a section whose title differs from its menu label). */
export const IdexBreadcrumb = ({
  extra,
  isEditing,
}: {
  extra?: LinkField;
  isEditing?: boolean;
}): JSX.Element | null => {
  const segments = useIdexPathSegments();
  const { page } = useSitecore();
  const route = page.layout?.sitecore?.route;
  const ownTitle =
    (route?.fields?.Title as Field<string> | undefined)?.value || route?.displayName || '';
  if (!segments.length) return null;
  return (
    <nav className="idex-breadcrumb" aria-label="Breadcrumb">
      <NextLink href="/">Home</NextLink>
      {segments.map((s, i) => {
        const href = '/' + segments.slice(0, i + 1).join('/');
        const last = i === segments.length - 1;
        const showExtra = last && extra && (isEditing || extra.value?.href);
        return (
          <span key={href}>
            {showExtra && (
              <>
                <span className="idex-breadcrumb-sep" aria-hidden="true">
                  &gt;
                </span>
                <Link field={extra} />
              </>
            )}
            <span className="idex-breadcrumb-sep" aria-hidden="true">
              &gt;
            </span>
            {last ? (
              <NextLink href={href} aria-current="page">
                {ownTitle || idexCrumbLabel(s)}
              </NextLink>
            ) : (
              <NextLink href={href}>{idexCrumbLabel(s)}</NextLink>
            )}
          </span>
        );
      })}
    </nav>
  );
};
