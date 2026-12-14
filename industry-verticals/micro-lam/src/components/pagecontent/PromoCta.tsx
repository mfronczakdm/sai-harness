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

// Micro-LAM photo band: a full-bleed photo behind the content. With a title, a narrow block on the left
// (uppercase Oswald statement, text, outlined button); without one, a centred light Roboto paragraph low in the band.
export const MicroLam = (props: PromoCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;
  const hasTitle = isPageEditing || !!props.fields?.Title?.value;
  // Style choices per placement (rendering parameters, theme names): band colour under the photo, statement colour.
  const styleName = (v?: string) => (v || '').toLowerCase().replace(/[^a-z-]/g, '');
  const band = styleName(props.params?.Background);
  const headingColor = styleName(props.params?.HeadingColor);
  const imageSrc = props.fields?.Image?.value?.src;

  return (
    <div
      className={`component promo-cta variant-micro-lam ${hasTitle ? 'has-title' : 'is-statement'} ${band ? `bg-band-${band}` : ''} ${headingColor ? `heading-${headingColor}` : ''} ${sxaStyles}`}
      id={id ? id : undefined}
      style={imageSrc && !isPageEditing ? { backgroundImage: `url("${imageSrc}")` } : undefined}
    >
      {/* The photo is the band's background (as on the live site); editors change it on the image below. */}
      {isPageEditing && (
        <NextImage field={props.fields?.Image} className="ml-promo-bg" width={1920} height={1000} />
      )}
      <div className="container ml-promo-content">
        <div className="ml-promo-block">
          {(isPageEditing || props.fields?.Eyebrow?.value) && (
            <p className="ml-eyebrow">
              <Text field={props.fields?.Eyebrow} />
            </p>
          )}
          {/* The live band sets its statement as large styled text, not as a heading. */}
          {hasTitle && (
            <p className="ml-promo-title">
              <Text field={props.fields?.Title} />
            </p>
          )}
          {(isPageEditing || props.fields?.Text?.value) && (
            <RichText field={props.fields?.Text} className="ml-promo-text" />
          )}
          {(isPageEditing || props.fields?.Link?.value?.href) && (
            <Link field={props.fields.Link} className="ml-button" />
          )}
        </div>
      </div>
    </div>
  );
};

// Micro-LAM split band: blue band, large uppercase Oswald statement and outlined button left, photo right.
export const MicroLamImageRight = (props: PromoCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div
      className={`component promo-cta variant-micro-lam-image-right ${sxaStyles}`}
      id={id ? id : undefined}
    >
      <div className="container">
        <div className="row row-gap-4 align-items-start">
          <div className="col-lg-7">
            {/* The live band sets its statement as large styled text, not as a heading. */}
            <p className="ml-promo-title">
              <Text field={props.fields?.Title} />
            </p>
            {(isPageEditing || props.fields?.Text?.value) && (
              <RichText field={props.fields?.Text} className="ml-promo-text" />
            )}
          </div>
          <div className="col-lg-5">
            <NextImage field={props.fields?.Image} className="ml-promo-image" width={700} height={700} />
          </div>
        </div>
        {(isPageEditing || props.fields?.Link?.value?.href) && (
          <div className="ml-promo-actions">
            <Link field={props.fields.Link} className="ml-button" />
          </div>
        )}
      </div>
    </div>
  );
};

// The site also holds a 'MicroLamWithBackgroundImage' Variant Definition: the same photo-band layout as MicroLam.
export const MicroLamWithBackgroundImage = (props: PromoCtaProps): JSX.Element => <MicroLam {...props} />;
