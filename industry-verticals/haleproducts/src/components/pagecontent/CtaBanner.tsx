'use client';

import { JSX, useRef, useState } from 'react';
import {
  Field,
  ImageField,
  RichTextField,
  Text,
  RichText,
  Link,
  LinkField,
  useSitecore,
  NextImage,
} from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';
import { DottedAccent } from 'components/non-sitecore/DottedAccent';
import { IconAccent } from 'components/non-sitecore/IconAccent';
import useVisibility from 'src/hooks/useVisibility';

interface Fields {
  Eyebrow: Field<string>;
  Title: Field<string>;
  Text: RichTextField;
  Link: LinkField;
  Image: ImageField;
  Icon: ImageField;
  VideoLink?: LinkField;
}

export type CtaBannerProps = ComponentProps & {
  params: { [key: string]: string };
  fields: Fields;
};

export const Default = (props: CtaBannerProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const [isVisible, domRef] = useVisibility();
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div
      className={`component cta-banner component-spaced ${sxaStyles}`}
      id={id ? id : undefined}
      ref={domRef}
    >
      <div className="container container-widest-fluid">
        <div className="container">
          <div className="row row-gap-4 main-content align-items-center">
            <div className="col-lg-6">
              <IconAccent image={props.fields.Icon} inverted />
              <div className="content-wrapper">
                <h6 className="eyebrow-accent">
                  <Text field={props.fields.Eyebrow} />
                </h6>
                <h1 className="display-4 fw-bold mb-3">
                  <Text field={props.fields.Title} />
                </h1>
                <div className="fs-5">
                  <RichText field={props.fields.Text} className="text-content" />

                  {(isPageEditing || props.fields?.Link?.value?.href) && (
                    <Link field={props.fields.Link} className="button button-main mt-3" />
                  )}
                </div>
              </div>
            </div>
            <div className="col-md-10 mx-auto col-lg-6 mx-lg-0">
              <div className="image-wrapper">
                <DottedAccent className="dotted-accent-top" />
                <NextImage
                  field={props.fields.Image}
                  className={`d-block mx-lg-auto img-fluid ${
                    !isPageEditing ? `fade-section ${isVisible ? 'is-visible' : ''}` : ''
                  }`}
                  width={800}
                  height={800}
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

export const LargeImage = (props: CtaBannerProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const [isVisible, domRef] = useVisibility();
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div
      className={`component cta-banner component-spaced with-large-image with-dotted-accents ${sxaStyles}`}
      id={id ? id : undefined}
      ref={domRef}
    >
      <div className="container container-widest-fluid">
        <div className="row row-gap-4 main-content align-items-center">
          <div className="col-lg-6">
            <div className="content-column">
              <IconAccent image={props.fields.Icon} inverted />
              <div className="content-wrapper">
                <h6 className="eyebrow-accent">
                  <Text field={props.fields.Eyebrow} />
                </h6>
                <h1 className="display-4 fw-bold mb-3">
                  <Text field={props.fields.Title} />
                </h1>
                <div className="fs-5">
                  <RichText field={props.fields.Text} className="text-content" />

                  {(isPageEditing || props.fields?.Link?.value?.href) && (
                    <Link field={props.fields.Link} className="button button-main mt-3" />
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="col-md-10 mx-auto col-lg-6 mx-lg-0">
            <div className="image-wrapper">
              <DottedAccent className="dotted-accent-top" />
              <NextImage
                field={props.fields.Image}
                className={`d-block mx-lg-auto img-fluid ${
                  !isPageEditing ? `fade-section ${isVisible ? 'is-visible' : ''}` : ''
                }`}
                width={850}
                height={850}
              />
              <DottedAccent className="dotted-accent-bottom" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

type HaleBannerLook = { dark?: boolean; imageLeft?: boolean; video?: boolean; name: string };

const HalePlayIcon = () => (
  <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
    <path d="M9 6.5v15l12-7.5-12-7.5z" fill="currentColor" />
  </svg>
);

/* Video with a poster and a play button drawn in code (R26); the link field holds the video URL */
const HaleVideo = ({ link, poster }: { link?: LinkField; poster?: ImageField }): JSX.Element => {
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const src = link?.value?.href;

  if (isPageEditing) {
    return (
      <div className="hale-video hale-video-editing">
        <NextImage field={poster} width={831} height={468} />
        <Link field={link as LinkField} className="hale-video-link" />
      </div>
    );
  }
  if (!src) return <div className="hale-video" />;
  return (
    <div className={`hale-video ${playing ? 'is-playing' : ''}`}>
      <video
        ref={ref}
        src={src}
        poster={poster?.value?.src}
        controls={playing}
        playsInline
        preload="metadata"
        onPause={() => setPlaying(false)}
        onPlay={() => setPlaying(true)}
      />
      {!playing && (
        <button
          type="button"
          className="hale-video-play"
          aria-label={link?.value?.text || 'Play video'}
          onClick={() => ref.current?.play()}
        >
          <HalePlayIcon />
        </button>
      )}
    </div>
  );
};

/* Hale CTA banner: text column and a photo (or video) column; light bands carry a black button, dark bands an outlined white one */
const HaleCtaBannerView = ({
  props,
  look,
}: {
  props: CtaBannerProps;
  look: HaleBannerLook;
}): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const f = props.fields;
  const classes = [
    'component cta-banner variant-hale',
    `variant-hale-${look.name}`,
    look.dark ? 'hale-dark' : 'hale-light',
    look.imageLeft ? 'hale-image-left' : 'hale-image-right',
    props.params?.styles || '',
  ].join(' ');

  return (
    <div className={classes} id={id ? id : undefined}>
      <div className="hale-banner-row">
        <div className="hale-banner-content">
          {(isPageEditing || f?.Eyebrow?.value) && (
            <h3 className="hale-kicker">
              <Text field={f?.Eyebrow} />
            </h3>
          )}
          {(isPageEditing || f?.Title?.value) && (
            <h2 className="hale-banner-title">
              <Text field={f?.Title} />
            </h2>
          )}
          {(isPageEditing || f?.Text?.value) && (
            <RichText field={f?.Text} className="hale-banner-text" />
          )}
          {(isPageEditing || f?.Link?.value?.href) && (
            <Link
              field={f?.Link}
              className={`hale-btn ${look.dark ? 'hale-btn-outline-light' : 'hale-btn-dark'}`}
            />
          )}
        </div>
        <div className="hale-banner-media">
          {look.video ? (
            <HaleVideo link={f?.VideoLink} poster={f?.Image} />
          ) : (
            (isPageEditing || f?.Image?.value?.src) && (
              <NextImage field={f?.Image} width={1266} height={1000} />
            )
          )}
        </div>
      </div>
    </div>
  );
};

/* Hale variant: white band, heading + text + black button left, photo right */
export const Hale = (props: CtaBannerProps): JSX.Element => (
  <HaleCtaBannerView props={props} look={{ name: 'default' }} />
);

/* HaleImageLeft variant: white band, photo left, text right */
export const HaleImageLeft = (props: CtaBannerProps): JSX.Element => (
  <HaleCtaBannerView props={props} look={{ name: 'image-left', imageLeft: true }} />
);

/* HaleDark variant: #18181b band, text left, photo bleeding to the right edge */
export const HaleDark = (props: CtaBannerProps): JSX.Element => (
  <HaleCtaBannerView props={props} look={{ name: 'dark', dark: true }} />
);

/* HaleDarkImageLeft variant: #18181b band, photo bleeding from the left edge, text right */
export const HaleDarkImageLeft = (props: CtaBannerProps): JSX.Element => (
  <HaleCtaBannerView
    props={props}
    look={{ name: 'dark-image-left', dark: true, imageLeft: true }}
  />
);

/* HaleDarkVideo variant: #18181b band, text left, video (VideoLink + poster Image) right */
export const HaleDarkVideo = (props: CtaBannerProps): JSX.Element => (
  <HaleCtaBannerView props={props} look={{ name: 'dark-video', dark: true, video: true }} />
);
