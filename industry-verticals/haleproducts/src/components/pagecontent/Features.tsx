'use client';

import { JSX } from 'react';
import {
  Field,
  ImageField,
  Link,
  LinkField,
  NextImage,
  RichText,
  RichTextField,
  Text,
  useSitecore,
} from '@sitecore-content-sdk/nextjs';

interface Fields {
  Eyebrow: Field<string>;
  Text: RichTextField;
  Link: LinkField;
  Image1: ImageField;
  Title1: Field<string>;
  Text1: Field<string>;
  Title2: Field<string>;
  Text2: Field<string>;
}

export type FeaturesProps = {
  params: { [key: string]: string };
  fields: Fields;
};

export const Default = (props: FeaturesProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div className={`component features component-spaced ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        <div className="info">
          <div className="eyebrow-accent">
            <Text field={props.fields?.Eyebrow} />
          </div>
          <div className="tagline">
            <RichText field={props.fields?.Text} />
          </div>
          <div className="button button-main">
            <Link field={props.fields?.Link} />
          </div>
        </div>
        <div className="items">
          <div className="item left">
            <div className="icon">
              <NextImage field={props.fields?.Image1} width={32} height={32} />
            </div>
            <div className="title">
              <Text field={props.fields?.Title1} />
            </div>
            <p className="subtitle">
              <Text field={props.fields?.Text1} />
            </p>
          </div>
          <div className="item right">
            <div className="title">
              <Text field={props.fields?.Title2} />
            </div>
            <p className="subtitle">
              <Text field={props.fields?.Text2} />
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

/* Hale variant: rich text (heading + paragraphs) and an outlined button left, large photo (Image1) right (Wildland "Built for the job") */
export const Hale = (props: FeaturesProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const f = props.fields;

  return (
    <div className={`component features variant-hale ${props.params?.styles || ''}`} id={id ? id : undefined}>
      <div className="hale-features-row">
        <div className="hale-features-content">
          {(isPageEditing || f?.Eyebrow?.value) && (
            <p className="hale-eyebrow">
              <Text field={f?.Eyebrow} />
            </p>
          )}
          {(isPageEditing || f?.Text?.value) && (
            <RichText field={f?.Text} className="hale-features-text" />
          )}
          {(isPageEditing || f?.Link?.value?.href) && (
            <Link field={f?.Link} className="hale-btn hale-btn-outline-dark" />
          )}
        </div>
        <div className="hale-features-media">
          {(isPageEditing || f?.Image1?.value?.src) && (
            <NextImage field={f?.Image1} width={1266} height={844} />
          )}
        </div>
      </div>
    </div>
  );
};
