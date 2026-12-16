'use client';

import { JSX, useEffect, useState } from 'react';
import {
  DateField,
  Field,
  ImageField,
  NextImage,
  Placeholder,
  RichText,
  RichTextField,
  Text,
  useSitecore,
} from '@sitecore-content-sdk/nextjs';
import NextLink from 'next/link';
import { ComponentProps } from 'lib/component-props';
import { formatNewsDate } from 'lib/idex-news';
import {
  IdexBreadcrumb,
  idexCrumbLabel,
  useIdexPathSegments,
} from 'components/non-sitecore/IdexBreadcrumb';

/* The page's own fields: the shared Article Page template (Title, Excerpt, Content, Thumbnail, BackgroundImage)
   plus Date from the demo's derived News Article page template. */
interface Fields {
  Title?: Field<string>;
  Excerpt?: Field<string>;
  Content?: RichTextField;
  Thumbnail?: ImageField;
  BackgroundImage?: ImageField;
  Date?: Field<string>;
}

export type NewsArticleProps = ComponentProps & {
  fields?: Fields;
};

const readingMinutes = (html?: string): number => {
  const words = (html || '')
    .replace(/<[^>]+>/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
};

const CalendarIcon = (): JSX.Element => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path
      fill="currentColor"
      d="M7 2h2v2h6V2h2v2h3a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3V2Zm12 8H5v9h14v-9Z"
    />
  </svg>
);

const ClockIcon = (): JSX.Element => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
    <path d="M12 7v5l3 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const ShareIcons = {
  linkedin: (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="currentColor"
        d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4V21H3V9.75Zm6.5 0h3.8v1.54h.06c.53-1 1.83-2.06 3.77-2.06 4.03 0 4.77 2.65 4.77 6.1V21h-4v-5.02c0-1.2-.02-2.74-1.67-2.74-1.67 0-1.93 1.3-1.93 2.65V21h-4V9.75Z"
      />
    </svg>
  ),
  x: (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        fill="currentColor"
        d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.78L17.75 3Zm-1.08 16.2h1.7L7.4 4.73H5.58l11.09 14.47Z"
      />
    </svg>
  ),
  email: (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="currentColor"
        d="M3 5h18v14H3V5Zm2 2v.4l7 4.6 7-4.6V7H5Zm14 2.8-7 4.6-7-4.6V17h14V9.8Z"
      />
    </svg>
  ),
};

/* Share links need the absolute page URL, known only in the browser. */
const useShareLinks = (title: string) => {
  const [url, setUrl] = useState('');
  useEffect(() => setUrl(window.location.href.split('#')[0]), []);
  if (!url) return [];
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  return [
    {
      key: 'linkedin',
      label: 'Share on LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
    },
    {
      key: 'x',
      label: 'Share on X',
      href: `https://twitter.com/intent/tweet?url=${u}&text=${t}`,
    },
    {
      key: 'email',
      label: 'Share by email',
      href: `mailto:?subject=${t}&body=${u}`,
    },
  ] as const;
};

/* IDEX news release: blue hero (breadcrumb, date, reading time, title, lead), a readable body column and a sticky aside
   with the release's image, share links and the way back to the news list. */
export const Default = (props: NewsArticleProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const route = page.layout?.sitecore?.route;
  const f: Fields = props.fields?.Title ? props.fields : ((route?.fields || {}) as Fields);
  const segments = useIdexPathSegments();
  const share = useShareLinks(f.Title?.value || '');
  const parentHref = segments.length > 1 ? '/' + segments.slice(0, -1).join('/') : '/';
  const parentLabel = segments.length > 1 ? idexCrumbLabel(segments[segments.length - 2]) : 'Home';
  const hasDate = !!f.Date?.value && !f.Date.value.startsWith('0001');

  const sxaStyles = props.params?.styles?.trimEnd() || '';

  /* Two bands, as on the live release page: the hero (photo, breadcrumb, title) and the release itself (date, body, aside). */
  return (
    <>
      <div
        className={`component news-article news-article-top ${sxaStyles}`}
        id={id ? id : undefined}
      >
        <header className="news-article-hero">
          {(isEditing || f.BackgroundImage?.value?.src) && (
            <NextImage
              field={f.BackgroundImage}
              width={1440}
              height={560}
              className="news-article-hero-bg"
              priority
            />
          )}
          <div className="news-article-hero-inner">
            <IdexBreadcrumb isEditing={isEditing} />
            <Text field={f.Title} tag="h1" className="news-article-title" />
            {(isEditing || f.Excerpt?.value) && (
              <Text field={f.Excerpt} tag="p" className="news-article-lead" />
            )}
          </div>
        </header>
      </div>

      <article className={`component news-article news-article-main ${sxaStyles}`}>
        <div className="news-article-layout">
          <div className="news-article-body">
            <div className="news-article-meta">
              {(isEditing || hasDate) && f.Date && (
                <span className="news-article-meta-item">
                  <CalendarIcon />
                  <DateField field={f.Date} render={formatNewsDate} tag="time" />
                </span>
              )}
              <span className="news-article-meta-item">
                <ClockIcon />
                <span>{readingMinutes(f.Content?.value)} min read</span>
              </span>
            </div>
            <RichText field={f.Content} className="news-article-content" />
            <div className="news-article-after">
              <Placeholder name="background-page-content" rendering={props.rendering} />
            </div>
          </div>

          <aside className="news-article-aside">
            <div className="news-article-aside-inner">
              {(isEditing || f.Thumbnail?.value?.src) && (
                <NextImage
                  field={f.Thumbnail}
                  width={600}
                  height={338}
                  className="news-article-thumb"
                />
              )}
              {share.length > 0 && (
                <div className="news-article-share">
                  <span className="news-article-aside-label">Share</span>
                  <ul>
                    {share.map((s) => (
                      <li key={s.key}>
                        <a
                          href={s.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={s.label}
                        >
                          {ShareIcons[s.key]}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <NextLink href={parentHref} className="news-article-back">
                <svg viewBox="0 0 8 12" width="8" height="12" aria-hidden="true">
                  <path d="M6.5 1l-5 5 5 5" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
                <span>All {parentLabel}</span>
              </NextLink>
            </div>
          </aside>
        </div>

        <Placeholder name="page-content" rendering={props.rendering} />
      </article>
    </>
  );
};
