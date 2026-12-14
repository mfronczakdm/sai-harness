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

// Micro-LAM two-up intro: black band, two text columns side by side, each a medium Roboto heading and light text.
export const MicroLam = (props: FeaturesProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;
  const f = props.fields;

  return (
    <div className={`component features variant-micro-lam ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        {(f?.Eyebrow?.value || f?.Text?.value) && (
          <div className="ml-features-intro">
            {f?.Eyebrow?.value && (
              <p className="ml-eyebrow">
                <Text field={f.Eyebrow} />
              </p>
            )}
            {f?.Text?.value && <RichText field={f.Text} />}
          </div>
        )}
        <div className="row row-gap-4 gx-5">
          <div className="col-12 col-lg-6">
            {f?.Image1?.value?.src && (
              <NextImage field={f.Image1} width={48} height={48} className="ml-features-icon" />
            )}
            <h3 className="ml-features-title">
              <Text field={f?.Title1} />
            </h3>
            <p className="ml-features-text">
              <Text field={f?.Text1} />
            </p>
          </div>
          <div className="col-12 col-lg-6">
            <h3 className="ml-features-title">
              <Text field={f?.Title2} />
            </h3>
            <p className="ml-features-text">
              <Text field={f?.Text2} />
            </p>
          </div>
        </div>
        {f?.Link?.value?.href && <Link field={f.Link} className="ml-button mt-4" />}
      </div>
    </div>
  );
};
