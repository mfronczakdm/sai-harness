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

/* Hale promo: optional eyebrow (brand), heading, subtitle, text and two buttons beside a photo */
const HalePromoView = ({
  props,
  look,
}: {
  props: PromoCtaProps;
  look: 'default' | 'image-left' | 'hero';
}): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const f = props.fields;
  const hero = look === 'hero';
  const content = (
    <div className="hale-promo-content">
      {(isPageEditing || f?.Eyebrow?.value) &&
        (hero ? (
          <p className="hale-eyebrow">
            <Text field={f?.Eyebrow} />
          </p>
        ) : (
          // beside a photo the live bands show the brand as a small heading above the title
          <h3 className="hale-kicker">
            <Text field={f?.Eyebrow} />
          </h3>
        ))}
      {(isPageEditing || f?.Title?.value) && (
        <h2 className="hale-promo-title">
          <Text field={f?.Title} />
        </h2>
      )}
      {(isPageEditing || f?.Subtitle?.value) && (
        <p className="hale-promo-subtitle">
          <Text field={f?.Subtitle} />
        </p>
      )}
      {(isPageEditing || f?.Text?.value) && (
        <RichText field={f?.Text} className="hale-promo-text" />
      )}
      {(isPageEditing || f?.Link?.value?.href || f?.Link2?.value?.href) && (
        <div className="hale-promo-buttons">
          {(isPageEditing || f?.Link?.value?.href) && (
            <Link
              field={f?.Link}
              className={`hale-btn ${hero ? 'hale-btn-light' : 'hale-btn-dark'}`}
            />
          )}
          {(isPageEditing || f?.Link2?.value?.href) && (
            <Link
              field={f?.Link2}
              className={`hale-btn ${hero ? 'hale-btn-outline-light' : 'hale-btn-outline-dark'}`}
            />
          )}
        </div>
      )}
    </div>
  );

  return (
    <div
      className={`component promo-cta variant-hale variant-hale-${look} ${props.params?.styles || ''}`}
      id={id ? id : undefined}
    >
      {hero ? (
        <div
          className="hale-promo-hero"
          style={
            !isPageEditing && f?.Image?.value?.src
              ? { backgroundImage: `url("${f.Image.value.src}")` }
              : undefined
          }
        >
          {isPageEditing && (
            <div className="hale-promo-hero-media">
              <NextImage field={f?.Image} width={1920} height={938} />
            </div>
          )}
          <div className="hale-promo-hero-inner">{content}</div>
        </div>
      ) : (
        <div className="hale-promo-row">
          {content}
          <div className="hale-promo-media">
            {(isPageEditing || f?.Image?.value?.src) && (
              <NextImage field={f?.Image} width={1266} height={844} />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/* Hale variant: text and buttons left, photo right (Structural product bands) */
export const Hale = (props: PromoCtaProps): JSX.Element => (
  <HalePromoView props={props} look="default" />
);

/* HaleHero variant: full-bleed photo hero, eyebrow + heading + text + white button bottom-left (Fire & Rescue, Wildland) */
export const HaleHero = (props: PromoCtaProps): JSX.Element => (
  <HalePromoView props={props} look="hero" />
);

/* HaleImageLeft variant: photo left, text and buttons right */
export const HaleImageLeft = (props: PromoCtaProps): JSX.Element => (
  <HalePromoView props={props} look="image-left" />
);
