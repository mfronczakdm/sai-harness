'use client';

import React, { JSX, useEffect, useMemo, useState } from 'react';
import {
  ComponentParams,
  ComponentRendering,
  Field,
  ImageField,
  Text,
  RichText,
  RichTextField,
  withDatasourceCheck,
  NextImage,
  useSitecore,
} from '@sitecore-content-sdk/nextjs';
import Link from 'next/link';
import { TopicArt } from 'components/non-sitecore/TopicArt';
import { useDictionary } from 'lib/rr-location';

interface Fields {
  Title: Field<string>;
  Excerpt: Field<string>;
  Content: RichTextField;
  Thumbnail: ImageField;
  BackgroundImage: ImageField;
  Name: Field<string>;
  Photo: ImageField;
  Position: Field<string>;
}

export type ArticleListItemProps = {
  fields: Fields;
  name: string;
  url: string;
};

interface ArticleListComponentProps {
  rendering: ComponentRendering & { params: ComponentParams };
  params: ComponentParams;
  fields: {
    items: ArticleListItemProps[];
  };
}

const getNewsItems = (items: ArticleListItemProps[], numOfItems: number) => {
  return items
    ?.filter((item) => item.name !== 'Data' && item.name !== 'Authors')
    .slice(0, numOfItems || undefined);
};

const getAllArticlesPageHref = (items: ArticleListItemProps[]) => {
  return items?.find((item) => item.name === 'Data')?.url.replace(/\/Data$/, '') || '#';
};

const ArticleListDefault = (props: ArticleListComponentProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const newsItems = getNewsItems(props.fields?.items, parseInt(props.params?.NumberOfItems));

  return (
    <div
      className={`component article-list ${props.params?.styles.trimEnd()}`}
      id={id ? id : undefined}
    >
      <div className="container">
        <div className="background p-3 p-sm-5">
          {newsItems?.map((item, i) => (
            <React.Fragment key={item.url}>
              <div
                className={`row gx-5 row-gap-3 align-items-center ${
                  i % 2 !== 0 ? 'flex-row-reverse' : ''
                }`}
              >
                <div className="col-lg-4">
                  <NextImage field={item.fields.Thumbnail} width={400} height={300} />
                </div>

                <div className="col-lg-8">
                  <h3 className="fs-4">
                    <Text field={item.fields.Title}></Text>
                  </h3>
                  <p className="article-excerpt fs-5">
                    <Text field={item.fields.Excerpt}></Text>
                  </p>
                  <div className="d-flex flex-wrap gap-3 justify-content-between align-items-center">
                    <Link href={item.url} className="button button-secondary">
                      Read More
                    </Link>
                  </div>
                </div>
              </div>
              {i === newsItems.length - 1 ? <></> : <hr />}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
};

const ArticleListThreeColumn = (props: ArticleListComponentProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const newsItems = getNewsItems(props.fields?.items, parseInt(props.params?.NumberOfItems));
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div
      className={`component component-spaced article-list ${sxaStyles}`}
      id={id ? id : undefined}
    >
      <div className="container">
        <div className="row row-gap-3">
          {newsItems?.map((item) => (
            <div className="col-lg-4" key={item.url}>
              <Link href={item.url} className="wrapper-link">
                <NextImage field={item.fields.Thumbnail} width={400} height={300} />
                <h3 className="fs-4 mt-3">
                  <Text field={item.fields.Title}></Text>
                </h3>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const ArticleListSimplified = (props: ArticleListComponentProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const newsItems = getNewsItems(props.fields?.items, parseInt(props.params?.NumberOfItems));
  const allArticlesPageHref = getAllArticlesPageHref(props.fields?.items);
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div
      className={`component component-spaced article-list ${sxaStyles}`}
      id={id ? id : undefined}
    >
      <div className="container">
        <div className="row align-items-center">
          <div className="col">
            <div className="title display-6">News</div>
          </div>
          <div className="col-auto learn-more">
            <Link href={allArticlesPageHref} className="button button-simple">
              See All <i className="fa fa-angle-right fs-4" />
            </Link>
          </div>
        </div>

        <div className="background p-3 p-sm-5">
          {newsItems?.map((item, i) => (
            <React.Fragment key={item.url}>
              <div className="row gx-5 row-gap-3 align-items-center">
                <div className="col-lg-4">
                  <NextImage field={item.fields.Thumbnail} width={400} height={300} />
                </div>

                <div className="col-lg-6">
                  <h3 className="fs-4">
                    <Text field={item.fields.Title}></Text>
                  </h3>
                  <p>
                    <Text field={item.fields.Excerpt}></Text>
                  </p>
                  <Link href={item.url} className="button button-simple">
                    Read More
                  </Link>
                </div>
              </div>
              {i === newsItems.length - 1 ? <></> : <hr />}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
};

const ArticleListGrid = (props: ArticleListComponentProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const newsItems = getNewsItems(props.fields?.items, parseInt(props.params?.NumberOfItems));
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div
      className={`component component-spaced article-list ${sxaStyles}`}
      id={id ? id : undefined}
    >
      <div className="container container-wide">
        <div className="article-list-grid">
          {newsItems?.map((item) => (
            <div className="article-grid-item" key={item.url}>
              <Link href={item.url} className="wrapper-link">
                <NextImage field={item.fields.Thumbnail} width={800} height={400} />
                <h3 className="fs-4 mt-3">
                  <Text field={item.fields.Title}></Text>
                </h3>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ Roto-Rooter Tips & How-To */

type RRItem = ArticleListItemProps & {
  fields: Fields & { Topic?: Field<string>; ContentType?: Field<string>; ReadTime?: Field<string> };
};

const rrItems = (items: ArticleListItemProps[] | undefined): RRItem[] =>
  ((items ?? []) as RRItem[]).filter((i) => i.name !== 'Data' && i.name !== 'Authors' && i.fields?.Title);

const isGuide = (i: RRItem) => /how-to/i.test(i.fields.ContentType?.value || '');

const RRCard = ({ item, featured }: { item: RRItem; featured?: boolean }): JSX.Element => {
  const t = useDictionary();
  return (
    <div className={`rr-card ${featured ? 'rr-card--featured' : ''}`}>
      <div className="rr-card__media">
        <TopicArt topic={item.fields.Topic?.value} />
        {item.fields.Topic?.value && <span className="rr-card__badge">{item.fields.Topic.value}</span>}
      </div>
      <div className="rr-card__body">
        <div className="rr-card__meta">
          <span className={`rr-card__type ${isGuide(item) ? 'rr-card__type--guide' : ''}`}>
            {item.fields.ContentType?.value || t('BlogArticle', 'Article')}
          </span>
          {item.fields.ReadTime?.value && <span className="rr-card__time">{item.fields.ReadTime.value}</span>}
        </div>
        <h3 className="rr-card__title">
          <Link href={item.url} className="rr-card__link">
            <Text field={item.fields.Title} />
          </Link>
        </h3>
        {featured && item.fields.Excerpt?.value && (
          <p className="rr-card__excerpt">
            <Text field={item.fields.Excerpt} />
          </p>
        )}
        <span className="rr-card__more" aria-hidden="true">
          {isGuide(item) ? t('BlogReadGuide', 'Read the guide') : t('BlogReadArticle', 'Read article')}
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M5 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
        </span>
      </div>
    </div>
  );
};

const openFlo = (question: string) =>
  window.dispatchEvent(new CustomEvent('flo-open', { detail: { question } }));

const ArticleListRRHub = (props: ArticleListComponentProps): JSX.Element => {
  const t = useDictionary();
  const { page } = useSitecore();
  const route = page?.layout?.sitecore?.route;
  const routeFields = route?.fields as { Title?: Field<string>; Content?: RichTextField } | undefined;
  const all = useMemo(() => rrItems(props.fields?.items), [props.fields?.items]);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'all' | 'guides' | 'articles'>('all');
  const [topic, setTopic] = useState('');
  // an article's category tag links here as /blog?topic=<Topic>: open the hub on that topic
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('topic');
    if (fromUrl) setTopic(fromUrl);
  }, []);

  const topics = useMemo(() => {
    const counts = new Map<string, number>();
    all.forEach((i) => {
      const tp = i.fields.Topic?.value;
      if (tp) counts.set(tp, (counts.get(tp) || 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [all]);

  const words = query.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  const shown = all.filter((i) => {
    if (kind === 'guides' && !isGuide(i)) return false;
    if (kind === 'articles' && isGuide(i)) return false;
    if (topic && i.fields.Topic?.value !== topic) return false;
    if (!words.length) return true;
    const hay = `${i.fields.Title?.value} ${i.fields.Excerpt?.value} ${i.fields.Topic?.value}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
  const filtered = !!(words.length || topic || kind !== 'all');
  const featured = !filtered ? shown[0] : undefined;
  const grid = featured ? shown.slice(1) : shown;

  return (
    <section className={`component rr-hub ${props.params?.styles || ''}`} id={props.params?.RenderingIdentifier || undefined}>
      <div className="rr-hub__hero">
        <div className="container">
          <p className="rr-hub__eyebrow">{t('BlogEyebrow', 'Tips & How-To Guides')}</p>
          <h1 className="rr-hub__title">
            {routeFields?.Title ? <Text field={routeFields.Title} /> : 'Tips & How-To Guides'}
          </h1>
          {routeFields?.Content && <RichText field={routeFields.Content} className="rr-hub__intro" />}
          <form
            className="rr-hub__search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
              <path d="M15.5 15.5L21 21" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('BlogSearchPlaceholder', 'Search guides: clogged sink, sump pump, leak...')}
              aria-label={t('BlogSearchLabel', 'Search tips and how-to guides')}
            />
            <button type="button" className="rr-hub__ask" onClick={() => openFlo(query || t('BlogAskDefault', 'I need help with a plumbing problem'))}>
              <span className="rr-hub__ask-dot" aria-hidden="true" />
              {t('BlogAskFlo', 'Ask FLO')}
            </button>
          </form>
        </div>
      </div>

      <div className="container rr-hub__body">
        <div className="rr-hub__filters">
          <div className="rr-hub__tabs" role="tablist">
            {(
              [
                ['all', t('BlogTabAll', 'All')],
                ['guides', t('BlogTabGuides', 'How-To Guides')],
                ['articles', t('BlogTabArticles', 'Articles')],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={kind === k}
                className={`rr-hub__tab ${kind === k ? 'is-active' : ''}`}
                onClick={() => setKind(k)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="rr-hub__chips">
            <button type="button" className={`rr-chip ${!topic ? 'is-active' : ''}`} onClick={() => setTopic('')}>
              {t('BlogAllTopics', 'All topics')}
            </button>
            {topics.map(([tp, n]) => (
              <button
                key={tp}
                type="button"
                className={`rr-chip ${topic === tp ? 'is-active' : ''}`}
                onClick={() => setTopic(topic === tp ? '' : tp)}
              >
                {tp} <span className="rr-chip__n">{n}</span>
              </button>
            ))}
          </div>
        </div>

        <p className="rr-hub__count" aria-live="polite">
          {shown.length} {shown.length === 1 ? t('BlogResult', 'result') : t('BlogResults', 'results')}
          {filtered && (
            <button
              type="button"
              className="rr-hub__clear"
              onClick={() => {
                setQuery('');
                setTopic('');
                setKind('all');
              }}
            >
              {t('BlogClear', 'Clear filters')}
            </button>
          )}
        </p>

        {featured && <RRCard item={featured} featured />}

        {grid.length > 0 && (
          <div className="rr-hub__grid">
            {grid.map((item) => (
              <RRCard key={item.url} item={item} />
            ))}
          </div>
        )}

        {!shown.length && (
          <div className="rr-hub__empty">
            <h2>{t('BlogEmptyTitle', 'No guide for that yet')}</h2>
            <p>{t('BlogEmptyText', 'FLO can search the whole site, find your local Roto-Rooter or get a plumber scheduled.')}</p>
            <button type="button" className="rr-btn" onClick={() => openFlo(query)}>
              {t('BlogAskFlo', 'Ask FLO')}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

const ArticleListRRRelated = (props: ArticleListComponentProps): JSX.Element => {
  const t = useDictionary();
  const { page } = useSitecore();
  const route = page?.layout?.sitecore?.route;
  const current = route?.name;
  const currentTopic = (route?.fields as { Topic?: Field<string> } | undefined)?.Topic?.value;
  const others = rrItems(props.fields?.items).filter((i) => i.name !== current);
  const related = [
    ...others.filter((i) => currentTopic && i.fields.Topic?.value === currentTopic),
    ...others.filter((i) => !currentTopic || i.fields.Topic?.value !== currentTopic),
  ].slice(0, 3);
  const hub = (props.fields?.items?.[0]?.url || '/blog/x').replace(/\/[^/]+$/, '') || '/blog';

  return (
    <section className={`component rr-related ${props.params?.styles || ''}`} id={props.params?.RenderingIdentifier || undefined}>
      <div className="container">
        <h2 className="rr-related__title">{t('BlogRelatedTitle', 'Related Articles')}</h2>
        <div className="rr-hub__grid">
          {related.map((item) => (
            <RRCard key={item.url} item={item} />
          ))}
        </div>
        <div className="rr-related__more">
          <Link href={hub} className="rr-btn rr-btn--navy">
            {t('BlogShowMore', 'Show more articles')}
          </Link>
        </div>
      </div>
    </section>
  );
};

export const Default = withDatasourceCheck()<ArticleListComponentProps>(ArticleListDefault);
export const RotoRooterHub = withDatasourceCheck()<ArticleListComponentProps>(ArticleListRRHub);
export const RotoRooterRelated = withDatasourceCheck()<ArticleListComponentProps>(ArticleListRRRelated);
export const ThreeColumn = withDatasourceCheck()<ArticleListComponentProps>(ArticleListThreeColumn);
export const Simplified = withDatasourceCheck()<ArticleListComponentProps>(ArticleListSimplified);
export const Grid = withDatasourceCheck()<ArticleListComponentProps>(ArticleListGrid);
