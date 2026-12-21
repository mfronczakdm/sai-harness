'use client';

import { JSX } from 'react';
import { Field, Text, RichText, Link, LinkField, useSitecore } from '@sitecore-content-sdk/nextjs';
import Head from 'next/head';
import { usePathname } from 'next/navigation';
import { useChosenLocation } from 'lib/rr-location';

interface Fields {
  Eyebrow: Field<string>;
  Heading: Field<string>;
  Text: Field<string>;
  Link: LinkField;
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

/* ---------------- Roto-Rooter variants ---------------- */

const hasVal = (f?: { value?: unknown }): boolean => !!f?.value;
const hasLink = (l?: LinkField): boolean => !!l?.value?.href || !!l?.value?.text;
const emptyLink: LinkField = { value: {} };

const RRChevron = (): JSX.Element => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false" className="rr-hcta__chevron">
    <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3" />
  </svg>
);

const rrClass = (props: HeadingCtaProps, look: string): string =>
  `component heading-cta rr-hcta rr-hcta--${look} ${props.params?.styles || ''}`.trim();

/* RotoRooter: plain heading on white (navy uppercase), body text, link as an inline text link. */
export const RotoRooter = (props: HeadingCtaProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const f = props.fields ?? ({} as Fields);
  const rich = (f as Fields & { RichText?: Field<string> }).RichText;
  return (
    <div className={rrClass(props, 'plain')} id={id ? id : undefined}>
      <div className="container">
        {(hasVal(f.Eyebrow) || isEditing) && (
          <p className="rr-hcta__eyebrow">
            <Text field={f.Eyebrow} />
          </p>
        )}
        <h2 className="rr-hcta__heading">
          <Text field={f.Heading} />
        </h2>
        {/* RichText: formatted body with inline links, only on the derived HeadingCtaRotoRooter template (R22 extend); Text otherwise */}
        {rich?.value || (isEditing && rich) ? (
          <RichText field={rich} className="rr-hcta__text rr-hcta__rich" />
        ) : (
          (hasVal(f.Text) || isEditing) && (
            <p className="rr-hcta__text">
              <Text field={f.Text} />
            </p>
          )
        )}
        {(hasLink(f.Link) || isEditing) && (
          <p className="rr-hcta__text">
            <Link field={f.Link ?? emptyLink} className="rr-text-link" />
          </p>
        )}
      </div>
    </div>
  );
};

/* RotoRooterRedBar: a slim full-width red bar; the link text is the message, with a chevron. */
export const RotoRooterRedBar = (props: HeadingCtaProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const f = props.fields ?? ({} as Fields);
  // on the homepage, the visitor's chosen location (lib/rr-location) shows its own promo line (HomePromoLink)
  const chosen = useChosenLocation();
  const pathname = usePathname() || '';
  const isHome = /^\/([a-z]{2}(-[a-z]{2})?)?\/?$/i.test(pathname);
  const promo = !isEditing && isHome ? chosen?.promo : undefined;
  return (
    <div className={rrClass(props, 'redbar')} id={id ? id : undefined}>
      <div className="container">
        {promo?.href ? (
          <a href={promo.href} className="rr-redbar-link">
            {promo.text}
            <RRChevron />
          </a>
        ) : hasLink(f.Link) && !isEditing ? (
          <Link field={f.Link} className="rr-redbar-link">
            {f.Link.value.text || f.Heading?.value}
            <RRChevron />
          </Link>
        ) : (
          <div className="rr-hcta__bar">
            <Text field={f.Heading} />
            {isEditing && <Link field={f.Link ?? emptyLink} className="rr-hcta__edit-link" />}
          </div>
        )}
      </div>
    </div>
  );
};

/** Navy band: heading | text | red button, in one row. */
const NavyRow = ({ props, look }: { props: HeadingCtaProps; look: string }): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const f = props.fields ?? ({} as Fields);
  return (
    <div className={rrClass(props, look)} id={id ? id : undefined}>
      <div className="container rr-hcta__row">
        {look === 'strip' && (hasVal(f.Eyebrow) || isEditing) && (
          <p className="rr-hcta__badge">
            {/* drawn starburst (decoration): the shape comes from the CSS clip-path */}
            <svg className="rr-hcta__burst" viewBox="0 0 110 110" width="110" height="110" aria-hidden="true" focusable="false">
              <rect width="110" height="110" fill="currentColor" />
            </svg>
            <Text field={f.Eyebrow} />
          </p>
        )}
        {look === 'navyband' || look === 'strip' ? (
          // the live navy band and coupon strip set their line as a styled text line, not a heading
          <p className="rr-hcta__heading">
            <Text field={f.Heading} />
          </p>
        ) : (
          <h2 className="rr-hcta__heading">
            <Text field={f.Heading} />
          </h2>
        )}
        {(hasVal(f.Text) || isEditing) && (
          <p className="rr-hcta__text">
            <Text field={f.Text} />
          </p>
        )}
        {(hasLink(f.Link) || isEditing) && (
          <div className="rr-hcta__action">
            {/* red button, unless the editor gave the link a style class in the link dialog (e.g. rr-light-link: a plain white text link) */}
            <Link field={f.Link ?? emptyLink} className={f.Link?.value?.class || 'rr-btn'} />
          </div>
        )}
      </div>
    </div>
  );
};

/* RotoRooterNavyBand: navy band with a lighter underline; heading left, text, red button right. */
export const RotoRooterNavyBand = (props: HeadingCtaProps): JSX.Element => <NavyRow props={props} look="navyband" />;

/* RotoRooterNavyStrip: navy coupon strip; red starburst badge with the eyebrow, offer text, red button. */
export const RotoRooterNavyStrip = (props: HeadingCtaProps): JSX.Element => <NavyRow props={props} look="strip" />;

/* RotoRooterInline: navy-to-dark gradient band; large white heading, short text, red button, all in one row. */
export const RotoRooterInline = (props: HeadingCtaProps): JSX.Element => <NavyRow props={props} look="inline" />;
