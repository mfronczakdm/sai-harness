'use client';

import {
  Field,
  Image,
  ImageField,
  RichTextField,
  Text,
  RichText,
  Link,
  LinkField,
  useSitecore,
} from '@sitecore-content-sdk/nextjs';
import { BannerLayer, ParallaxBanner } from 'react-scroll-parallax';
import { MicroLamArrow } from 'components/non-sitecore/MicroLamArrow';

interface Fields {
  Title: Field<string>;
  Text: RichTextField;
  BackgroundImage: ImageField;
  ForegroundImage: ImageField;
  Link: LinkField;
}

export type ParallaxBannerProps = {
  params: { [key: string]: string };
  fields: Fields;
};

export const Default = (props: ParallaxBannerProps) => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;

  const BannerContentBlock = (
    <div className="parallax-banner-content-inner">
      <h1 className="display-3 fw-bold text-center mb-3">
        <Text field={props.fields.Title} />
      </h1>
      <div className="fs-5 text-center">
        <RichText field={props.fields.Text} />

        {(isPageEditing || props.fields?.Link?.value?.href) && (
          <Link field={props.fields.Link} className="button button-main mt-3" />
        )}
      </div>
    </div>
  );

  const background: BannerLayer = {
    image: `${props.fields.BackgroundImage?.value?.src}`,
    translateY: [0, 50],
    opacity: [1, 0.3],
    scale: [1.05, 1, 'easeOutCubic'],
    shouldAlwaysCompleteAnimation: true,
    className: 'parallax-banner-background',
  };

  const headline: BannerLayer = {
    translateY: [-30, 20],
    scale: [1, 1.1, 'easeOutCubic'],
    shouldAlwaysCompleteAnimation: true,
    expanded: false,
    children: BannerContentBlock,
    className: 'parallax-banner-content',
  };

  const foreground: BannerLayer = {
    image: `${props.fields.ForegroundImage?.value?.src}`,
    translateY: [0, 10],
    scale: [1, 1.1, 'easeOutCubic'],
    shouldAlwaysCompleteAnimation: true,
    className: 'parallax-banner-foreground',
  };

  return (
    <div
      className={`component parallax-banner ${isPageEditing ? 'edit-mode' : ''} ${sxaStyles}`}
      id={id ? id : undefined}
    >
      {isPageEditing ? (
        <div className="parallax-banner-inner">
          <Image field={props.fields.BackgroundImage} className="parallax-banner-background" />
          <div className="parallax-banner-content">{BannerContentBlock}</div>
          <Image field={props.fields.ForegroundImage} className="parallax-banner-foreground" />
        </div>
      ) : (
        <ParallaxBanner
          layers={[background, headline, foreground]}
          className="parallax-banner-inner"
        />
      )}
    </div>
  );
};

// Micro-LAM page banner: the photo behind the band, the brand logo (ForegroundImage) above a centred uppercase Oswald
// title, a lighter second line, an outlined button. Without a logo a drawn arrow separates title and second line.
// PhotoPosition=below (rendering parameter) shows the photo under the title instead of behind it (product pages).
export const MicroLam = (props: ParallaxBannerProps) => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;
  const hasTitle = isPageEditing || !!props.fields?.Title?.value;
  const hasText = isPageEditing || !!props.fields?.Text?.value;
  const hasLink = isPageEditing || !!props.fields?.Link?.value?.href;
  const hasForeground = isPageEditing || !!props.fields?.ForegroundImage?.value?.src;
  const hasContent = hasTitle || hasText || hasLink || hasForeground;
  // Style choices per placement (rendering parameters, theme names): band colour behind the photo and title colour.
  const styleName = (v?: string) => (v || '').toLowerCase().replace(/[^a-z-]/g, '');
  const band = styleName(props.params?.Background);
  const headingColor = styleName(props.params?.HeadingColor);
  const photoBelow = styleName(props.params?.PhotoPosition) === 'below';
  const photoSrc = props.fields?.BackgroundImage?.value?.src;
  // the photo as the band's CSS background (as on the live site), except image-only bands, the photo-below layout and editing
  const photoAsBackground = hasContent && !photoBelow && !isPageEditing && !!photoSrc;

  return (
    <div
      className={`component parallax-banner variant-micro-lam ${hasContent ? '' : 'is-image-only'} ${photoBelow ? 'is-photo-below' : ''} ${band ? `bg-band-${band}` : ''} ${headingColor ? `heading-${headingColor}` : ''} ${sxaStyles}`}
      id={id ? id : undefined}
      style={photoAsBackground ? { backgroundImage: `url("${photoSrc}")` } : undefined}
    >
      {(!hasContent || (isPageEditing && !photoBelow)) && (
        <div className="ml-banner-media">
          <Image field={props.fields?.BackgroundImage} className="ml-banner-bg" />
        </div>
      )}
      {hasContent && (
        <div className="container ml-banner-content">
          {hasForeground && (
            <Image field={props.fields?.ForegroundImage} className="ml-banner-logo" />
          )}
          {hasTitle && (
            <h1 className="ml-banner-title">
              <Text field={props.fields?.Title} />
            </h1>
          )}
          {!hasForeground && hasTitle && hasText && <MicroLamArrow className="ml-banner-arrow" />}
          {/* The live banners show the second line as a smaller heading. */}
          {hasText && <RichText tag="h2" field={props.fields?.Text} className="ml-banner-text" />}
          {hasLink && <Link field={props.fields?.Link} className="ml-button" />}
          {photoBelow && <Image field={props.fields?.BackgroundImage} className="ml-banner-photo" />}
        </div>
      )}
    </div>
  );
};

// Micro-LAM full-width photo band: the image alone, edge to edge, at its own proportions.
export const MicroLamImageOnly = (props: ParallaxBannerProps) => {
  const id = props.params.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div
      className={`component parallax-banner variant-micro-lam-image-only ${sxaStyles}`}
      id={id ? id : undefined}
    >
      <Image field={props.fields?.BackgroundImage} className="ml-photo" />
    </div>
  );
};
