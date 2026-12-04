'use client';

import { JSX } from 'react';
import {
  Field,
  ImageField,
  RichTextField,
  Text,
  RichText,
  Link,
  LinkField,
  useSitecore,
  Placeholder,
  NextImage,
} from '@sitecore-content-sdk/nextjs';
import useVisibility from 'src/hooks/useVisibility';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import { ComponentProps } from 'lib/component-props';
import { DottedAccent } from 'components/non-sitecore/DottedAccent';

interface Fields {
  Eyebrow: Field<string>;
  Title: Field<string>;
  Subtitle: Field<string>;
  Text: RichTextField;
  Image: ImageField;
  Link: LinkField;
  Link2: LinkField;
}

export type PromoCtaProps = ComponentProps & {
  params: { [key: string]: string };
  fields: Fields;
};

export const Default = (props: PromoCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const [isVisible, domRef] = useVisibility();
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div className={`component promo-cta ${sxaStyles}`} id={id ? id : undefined} ref={domRef}>
      <div className="container">
        <div className="row row-gap-4 main-content align-items-center">
          <div className="col-lg-5 text-center text-lg-start">
            <h6 className="eyebrow-accent">
              <Text field={props.fields.Eyebrow} />
            </h6>
            <h1 className="display-6 fw-bold mb-3">
              <Text field={props.fields.Title} />
            </h1>
            <div className="promo-cta-text">
              <p className="fs-5">
                <Text field={props.fields.Subtitle} />
              </p>

              <RichText field={props.fields.Text} className="text-content" />

              <div className="row mt-2">
                <Placeholder name="promo-cta" rendering={props.rendering} />
              </div>

              {(isPageEditing || props.fields?.Link?.value?.href) && (
                <Link field={props.fields.Link} className="button button-main mt-3 me-4" />
              )}
              {(isPageEditing || props.fields?.Link2?.value?.href) && (
                <Link field={props.fields.Link2} className="button button-simple mt-3 " />
              )}
            </div>
          </div>
          <div className="col-md-10 mx-auto col-lg-7 mx-lg-0">
            <div className="image-wrapper">
              <DottedAccent className="dotted-accent-top" />
              <NextImage
                field={props.fields.Image}
                className={`d-block mx-lg-auto img-fluid ${
                  !isPageEditing ? `fade-section ${isVisible ? 'is-visible' : ''}` : ''
                }`}
                width={900}
                height={900}
              />
              <DottedAccent className="dotted-accent-bottom" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const WithPlaceholderColumn = (props: PromoCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const [isVisible, domRef] = useVisibility();
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div
      className={`component promo-cta with-placeholder-column ${sxaStyles}`}
      id={id ? id : undefined}
      ref={domRef}
    >
      <div className="container">
        <div className="row row-gap-4 main-content align-items-center">
          <div className="col-lg-5 text-center text-lg-start">
            <h6 className="eyebrow-accent">
              <Text field={props.fields.Eyebrow} />
            </h6>
            <h1 className="fs-1 fw-bold mb-3">
              <Text field={props.fields.Title} />
            </h1>
            <div className="promo-cta-text">
              <p className="fs-5">
                <Text field={props.fields.Subtitle} />
              </p>

              <RichText field={props.fields.Text} className="text-content" />

              {(isPageEditing || props.fields?.Link?.value?.href) && (
                <Link field={props.fields.Link} className="button button-main mt-3" />
              )}
              {(isPageEditing || props.fields?.Link2?.value?.href) && (
                <Link field={props.fields.Link2} className="button button-simple mt-3 mx-4" />
              )}
            </div>
          </div>

          <div className="col-md-12 mx-auto col-lg-7 mx-lg-0">
            <div className="row align-items-center">
              <div className="promo-cta-placeholder col-12 col-md-9">
                <div className="promo-cta-placeholder-inner">
                  <div className="row">
                    <Placeholder name="promo-cta" rendering={props.rendering} />
                  </div>
                </div>
              </div>

              <div className="image-wrapper d-none d-md-block col-md-8">
                <DottedAccent className="dotted-accent-top" />
                <NextImage
                  field={props.fields.Image}
                  className={`d-block mx-lg-auto img-fluid ${
                    !isPageEditing ? `fade-section ${isVisible ? 'is-visible' : ''}` : ''
                  }`}
                  width={900}
                  height={900}
                />
                <DottedAccent className="dotted-accent-bottom" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const WithBackgroundImage = (props: PromoCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div
      className={`component promo-cta with-background-image ${sxaStyles}]`}
      id={id ? id : undefined}
      style={{
        backgroundImage: `url("${props.fields.Image.value?.src}")`,
      }}
    >
      <div className="container">
        <div className="row justify-content-center main-content">
          <div className="col-12 mx-auto">
            <h1 className="display-3 fw-bold text-center mb-3">
              <Text field={props.fields.Title} />
            </h1>
            <div className="fs-3 text-center">
              <RichText field={props.fields.Text} />

              {(isPageEditing || props.fields?.Link?.value?.href) && (
                <Link field={props.fields.Link} className="button button-main mt-3" />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const idexCrumbLabel = (segment: string): string =>
  decodeURIComponent(segment)
    .split('-')
    .map((w) => (/^(idex|hst|fmt|fsdp)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');

/* Breadcrumb drawn from the page path (Home > ancestors > [optional crumb] > this page); the last crumb is the page's own Title.
   The optional crumb is the hero's Link2 field (an editor-set section landing page, e.g. a section whose title differs from its menu label). */
const IdexBreadcrumb = ({ extra, isEditing }: { extra?: LinkField; isEditing?: boolean }): JSX.Element | null => {
  const pathname = usePathname() || '/';
  const { page } = useSitecore();
  const route = page.layout?.sitecore?.route;
  const ownTitle = (route?.fields?.Title as Field<string> | undefined)?.value || route?.displayName || '';
  const segments = pathname.split('/').filter(Boolean).filter((s, i) => !(i === 0 && /^[a-z]{2}(-[a-z]{2})?$/i.test(s)));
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

/* Idex variant: centred statement over a full-band photo (title, text, yellow uppercase text link) */
export const Idex = (props: PromoCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;
  const f = props.fields;
  const bg = f?.Image?.value?.src;

  return (
    <div
      className={`component promo-cta variant-idex variant-idex-statement ${sxaStyles}`}
      id={id ? id : undefined}
      style={bg ? { backgroundImage: `url("${bg}")` } : undefined}
    >
      {isPageEditing && (
        <div className="idex-bg-editor">
          <NextImage field={f?.Image} width={160} height={90} />
        </div>
      )}
      <div className="idex-statement-inner">
        {(isPageEditing || f?.Title?.value) && <Text field={f?.Title} tag="h2" className="idex-statement-title" />}
        {(isPageEditing || f?.Text?.value) && <RichText field={f?.Text} className="idex-statement-text" />}
        {(isPageEditing || f?.Link?.value?.href) && <Link field={f.Link} className="idex-text-link idex-text-button" />}
      </div>
    </div>
  );
};

/* Idex variant: page hero, breadcrumb, 60px heavy title and intro in two columns over the page photo */
export const IdexPageHero = (props: PromoCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;
  const f = props.fields;

  return (
    <div
      className={`component promo-cta variant-idex variant-idex-page-hero ${sxaStyles}`}
      id={id ? id : undefined}
    >
      {(isPageEditing || f?.Image?.value?.src) && (
        <NextImage field={f?.Image} width={1440} height={590} className="idex-page-hero-bg" priority />
      )}
      <div className="idex-page-hero-inner">
        <IdexBreadcrumb extra={f?.Link2} isEditing={isPageEditing} />
        <Text field={f?.Title} tag="h1" className="idex-page-hero-title" />
        {(isPageEditing || f?.Text?.value) && <RichText field={f?.Text} className="idex-page-hero-text" />}
      </div>
    </div>
  );
};

/* Idex variant: sidebar job card, values badge, uppercase eyebrow, blue title and a blue button with a chevron */
export const IdexJobsBanner = (props: PromoCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;
  const f = props.fields;

  return (
    <div
      className={`component promo-cta variant-idex variant-idex-jobs ${sxaStyles}`}
      id={id ? id : undefined}
    >
      <div className="idex-jobs-card">
        {(isPageEditing || f?.Image?.value?.src) && (
          <NextImage field={f?.Image} width={210} height={220} className="idex-jobs-image" />
        )}
        {(isPageEditing || f?.Eyebrow?.value) && (
          <Text field={f?.Eyebrow} tag="h2" className="idex-jobs-eyebrow" />
        )}
        {(isPageEditing || f?.Title?.value) && <Text field={f?.Title} tag="h3" className="idex-jobs-title" />}
        {(isPageEditing || f?.Link?.value?.href) && (
          <Link field={f.Link} className="idex-jobs-button">
            <span>{f?.Link?.value?.text}</span>
            <svg viewBox="0 0 8 12" width="8" height="12" aria-hidden="true">
              <path d="M1.5 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          </Link>
        )}
      </div>
    </div>
  );
};
