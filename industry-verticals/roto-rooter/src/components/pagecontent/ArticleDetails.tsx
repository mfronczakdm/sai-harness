'use client';

import { JSX, useEffect, useRef, useState } from 'react';
import {
  Field,
  ImageField,
  Placeholder,
  Text,
  RichText,
  RichTextField,
  NextImage,
  Link,
  LinkField,
  useSitecore,
} from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';
import { TopicArt } from 'components/non-sitecore/TopicArt';
import { telHref, useChosenLocation, useDictionary } from 'lib/rr-location';
import { ParallaxBackgroundImage } from 'components/non-sitecore/ParallaxBackgroundImage';
import Head from 'next/head';
import NextLink from 'next/link';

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

export type PageBackgroundProps = ComponentProps & {
  fields: Fields;
};

export const Default = (props: PageBackgroundProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  return (
    <>
      <Head>
        <meta property="og:description" content={props.fields?.Excerpt.value} />
        <meta property="og:name" content={props.fields?.Title?.value} />
        <meta property="og:title" content={props.fields?.Title?.value} />
        <meta property="og:image" content={props.fields?.Thumbnail?.value?.src} />
        <meta property="og:type" content="article" />
      </Head>
      <div
        className={`component article-details page-background spaced-top col-12 ${props.params?.styles?.trimEnd()}`}
        id={id ? id : undefined}
      >
        <ParallaxBackgroundImage BackgroundImage={props.fields.BackgroundImage} />

        <div className="container">
          <Placeholder name="page-navigation" rendering={props.rendering} />
        </div>

        <div>
          <div className="background-content component-spaced container rounded-corners">
            <div className="p-3 p-sm-5">
              <div className="article-content">
                <div className="row row-gap-4 gx-5">
                  <div className="col-12 col-lg-6">
                    <NextImage
                      field={props.fields.Thumbnail}
                      className="article-img img-fluid"
                      width={600}
                      height={400}
                    />
                  </div>
                  <div className="col-12 col-lg-6">
                    <div className="row">
                      <Placeholder name="article-meta" rendering={props.rendering} />
                    </div>
                    <h1 className="article-title">
                      <Text field={props.fields.Title} />
                    </h1>
                    <p className="article-excerpt">
                      <Text field={props.fields.Excerpt} />
                    </p>
                  </div>
                </div>
                <div className="article-content-body mt-5">
                  <RichText field={props.fields.Content} />
                </div>
              </div>
              <div className="row">
                <Placeholder name="background-page-content" rendering={props.rendering} />
              </div>
            </div>
          </div>
          <Placeholder name="page-content" rendering={props.rendering} />
        </div>
      </div>
    </>
  );
};

/* ------------------------------------------------------------------ Roto-Rooter Tips & How-To article */

type GuideFields = Fields & {
  Topic?: Field<string>;
  ContentType?: Field<string>;
  ReadTime?: Field<string>;
  VideoLink?: LinkField;
};

/** YouTube watch / share link → embed URL (the video link field holds the public watch link). */
const embedUrl = (href?: string): string | undefined => {
  if (!href) return undefined;
  try {
    const u = new URL(href);
    const id = u.hostname.includes('youtu.be') ? u.pathname.slice(1) : u.searchParams.get('v');
    return id ? `https://www.youtube-nocookie.com/embed/${id}` : undefined;
  } catch {
    return undefined;
  }
};

export const RotoRooterGuide = (props: PageBackgroundProps): JSX.Element => {
  const t = useDictionary();
  const loc = useChosenLocation();
  const { page } = useSitecore();
  const isEditing = page?.mode?.isEditing;
  const f = props.fields as GuideFields | undefined;
  const phone = loc?.phone || t('LocationBarNationalPhone');
  const schedule = loc?.booking?.href || t('LocationBarScheduleUrl', '/schedule-service');
  const video = embedUrl(f?.VideoLink?.value?.href);
  const id = props.params?.RenderingIdentifier;

  // "In this guide": a jump list of the rendered body's section headings (read from the DOM after render).
  const mainRef = useRef<HTMLDivElement>(null);
  const [toc, setToc] = useState<{ id: string; text: string }[]>([]);
  const content = f?.Content?.value;
  useEffect(() => {
    if (isEditing) return;
    const heads = [...(mainRef.current?.querySelectorAll<HTMLHeadingElement>('.rr-guide__body h2') ?? [])];
    setToc(
      heads.map((h, i) => {
        if (!h.id) h.id = `section-${i + 1}`;
        return { id: h.id, text: h.textContent?.trim() || '' };
      })
    );
  }, [content, isEditing]);

  return (
    <>
      <Head>
        <meta property="og:description" content={f?.Excerpt?.value} />
        <meta property="og:title" content={f?.Title?.value} />
        <meta property="og:type" content="article" />
      </Head>
      <header className={`component rr-guide rr-guide--head ${props.params?.styles?.trimEnd() || ''}`}>
        <div className="rr-guide__head">
          <div className="container">
            <nav className="rr-guide__crumbs" aria-label="Breadcrumb">
              <NextLink href="/">{t('BreadcrumbHome', 'Home')}</NextLink>
              <span aria-hidden="true">/</span>
              <NextLink href="/blog">{t('BlogCrumb', 'Tips & How-To')}</NextLink>
              {f?.Topic?.value && (
                <>
                  <span aria-hidden="true">/</span>
                  <span>{f.Topic.value}</span>
                </>
              )}
            </nav>
            <div className="rr-guide__head-row">
              <div className="rr-guide__head-text">
                <div className="rr-guide__meta">
                  {(f?.Topic?.value || isEditing) && (
                    <span className="rr-card__badge rr-card__badge--inline">
                      <Text field={f?.Topic} />
                    </span>
                  )}
                  <span className="rr-guide__type">
                    <Text field={f?.ContentType} />
                  </span>
                  {(f?.ReadTime?.value || isEditing) && (
                    <span className="rr-guide__time">
                      <Text field={f?.ReadTime} />
                    </span>
                  )}
                </div>
                <h1 className="rr-guide__title">
                  <Text field={f?.Title} />
                </h1>
                {(f?.Excerpt?.value || isEditing) && (
                  <p className="rr-guide__excerpt">
                    <Text field={f?.Excerpt} />
                  </p>
                )}
              </div>
              <div className="rr-guide__art">
                <TopicArt topic={f?.Topic?.value} />
              </div>
            </div>
          </div>
        </div>
      </header>
      <div className={`rr-guide rr-guide--body ${props.params?.styles?.trimEnd() || ''}`} id={id ? id : undefined}>
        <div className="container rr-guide__layout">
          <div className="component rr-guide__main" ref={mainRef}>

            {(video || (isEditing && f?.VideoLink)) && (
              <div className="rr-guide__video">
                {video ? (
                  <iframe
                    src={video}
                    title={f?.Title?.value || 'Video'}
                    loading="lazy"
                    allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <Link field={f?.VideoLink as LinkField} />
                )}
              </div>
            )}
            {video && f?.VideoLink?.value?.href && (
              <p className="rr-guide__video-link">
                <a href={f.VideoLink.value.href} target="_blank" rel="noopener noreferrer">
                  {t('BlogWatchOnYouTube', 'Watch on YouTube')}: {f?.Title?.value}
                </a>
              </p>
            )}

            <RichText field={f?.Content} className="rr-guide__body" />
            {(f?.Thumbnail?.value?.src || isEditing) && (
              <figure className="rr-guide__photo">
                <NextImage field={f?.Thumbnail} width={856} height={360} />
              </figure>
            )}
            {f?.Topic?.value && (
              <div className="rr-guide__cats">
                <h2 className="rr-guide__cats-title">{t('BlogCategories', 'Categories')}</h2>
                <NextLink className="rr-guide__cat" href={`/blog?topic=${encodeURIComponent(f.Topic.value)}`}>
                  {f.Topic.value}
                </NextLink>
              </div>
            )}
          </div>

          <aside className="component rr-guide__aside">
            {toc.length > 2 && (
              <nav className="rr-guide__toc" aria-label={t('BlogTocLabel', 'In this guide')}>
                <p className="rr-guide__toc-title">{t('BlogTocLabel', 'In this guide')}</p>
                <ol>
                  {toc.map((h) => (
                    <li key={h.id}>
                      <a href={`#${h.id}`}>{h.text}</a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            <div className="rr-pros">
              <svg className="rr-pros__icon" viewBox="0 0 48 48" aria-hidden="true">
                <circle cx="24" cy="24" r="24" fill="#da291c" />
                <path
                  d="M17 13l5 1 2 7-3 2a17 17 0 008 8l2-3 7 2 1 5c0 2-2 3-4 3A23 23 0 0114 17c0-2 1-4 3-4z"
                  fill="#fff"
                />
              </svg>
              <h2 className="rr-pros__title">{t('BlogProsTitle', 'Call the Pros')}</h2>
              <p className="rr-pros__text">
                {loc?.city
                  ? `${t('BlogProsLocal', 'Your local Roto-Rooter')}: ${loc.city}, ${loc.state}.`
                  : t('BlogProsText', 'DIY not working? Roto-Rooter plumbers are available 24/7, 365 days a year.')}
              </p>
              {phone && (
                <a className="rr-btn rr-pros__call" href={telHref(phone)}>
                  {phone}
                </a>
              )}
              <a className="rr-btn rr-btn--navy" href={schedule}>
                {t('LocationBarSchedule', 'Schedule Online')}
              </a>
            </div>
            <button
              type="button"
              className="rr-askcard"
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent('flo-open', {
                    detail: { question: `${t('BlogAskAbout', 'I have a question about')}: ${f?.Title?.value || ''}` },
                  })
                )
              }
            >
              <span className="rr-askcard__badge" aria-hidden="true">
                FLO
              </span>
              <span>
                <strong>{t('BlogAskTitle', 'Still stuck?')}</strong>
                <span>{t('BlogAskText', 'Ask FLO, our plumbing assistant, about this fix.')}</span>
              </span>
            </button>
          </aside>
        </div>
      </div>
    </>
  );
};

export const Simple = (props: PageBackgroundProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  return (
    <>
      <Head>
        <meta property="og:description" content={props.fields?.Excerpt.value} />
        <meta property="og:name" content={props.fields?.Title?.value} />
        <meta property="og:title" content={props.fields?.Title?.value} />
        <meta property="og:image" content={props.fields?.Thumbnail?.value?.src} />
        <meta property="og:type" content="article" />
      </Head>
      <div
        className={`component simple-article-details mt-4 ${props.params?.styles?.trimEnd()}`}
        id={id ? id : undefined}
      >
        <div className="container container-wide">
          <h1 className="article-title display-1 fw-bold">
            <Text field={props.fields.Title} />
          </h1>
        </div>
        <div className="container container-widest-fluid">
          <NextImage
            field={props.fields.Thumbnail}
            className="article-img img-fluid"
            width={1650}
            height={750}
          />
        </div>
        <div className="container">
          <div className="article-content">
            <div className="row">
              <div className="col-12 col-lg-6 mx-auto">
                <p className="article-excerpt fs-5">
                  <Text field={props.fields.Excerpt} />
                </p>
                <div className="article-content-body rich-text mt-5">
                  <RichText field={props.fields.Content} />
                </div>
                <div className="row article-meta-row">
                  <Placeholder name="article-meta" rendering={props.rendering} />
                </div>
              </div>
            </div>
          </div>
          <div className="row mt-5">
            <Placeholder name="background-page-content" rendering={props.rendering} />
          </div>
        </div>
        <div className="row">
          <Placeholder name="page-content" rendering={props.rendering} />
        </div>
      </div>
    </>
  );
};
