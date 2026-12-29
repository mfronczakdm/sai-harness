'use client';

import { JSX, ReactNode, useState } from 'react';
import {
  Field,
  ImageField,
  RichTextField,
  Text,
  RichText,
  useSitecore,
  Link,
  LinkField,
  Placeholder,
  NextImage,
} from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';
import { SearchMessage, telHref, useChosenLocation, useLocationSearch } from 'lib/rr-location';
import { IconAccent } from 'components/non-sitecore/IconAccent';
import { DottedAccent } from 'components/non-sitecore/DottedAccent';

interface Fields {
  Tagline: Field<string>;
  Title: Field<string>;
  Text: RichTextField;
  Image: ImageField;
  Cta1: LinkField;
  Cta2: LinkField;
  Icon: ImageField;
}

export type HeroBannerProps = ComponentProps & {
  params: { [key: string]: string };
  fields: Fields;
};

export const Default = (props: HeroBannerProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div className={`component hero-banner ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container container-wide">
        <div className="hero-row">
          <div className="content-column">
            <h6 className="eyebrow-accent">
              <Text field={props.fields.Tagline} />
            </h6>
            <h1 className="display-2 fw-bold">
              <Text field={props.fields.Title} />
            </h1>

            <div className="rich-content mb-4">
              <RichText field={props.fields.Text} />
            </div>
            <div className="btn-array pt-3 pb-4">
              {(isPageEditing || props.fields?.Cta1?.value?.href) && (
                <Link field={props.fields.Cta1} className="button button-main" />
              )}
              {(isPageEditing || props.fields?.Cta2?.value?.href) && (
                <Link field={props.fields.Cta2} className="button button-simple mx-4" />
              )}
            </div>
            <div className="row mt-2">
              <Placeholder name="hero-banner" rendering={props.rendering} />
            </div>
            <IconAccent image={props.fields.Icon} />
          </div>
          <div className="img-column">
            <div className="img-wrapper">
              <DottedAccent className="dotted-accent-top" />
              <NextImage
                field={props.fields.Image}
                className="img-fluid"
                width={700}
                height={700}
              />
              <DottedAccent className="dotted-accent-bottom" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Roto-Rooter variants ---------------- */

type RRFields = Partial<Fields> & {
  QuickOrderLink?: LinkField;
  QuickOrderText?: Field<string>;
  QuickOrderTitle?: Field<string>;
  /** HeroBannerRotoRooter (derived template): a video (embed URL) that plays over the Image as its poster. */
  Video?: LinkField;
};
type RRProps = ComponentProps & { params: { [key: string]: string }; fields: RRFields };

const has = (f?: { value?: unknown }): boolean => !!f?.value;
const hasLink = (l?: LinkField): boolean => !!l?.value?.href || !!l?.value?.text;

const Chevron = ({ size = 18 }: { size?: number }): JSX.Element => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
    <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3" />
  </svg>
);

const CalendarIcon = (): JSX.Element => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
    <rect x="3.5" y="5" width="17" height="15.5" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
    <path d="M8 3v4M16 3v4M8.5 13.5l2.5 2.5 4.5-5" fill="none" stroke="currentColor" strokeWidth="2" />
  </svg>
);

const Stars = (): JSX.Element => (
  <span className="rr-hero__stars" aria-hidden="true">
    {[0, 1, 2, 3, 4].map((i) => (
      <svg key={i} viewBox="0 0 24 24" width="22" height="22" focusable="false">
        <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill="#f2b705" />
      </svg>
    ))}
  </span>
);

const DollarBadge = (): JSX.Element => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" className="rr-hero__save-icon">
    <path
      d="M12 1.5l2.2 1.6 2.7-.2 1 2.5 2.4 1.3-.4 2.7 1.6 2.2-1.6 2.2.4 2.7-2.4 1.3-1 2.5-2.7-.2L12 22.5l-2.2-1.6-2.7.2-1-2.5-2.4-1.3.4-2.7L2.5 12l1.6-2.2-.4-2.7 2.4-1.3 1-2.5 2.7.2z"
      fill="currentColor"
    />
    <text x="12" y="16.5" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">$</text>
  </svg>
);

/** The phone CTA: the link text is the number, shown large. */
const PhoneLink = ({ link, isEditing }: { link?: LinkField; isEditing: boolean }): JSX.Element | null =>
  hasLink(link) || isEditing ? <Link field={link ?? { value: {} }} className="rr-hero__phone" /> : null;

const Shell = ({
  props,
  look,
  children,
}: {
  props: RRProps;
  look: string;
  children: ReactNode;
}): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  return (
    <div
      className={`component hero-banner rr-hero rr-hero--${look} ${props.params?.styles || ''}`.trim()}
      id={id ? id : undefined}
    >
      {children}
    </div>
  );
};

/* RotoRooterHome: van photo left on the lilac band; title, red tagline, big phone, local plumber finder (QuickOrder fields). */
export const RotoRooterHome = (props: RRProps): JSX.Element => {
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const f = props.fields ?? {};
  const action = f.QuickOrderLink?.value?.href || '#';
  // the visitor's chosen location (lib/rr-location): city title, local phone and Schedule Online replace the finder
  const chosen = useChosenLocation();
  const loc = isEditing ? null : chosen;
  const { state, search } = useLocationSearch();
  return (
    <Shell props={props} look={loc ? 'home rr-hero--chosen' : 'home'}>
      <div className="container rr-hero__row">
        <div className="rr-hero__media">
          <NextImage field={f.Image} className="rr-hero__img" width={655} height={444} priority />
        </div>
        <div className="rr-hero__content">
          <h1 className="rr-hero__title">{loc?.heroTitle ? loc.heroTitle : <Text field={f.Title} />}</h1>
          {(has(f.Tagline) || isEditing) && (
            <p className="rr-hero__tagline">
              <Text field={f.Tagline} />
            </p>
          )}
          {loc?.phone ? (
            <a className="rr-hero__phone" href={telHref(loc.phone)}>
              {loc.phone}
            </a>
          ) : (
            <PhoneLink link={f.Cta1} isEditing={isEditing} />
          )}
          {(has(f.Text) || isEditing) && <RichText field={f.Text} className="rr-hero__text" />}
          {loc?.booking?.href && (
            <div className="rr-hero__actions">
              <a href={loc.booking.href} className="rr-btn rr-btn--navy rr-hero__schedule">
                {loc.booking.text}
                <CalendarIcon />
              </a>
            </div>
          )}
          {!loc && (has(f.QuickOrderTitle) || isEditing) && (
            <form
              className="rr-hero__finder"
              action={action}
              method="get"
              onSubmit={(e) => {
                e.preventDefault();
                if (isEditing) return;
                search(String(new FormData(e.currentTarget).get('q') || ''));
              }}
            >
              <label className="rr-hero__finder-label" htmlFor={`${props.params?.RenderingIdentifier || 'hero'}-zip`}>
                <Text field={f.QuickOrderTitle} />
              </label>
              <div className="rr-hero__finder-row">
                <input
                  id={`${props.params?.RenderingIdentifier || 'hero'}-zip`}
                  name="q"
                  type="text"
                  placeholder={f.QuickOrderText?.value || ''}
                  aria-label={f.QuickOrderText?.value || 'ZIP'}
                />
                <button
                  type="submit"
                  aria-label={f.QuickOrderLink?.value?.text || 'Find'}
                  disabled={state.status === 'searching'}
                >
                  <Chevron size={22} />
                </button>
              </div>
              <SearchMessage state={state} />
              {isEditing && (
                <div className="rr-hero__edit-fields">
                  <Text field={f.QuickOrderText} />
                  <Link field={f.QuickOrderLink ?? { value: {} }} />
                </div>
              )}
            </form>
          )}
          {(hasLink(f.Cta2) || isEditing) && (
            <div className="rr-hero__actions">
              <Link field={f.Cta2 ?? { value: {} }} className="rr-btn" />
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
};

/* RotoRooterLocal: the location page hero; tagline red, phone large, navy Schedule button with calendar icon, rating with stars. */
export const RotoRooterLocal = (props: RRProps): JSX.Element => {
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const f = props.fields ?? {};
  return (
    <Shell props={props} look="local">
      <div className="rr-hero__row rr-hero__row--bleed">
        <div className="rr-hero__media">
          <NextImage field={f.Image} className="rr-hero__img" width={1240} height={503} priority />
        </div>
        <div className="rr-hero__content">
          <h1 className="rr-hero__title">
            <Text field={f.Title} />
          </h1>
          {(has(f.Tagline) || isEditing) && (
            <p className="rr-hero__tagline">
              <Text field={f.Tagline} />
            </p>
          )}
          <PhoneLink link={f.Cta1} isEditing={isEditing} />
          <div className="rr-hero__actions">
            {(hasLink(f.Cta2) || isEditing) && (
              <Link field={f.Cta2 ?? { value: {} }} className="rr-btn rr-btn--navy rr-hero__schedule">
                {f.Cta2?.value?.text}
                <CalendarIcon />
              </Link>
            )}
            {(has(f.Text) || isEditing) && (
              <div className="rr-hero__rating">
                <RichText field={f.Text} className="rr-hero__rating-text" />
                <Stars />
              </div>
            )}
          </div>
        </div>
      </div>
    </Shell>
  );
};

const PlayIcon = (): JSX.Element => (
  <svg viewBox="0 0 80 80" width="76" height="76" aria-hidden="true" focusable="false">
    <circle cx="40" cy="40" r="36" fill="none" stroke="#fff" strokeWidth="5" />
    <path d="M32 25l24 15-24 15z" fill="#fff" />
  </svg>
);

const ServiceHeroBody = ({ props }: { props: RRProps }): JSX.Element => {
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const f = props.fields ?? {};
  const [playing, setPlaying] = useState(false);
  const videoUrl = f.Video?.value?.href || '';
  return (
    <div className="container rr-hero__row">
      <div className="rr-hero__content">
        <h1 className="rr-hero__title">
          <Text field={f.Title} />
        </h1>
        {(has(f.Text) || isEditing) && <RichText field={f.Text} className="rr-hero__text" />}
        <div className="rr-hero__actions">
          {(hasLink(f.Cta1) || isEditing) && <Link field={f.Cta1 ?? { value: {} }} className="rr-btn" />}
          {(has(f.QuickOrderTitle) || isEditing) && (
            <div className="rr-hero__save">
              <p className="rr-hero__save-title">
                <DollarBadge />
                <Text field={f.QuickOrderTitle} />
              </p>
              <p className="rr-hero__save-text">
                <Text field={f.QuickOrderText} />{' '}
                {(hasLink(f.QuickOrderLink) || isEditing) && <Link field={f.QuickOrderLink ?? { value: {} }} className="btn-link" />}
              </p>
            </div>
          )}
        </div>
      </div>
      <div className="rr-hero__media rr-hero__media--card">
        {playing && videoUrl ? (
          <div className="rr-hero__video">
            <iframe
              src={`${videoUrl}${videoUrl.includes('?') ? '&' : '?'}autoplay=1`}
              title={f.Title?.value || 'Video'}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <>
            <NextImage field={f.Image} className="rr-hero__img" width={1008} height={448} priority />
            {videoUrl && !isEditing && (
              <button type="button" className="rr-hero__play" onClick={() => setPlaying(true)} aria-label={`Play video: ${f.Title?.value || ''}`}>
                <PlayIcon />
              </button>
            )}
          </>
        )}
        {isEditing && <Link field={f.Video ?? { value: {} }} className="rr-hero__video-edit" />}
        {(hasLink(f.Cta2) || isEditing) && (
          <div className="rr-hero__bar">
            <Link field={f.Cta2 ?? { value: {} }}>
              {f.Cta2?.value?.text}
              <Chevron />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

/* RotoRooterServiceHero: service page hero; text left with red button and "Save money" coupon note, rounded photo right with a red bar link. */
export const RotoRooterServiceHero = (props: RRProps): JSX.Element => (
  <Shell props={props} look="service">
    <ServiceHeroBody props={props} />
  </Shell>
);

/* RotoRooter: the client's base hero look (same structure as the service hero). */
export const RotoRooter = (props: RRProps): JSX.Element => (
  <Shell props={props} look="service">
    <ServiceHeroBody props={props} />
  </Shell>
);
