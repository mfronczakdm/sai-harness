'use client';

import { JSX } from 'react';
import { Field, Text, Link, LinkField, useSitecore } from '@sitecore-content-sdk/nextjs';
import Head from 'next/head';

interface Fields {
  Eyebrow: Field<string>;
  Heading: Field<string>;
  Text: Field<string>;
  Link: LinkField;
  /* idex: only on the derived HeadingCtaIdex template (home hero background video) */
  Video?: LinkField;
}

export type HeadingCtaProps = {
  params: { [key: string]: string };
  fields: Fields;
};

export const Default = (props: HeadingCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div className={`component heading-cta ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        <div className="row gx-5">
          <div className="col">
            <div className="heading-content-wrapper">
              <h6 className="eyebrow-accent">
                <Text field={props.fields?.Eyebrow} />
              </h6>
              <h2 className="display-4 fw-bold">
                <Text field={props.fields?.Heading} />
              </h2>
              <p>
                <Text field={props.fields?.Text} />
              </p>
            </div>
          </div>
          <div className="col-12 pt-lg-5 col-lg-auto">
            {(isPageEditing || props.fields?.Link?.value?.href) && (
              <Link field={props.fields.Link} className="button button-main" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const Compact = (props: HeadingCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div className={`component heading-cta compact ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        <div className="row">
          <div className="col">
            <div className="heading-content-wrapper">
              <h6 className="eyebrow-accent">
                <Text field={props.fields?.Eyebrow} />
              </h6>
              <h2 className="display-6 fw-bold">
                <Text field={props.fields?.Heading} />
              </h2>
              <p>
                <Text field={props.fields?.Text} />
              </p>
            </div>
            {(isPageEditing || props.fields?.Link?.value?.href) && (
              <Link field={props.fields.Link} className="button button-main" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const PageHeading = (props: HeadingCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <>
      <Head>
        <meta property="og:description" content={props.fields?.Text.value} />
        <meta property="og:name" content={props.fields?.Heading?.value} />
        <meta property="og:title" content={props.fields?.Heading?.value} />
        <meta property="og:type" content="page" />
      </Head>
      <div className={`component heading-cta ${sxaStyles}`} id={id ? id : undefined}>
        <div className="container container-wide">
          <div className="row gx-5">
            <div className="col">
              <div className="heading-content-wrapper">
                <h6 className="eyebrow-accent">
                  <Text field={props.fields?.Eyebrow} />
                </h6>
                <h1 className="display-1 fw-bold">
                  <Text field={props.fields?.Heading} />
                </h1>
                <p>
                  <Text field={props.fields?.Text} />
                </p>
              </div>
            </div>
            <div className="col-12 pt-lg-5 col-lg-auto">
              {(isPageEditing || props.fields?.Link?.value?.href) && (
                <Link field={props.fields.Link} className="button button-main" />
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export const Centered = (props: HeadingCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div className={`component heading-cta ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        <div className="heading-content-wrapper mx-auto text-center">
          <h6 className="eyebrow-accent">
            <Text field={props.fields?.Eyebrow} />
          </h6>
          <h2 className="display-4 fw-bold">
            <Text field={props.fields?.Heading} />
          </h2>
          <p>
            <Text field={props.fields?.Text} />
          </p>
          {(isPageEditing || props.fields?.Link?.value?.href) && (
            <Link field={props.fields.Link} className="button button-main" />
          )}
        </div>
      </div>
    </div>
  );
};

/* Idex variants: one shared renderer, one look per measured band shape (idex demo, variant-specs.yaml) */
type IdexLook = 'cta' | 'home-hero' | 'banner' | 'strip';

/* Decorative, muted looping background video behind the hero copy: a Vimeo link plays in Vimeo's background mode
   (autoplay, muted, loop, no controls); a direct file link (.mp4/.webm) plays in a <video>. */
const IdexBackgroundVideo = ({ href }: { href: string }): JSX.Element | null => {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  const isVimeo = /(^|\.)vimeo\.com$/i.test(url.hostname);
  if (isVimeo) {
    ['background', 'autoplay', 'muted', 'loop', 'dnt'].forEach((k) => url.searchParams.set(k, '1'));
  }
  return (
    <div className="idex-hcta-video" aria-hidden="true">
      {isVimeo ? (
        <iframe
          src={url.toString()}
          title="Background video"
          allow="autoplay; fullscreen; picture-in-picture"
          tabIndex={-1}
        />
      ) : (
        <video src={href} autoPlay muted loop playsInline />
      )}
    </div>
  );
};

const IdexHeadingCta = ({ props, look }: { props: HeadingCtaProps; look: IdexLook }): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;
  const f = props.fields;
  const showEyebrow = look !== 'strip' && look !== 'banner' && (isPageEditing || !!f?.Eyebrow?.value);
  const showText = (look === 'home-hero' || look === 'cta') && (isPageEditing || !!f?.Text?.value);
  const showLink = look !== 'strip' && (isPageEditing || !!f?.Link?.value?.href);
  const HeadingTag = look === 'home-hero' ? 'h1' : look === 'banner' ? 'p' : 'h2';
  const videoHref = look === 'home-hero' ? f?.Video?.value?.href : undefined;

  return (
    <div
      className={`component heading-cta variant-idex variant-idex-${look}${videoHref ? ' has-video' : ''} ${sxaStyles}`}
      id={id ? id : undefined}
    >
      {videoHref && <IdexBackgroundVideo href={videoHref} />}
      {look === 'home-hero' && isPageEditing && f?.Video && (
        <div className="idex-bg-editor">
          <Link field={f.Video} />
        </div>
      )}
      <div className="idex-hcta-inner">
        <div className="idex-hcta-copy">
          {showEyebrow && (
            <p className="idex-hcta-eyebrow">
              <Text field={f?.Eyebrow} />
            </p>
          )}
          {(isPageEditing || f?.Heading?.value) && (
            <Text field={f?.Heading} tag={HeadingTag} className="idex-hcta-heading" />
          )}
          {showText && (
            <p className="idex-hcta-text">
              <Text field={f?.Text} />
            </p>
          )}
        </div>
        {showLink && (
          <Link
            field={f.Link}
            className={look === 'home-hero' ? 'idex-button idex-button-yellow' : 'idex-text-link idex-text-button'}
          />
        )}
      </div>
    </div>
  );
};

/* Idex variant: centred heading and link in the brand-blue band */
export const Idex = (props: HeadingCtaProps): JSX.Element => <IdexHeadingCta props={props} look="cta" />;

/* Idex variant: centred heading over a yellow text link, brand-blue band (careers closing band) */
export const IdexCta = (props: HeadingCtaProps): JSX.Element => <IdexHeadingCta props={props} look="cta" />;

/* Idex variant: home hero, 60px heavy heading, italic intro, yellow button on a slate-blue gradient */
export const IdexHomeHero = (props: HeadingCtaProps): JSX.Element => (
  <IdexHeadingCta props={props} look="home-hero" />
);

/* Idex variant: one-row brand-blue strip, label left and yellow uppercase link right */
export const IdexBanner = (props: HeadingCtaProps): JSX.Element => (
  <IdexHeadingCta props={props} look="banner" />
);

/* Idex variant: centred section title in a brand-blue strip */
export const IdexStrip = (props: HeadingCtaProps): JSX.Element => (
  <IdexHeadingCta props={props} look="strip" />
);
