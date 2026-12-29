'use client';

import { JSX, useState } from 'react';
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

/* ---------------- Roto-Rooter variants ---------------- */

/** PromoCtaRotoRooter (derived template) adds Video (General Link) and VideoCaption. */
type RRPromoFields = Partial<Fields> & { Video?: LinkField; VideoCaption?: Field<string> };
type RRPromoProps = ComponentProps & { params: { [key: string]: string }; fields: RRPromoFields };

const hasVal = (f?: { value?: unknown }): boolean => !!f?.value;
const hasLink = (l?: LinkField): boolean => !!l?.value?.href || !!l?.value?.text;
const emptyLink: LinkField = { value: {} };

const rrClass = (props: RRPromoProps, look: string): string =>
  `component promo-cta rr-promo rr-promo--${look} ${props.params?.styles || ''}`.trim();

const PromoText = ({ f, isEditing, buttonClass }: { f: RRPromoFields; isEditing: boolean; buttonClass?: string }): JSX.Element => (
  <div className="rr-promo__content">
    {(hasVal(f.Eyebrow) || isEditing) && (
      <p className="rr-promo__eyebrow">
        <Text field={f.Eyebrow} />
      </p>
    )}
    <h2 className="rr-promo__title">
      <Text field={f.Title} />
    </h2>
    {(hasVal(f.Subtitle) || isEditing) && (
      <p className="rr-promo__subtitle">
        <Text field={f.Subtitle} />
      </p>
    )}
    {(hasVal(f.Text) || isEditing) && <RichText field={f.Text} className="rr-promo__text" />}
    {buttonClass && (hasLink(f.Link) || hasLink(f.Link2) || isEditing) && (
      <div className="rr-promo__actions">
        {(hasLink(f.Link) || isEditing) && <Link field={f.Link ?? emptyLink} className={buttonClass} />}
        {(hasLink(f.Link2) || isEditing) && <Link field={f.Link2 ?? emptyLink} className="rr-btn rr-btn--outline" />}
      </div>
    )}
  </div>
);

/* RotoRooterFaq: lilac band; big navy heading, short text, navy button left; cut-out photo right, flush with the band bottom. */
export const RotoRooterFaq = (props: RRPromoProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const f = props.fields ?? {};
  return (
    <div className={rrClass(props, 'faq')} id={id ? id : undefined}>
      <div className="container rr-promo__row">
        <PromoText f={f} isEditing={isEditing} buttonClass="rr-btn rr-btn--navy" />
        <div className="rr-promo__media">
          <NextImage field={f.Image} className="rr-promo__img" width={620} height={360} />
        </div>
      </div>
    </div>
  );
};

/* RotoRooterImageLeft: white band; rounded photo and text side by side. Consecutive sections alternate the photo side (CSS). */
export const RotoRooterImageLeft = (props: RRPromoProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const f = props.fields ?? {};
  return (
    <div className={rrClass(props, 'split')} id={id ? id : undefined}>
      <div className="container rr-promo__row">
        <div className="rr-promo__media">
          <NextImage field={f.Image} className="rr-promo__img" width={491} height={291} />
        </div>
        <PromoText f={f} isEditing={isEditing} buttonClass="rr-btn" />
      </div>
    </div>
  );
};

const PlayIcon = (): JSX.Element => (
  <svg viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" focusable="false">
    <circle cx="48" cy="48" r="42" fill="rgba(0,0,0,0.15)" stroke="#fff" strokeWidth="8" />
    <path d="M39 30l28 18-28 18z" fill="#fff" />
  </svg>
);

const Waves = (): JSX.Element => (
  <svg className="rr-promo__waves" viewBox="0 0 80 240" width="80" height="240" aria-hidden="true" focusable="false">
    {[40, 110, 180].map((y) => (
      <path key={y} d={`M4 ${y + 30} Q40 ${y - 20} 76 ${y + 30}`} fill="none" stroke="currentColor" strokeWidth="14" strokeLinecap="round" />
    ))}
  </svg>
);

/* RotoRooterNavyVideo: navy band; poster with a drawn play button (plays the Video link inline) and caption left, white text right. */
export const RotoRooterNavyVideo = (props: RRPromoProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const [playing, setPlaying] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const f = props.fields ?? {};
  const videoUrl = f.Video?.value?.href || '';
  // a text with a list is shown clamped with a "Read More" toggle (drawn in code, no field), as on the live band
  const clamp = !isEditing && !expanded && /<ul|<ol/i.test(String(f.Text?.value ?? ''));
  return (
    <div className={`${rrClass(props, 'navyvideo')}${clamp ? ' rr-promo--clamped' : ''}`} id={id ? id : undefined}>
      <Waves />
      <div className="container rr-promo__row">
        <div className="rr-promo__video">
          <div className="rr-promo__frame">
            {playing && videoUrl ? (
              <iframe
                src={videoUrl}
                title={f.VideoCaption?.value || f.Title?.value || 'Video'}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <>
                <NextImage field={f.Image} className="rr-promo__img" width={853} height={480} />
                {videoUrl && !isEditing && (
                  <button type="button" className="rr-promo__play" onClick={() => setPlaying(true)} aria-label={`Play: ${f.VideoCaption?.value || f.Title?.value || 'video'}`}>
                    <PlayIcon />
                  </button>
                )}
              </>
            )}
          </div>
          {(hasVal(f.VideoCaption) || isEditing) && (
            <p className="rr-promo__caption">
              <Text field={f.VideoCaption} />
            </p>
          )}
          {isEditing && <Link field={f.Video ?? emptyLink} className="rr-promo__edit-link" />}
        </div>
        <div className="rr-promo__col">
          <PromoText f={f} isEditing={isEditing} buttonClass="rr-btn" />
          {clamp && (
            <a
              href={`#${id || ''}`}
              className="rr-promo__more"
              onClick={(e) => {
                e.preventDefault();
                setExpanded(true);
              }}
            >
              Read More
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

/* RotoRooterNavySplit: navy band; white heading, text (subheadings and checklists) and a red button left, product photo right. */
export const RotoRooterNavySplit = (props: RRPromoProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const f = props.fields ?? {};
  return (
    <div className={rrClass(props, 'navysplit')} id={id ? id : undefined}>
      <div className="container rr-promo__row">
        <PromoText f={f} isEditing={isEditing} buttonClass="rr-btn" />
        <div className="rr-promo__media">
          <NextImage field={f.Image} className="rr-promo__img" width={620} height={520} />
        </div>
      </div>
    </div>
  );
};

/* RotoRooterText: white band, no picture; heading, text and an optional button. */
export const RotoRooterText = (props: RRPromoProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const f = props.fields ?? {};
  return (
    <div className={rrClass(props, 'textonly')} id={id ? id : undefined}>
      <div className="container">
        <PromoText f={f} isEditing={isEditing} buttonClass="rr-btn" />
      </div>
    </div>
  );
};

/* RotoRooter: the client's base Promo CTA look (rounded photo beside text). */
export const RotoRooter = (props: RRPromoProps): JSX.Element => <RotoRooterImageLeft {...props} />;
