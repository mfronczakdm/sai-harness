'use client';

import { JSX } from 'react';
import NextLink from 'next/link';
import {
  Field,
  ImageField,
  LinkField,
  Text,
  Link,
  NextImage,
  useSitecore,
} from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';
import { formatNewsDate } from 'lib/idex-news';

// List component (ComponentQuery): the News hub. The datasource holds the headings, the "all news" link and a Source droptree (the
// page whose child pages are the releases); its children are the authored channel tiles. The latest release is featured, the next
// three form a headline list. Icons, arrows and hover motion are drawn in code from the link type (R26).

type Release = {
  id: string;
  url?: { path?: string };
  title?: { jsonValue: Field<string> };
  date?: { jsonValue: Field<string> };
  thumbnail?: { jsonValue: ImageField };
};

type Channel = {
  id: string;
  title?: { jsonValue: Field<string> };
  text?: { jsonValue: Field<string> };
  link?: { jsonValue: LinkField };
};

export type NewsHubProps = ComponentProps & {
  params: { [key: string]: string };
  fields: {
    data?: {
      datasource?: {
        id?: string;
        latestHeading?: { jsonValue: Field<string> };
        channelsHeading?: { jsonValue: Field<string> };
        allLink?: { jsonValue: LinkField };
        source?: {
          targetItem?: {
            id?: string;
            url?: { path?: string };
            children?: { total?: number; results?: Release[] };
          } | null;
        } | null;
        children?: { results?: Channel[] };
      };
    };
  };
};

const HEADLINES = 3;

const time = (value?: string): number => {
  const t = value ? Date.parse(value) : NaN;
  return Number.isNaN(t) ? -Infinity : t;
};

const trimPath = (p?: string): string => (p || '').replace(/\/+$/, '').toLowerCase();

const ArrowIcon = (): JSX.Element => (
  <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
    <path
      d="M3 10h13m-5-5 5 5-5 5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ExternalIcon = (): JSX.Element => (
  <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
    <path
      d="M8 4H4v12h12v-4M11 3h6v6m0-6-8 8"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const MailIcon = (): JSX.Element => (
  <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
    <rect
      x="2.5"
      y="4.5"
      width="15"
      height="11"
      rx="1.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    />
    <path
      d="m3 5.5 7 5.5 7-5.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  </svg>
);

const DateText = ({ release }: { release: Release }): JSX.Element | null => {
  const value = release.date?.jsonValue?.value;
  if (!value || time(value) === -Infinity) return null;
  return (
    <time className="news-hub-date" dateTime={value}>
      {formatNewsDate(new Date(value))}
    </time>
  );
};

// what the tile's corner says: the release count for the channel that is the Source page, the host for an external link, the address for mail
const channelMeta = (
  link: LinkField | undefined,
  sourcePath: string,
  total: number
): { kind: 'internal' | 'external' | 'mail'; meta: string } => {
  const v = link?.value;
  const href = v?.href || '';
  if (v?.linktype === 'mailto' || href.startsWith('mailto:'))
    return { kind: 'mail', meta: href.replace(/^mailto:/, '') };
  if (v?.linktype === 'external' || /^https?:\/\//.test(href)) {
    let host = '';
    try {
      host = new URL(href).host.replace(/^www\./, '');
    } catch {
      host = '';
    }
    return { kind: 'external', meta: host };
  }
  const isSource = !!sourcePath && trimPath(href) === sourcePath;
  return {
    kind: 'internal',
    meta: isSource && total ? `${total} release${total === 1 ? '' : 's'}` : '',
  };
};

export const Default = (props: NewsHubProps): JSX.Element | null => {
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const id = props.params?.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;
  const datasource = props.fields?.data?.datasource;

  if (!datasource) {
    return isEditing ? (
      <div className={`component news-hub ${sxaStyles}`}>
        <div className="component-content">NewsHub: choose a datasource</div>
      </div>
    ) : null;
  }

  const source = datasource.source?.targetItem;
  const sourcePath = trimPath(source?.url?.path);
  const releases = [...(source?.children?.results ?? [])]
    .filter((r) => !!r.url?.path && !!r.title?.jsonValue?.value)
    .sort((a, b) => time(b.date?.jsonValue?.value) - time(a.date?.jsonValue?.value));
  const total = source?.children?.total ?? releases.length;
  const [featured, ...rest] = releases;
  const headlines = rest.slice(0, HEADLINES);
  const channels = datasource.children?.results ?? [];
  const hasAllLink = isEditing || !!datasource.allLink?.jsonValue?.value?.href;

  return (
    <section className={`component news-hub ${sxaStyles}`} id={id ? id : undefined}>
      <div className="news-hub-inner">
        {(featured || isEditing) && (
          <div className="news-hub-block">
            <div className="news-hub-head">
              <Text
                tag="h2"
                className="news-hub-heading"
                field={datasource.latestHeading?.jsonValue}
              />
              {hasAllLink && (
                <Link
                  field={datasource.allLink?.jsonValue ?? { value: {} }}
                  className="news-hub-all"
                  showLinkTextWithChildrenPresent={!isEditing}
                >
                  {!isEditing && <ArrowIcon />}
                </Link>
              )}
            </div>

            {featured ? (
              <div className="news-hub-latest">
                <NextLink href={featured.url!.path!} className="news-hub-feature">
                  <span className="news-hub-feature-media">
                    {featured.thumbnail?.jsonValue?.value?.src && (
                      <NextImage
                        field={featured.thumbnail.jsonValue}
                        width={960}
                        height={540}
                        editable={false}
                      />
                    )}
                    <span className="news-hub-badge">Latest</span>
                  </span>
                  <span className="news-hub-feature-body">
                    <DateText release={featured} />
                    <Text
                      tag="h3"
                      className="news-hub-feature-title"
                      field={featured.title?.jsonValue}
                      editable={false}
                    />
                    <span className="news-hub-more">
                      Read the release <ArrowIcon />
                    </span>
                  </span>
                </NextLink>

                {headlines.length > 0 && (
                  <ol className="news-hub-headlines">
                    {headlines.map((r) => (
                      <li key={r.id}>
                        <NextLink href={r.url!.path!} className="news-hub-headline">
                          <span className="news-hub-headline-thumb">
                            {r.thumbnail?.jsonValue?.value?.src && (
                              <NextImage
                                field={r.thumbnail.jsonValue}
                                width={240}
                                height={135}
                                editable={false}
                              />
                            )}
                          </span>
                          <span className="news-hub-headline-body">
                            <DateText release={r} />
                            <Text
                              tag="span"
                              className="news-hub-headline-title"
                              field={r.title?.jsonValue}
                              editable={false}
                            />
                          </span>
                          <span className="news-hub-headline-arrow">
                            <ArrowIcon />
                          </span>
                        </NextLink>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            ) : (
              <p className="news-hub-empty">
                Choose the page whose child pages are the releases in the Source field.
              </p>
            )}
          </div>
        )}

        {(channels.length > 0 || isEditing) && (
          <div className="news-hub-block">
            <div className="news-hub-head">
              <Text
                tag="h2"
                className="news-hub-heading"
                field={datasource.channelsHeading?.jsonValue}
              />
            </div>
            <ul className="news-hub-channels">
              {channels.map((c) => {
                const { kind, meta } = channelMeta(c.link?.jsonValue, sourcePath, total);
                const Icon =
                  kind === 'external' ? ExternalIcon : kind === 'mail' ? MailIcon : ArrowIcon;
                const hasLink = !!c.link?.jsonValue?.value?.href;
                const body = (
                  <>
                    <span className="news-hub-channel-top">
                      <Text
                        tag="h3"
                        className="news-hub-channel-title"
                        field={c.title?.jsonValue}
                      />
                      <span className={`news-hub-channel-icon news-hub-channel-icon-${kind}`}>
                        <Icon />
                      </span>
                    </span>
                    <Text tag="p" className="news-hub-channel-text" field={c.text?.jsonValue} />
                    {meta && <span className="news-hub-channel-meta">{meta}</span>}
                  </>
                );
                return (
                  <li key={c.id} className={`news-hub-channel news-hub-channel-${kind}`}>
                    {isEditing ? (
                      <div className="news-hub-channel-card">
                        {body}
                        <Link
                          field={c.link?.jsonValue ?? { value: {} }}
                          className="news-hub-channel-edit"
                        />
                      </div>
                    ) : hasLink ? (
                      <Link
                        field={c.link!.jsonValue!}
                        className="news-hub-channel-card"
                        showLinkTextWithChildrenPresent={false}
                        {...(kind === 'external' ? { rel: 'noopener noreferrer' } : {})}
                      >
                        {body}
                      </Link>
                    ) : (
                      <div className="news-hub-channel-card">{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
};
