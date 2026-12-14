'use client';

import { JSX } from 'react';
import {
  Field,
  ImageField,
  RichTextField,
  Text,
  RichText,
  useSitecore,
  Link,
  LinkField,
  NextImage,
} from '@sitecore-content-sdk/nextjs';
import { MicroLamArrow } from 'components/non-sitecore/MicroLamArrow';

interface Fields {
  Title: Field<string>;
  Text: RichTextField;
  Image: ImageField;
  Link: LinkField;
}

export type AppPromoProps = {
  params: { [key: string]: string };
  fields: Fields;
};

export const Default = (props: AppPromoProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div className={`component hero ${sxaStyles}`} id={id ? id : undefined}>
      <picture>
        <NextImage field={props.fields.Image} className="" width={1920} height={400}></NextImage>
      </picture>
      <div className="container content-container">
        <div className="top-layout">
          <div className="title">
            <Text field={props.fields.Title} />
          </div>
          <div className="subtitle">
            <RichText field={props.fields.Text} />
          </div>
        </div>
        <div className="bottom-layout">
          <div className="btn-array">
            {(isPageEditing || props.fields?.Link?.value?.href) && (
              <Link field={props.fields.Link} className="button button-main mt-3" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Micro-LAM statement band: photo behind, one centred light Roboto statement and an outlined dark button.
export const MicroLam = (props: AppPromoProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;
  const imageSrc = props.fields?.Image?.value?.src;

  return (
    <div
      className={`component hero variant-micro-lam ${sxaStyles}`}
      id={id ? id : undefined}
      style={imageSrc && !isPageEditing ? { backgroundImage: `url("${imageSrc}")` } : undefined}
    >
      {/* The photo is the band's background (as on the live site); editors change it on the image shown while editing. */}
      {isPageEditing && (
        <NextImage field={props.fields?.Image} className="ml-hero-bg" width={1920} height={700} />
      )}
      <div className="container ml-hero-content">
        <MicroLamArrow className="ml-hero-arrow" />
        {(isPageEditing || props.fields?.Title?.value) && (
          <h2 className="ml-hero-title">
            <Text field={props.fields?.Title} />
          </h2>
        )}
        <RichText field={props.fields?.Text} className="ml-hero-text" />
        {(isPageEditing || props.fields?.Link?.value?.href) && (
          <Link field={props.fields.Link} className="ml-button ml-button-dark" />
        )}
      </div>
    </div>
  );
};
