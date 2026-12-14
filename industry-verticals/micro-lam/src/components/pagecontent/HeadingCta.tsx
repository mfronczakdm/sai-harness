'use client';

import { JSX } from 'react';
import { Field, Text, Link, LinkField, useSitecore } from '@sitecore-content-sdk/nextjs';
import Head from 'next/head';

interface Fields {
  Eyebrow: Field<string>;
  Heading: Field<string>;
  Text: Field<string>;
  Link: LinkField;
  // Derived template HeadingCtaMicroLam (R22): a second button.
  Link2?: LinkField;
}

export type HeadingCtaProps = {
  params: { [key: string]: string };
  fields: Fields;
};

export const Default = (props: HeadingCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div className={`component heading-cta ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        <div className="row gx-5">
          <div className="col">
            <div className="heading-content-wrapper">
              <h6 className="eyebrow-accent">
                <Text field={props.fields?.Eyebrow} />
              </h6>
              <h2 className="display-4 fw-bold">
                <Text field={props.fields?.Heading} />
              </h2>
              <p>
                <Text field={props.fields?.Text} />
              </p>
            </div>
          </div>
          <div className="col-12 pt-lg-5 col-lg-auto">
            {(isPageEditing || props.fields?.Link?.value?.href) && (
              <Link field={props.fields.Link} className="button button-main" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const Compact = (props: HeadingCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div className={`component heading-cta compact ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        <div className="row">
          <div className="col">
            <div className="heading-content-wrapper">
              <h6 className="eyebrow-accent">
                <Text field={props.fields?.Eyebrow} />
              </h6>
              <h2 className="display-6 fw-bold">
                <Text field={props.fields?.Heading} />
              </h2>
              <p>
                <Text field={props.fields?.Text} />
              </p>
            </div>
            {(isPageEditing || props.fields?.Link?.value?.href) && (
              <Link field={props.fields.Link} className="button button-main" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const PageHeading = (props: HeadingCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <>
      <Head>
        <meta property="og:description" content={props.fields?.Text.value} />
        <meta property="og:name" content={props.fields?.Heading?.value} />
        <meta property="og:title" content={props.fields?.Heading?.value} />
        <meta property="og:type" content="page" />
      </Head>
      <div className={`component heading-cta ${sxaStyles}`} id={id ? id : undefined}>
        <div className="container container-wide">
          <div className="row gx-5">
            <div className="col">
              <div className="heading-content-wrapper">
                <h6 className="eyebrow-accent">
                  <Text field={props.fields?.Eyebrow} />
                </h6>
                <h1 className="display-1 fw-bold">
                  <Text field={props.fields?.Heading} />
                </h1>
                <p>
                  <Text field={props.fields?.Text} />
                </p>
              </div>
            </div>
            <div className="col-12 pt-lg-5 col-lg-auto">
              {(isPageEditing || props.fields?.Link?.value?.href) && (
                <Link field={props.fields.Link} className="button button-main" />
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export const Centered = (props: HeadingCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div className={`component heading-cta ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        <div className="heading-content-wrapper mx-auto text-center">
          <h6 className="eyebrow-accent">
            <Text field={props.fields?.Eyebrow} />
          </h6>
          <h2 className="display-4 fw-bold">
            <Text field={props.fields?.Heading} />
          </h2>
          <p>
            <Text field={props.fields?.Text} />
          </p>
          {(isPageEditing || props.fields?.Link?.value?.href) && (
            <Link field={props.fields.Link} className="button button-main" />
          )}
        </div>
      </div>
    </div>
  );
};

type MicroLamLayout = 'default' | 'strip' | 'centered';

const renderMicroLam = (props: HeadingCtaProps, layout: MicroLamLayout, isPageEditing: boolean) => {
  const id = props.params.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;
  const f = props.fields;
  const variantClass = layout === 'default' ? 'variant-micro-lam' : `variant-micro-lam-${layout}`;
  const show = (v?: string) => isPageEditing || !!v;

  return (
    <div className={`component heading-cta ${variantClass} ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        <div className="ml-heading-inner">
          {show(f?.Eyebrow?.value) && (
            <p className="ml-eyebrow">
              <Text field={f?.Eyebrow} />
            </p>
          )}
          {show(f?.Heading?.value) && (
            <h2 className="ml-heading">
              <Text field={f?.Heading} />
            </h2>
          )}
          {show(f?.Text?.value) && (
            <p className="ml-text">
              <Text field={f?.Text} />
            </p>
          )}
          {(show(f?.Link?.value?.href) || show(f?.Link2?.value?.href)) && (
            <div className="ml-buttons">
              {show(f?.Link?.value?.href) && <Link field={f.Link} className="ml-button" />}
              {f?.Link2 && show(f.Link2.value?.href) && (
                <Link field={f.Link2} className="ml-button" />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Micro-LAM heading band: uppercase Oswald heading, light Roboto text, outlined button, left aligned.
export const MicroLam = (props: HeadingCtaProps): JSX.Element => {
  const { page } = useSitecore();
  return renderMicroLam(props, 'default', page.mode.isEditing);
};

// Micro-LAM button strip: a slim dark band holding only the centred outlined button(s).
export const MicroLamStrip = (props: HeadingCtaProps): JSX.Element => {
  const { page } = useSitecore();
  return renderMicroLam(props, 'strip', page.mode.isEditing);
};

// Micro-LAM "Got a question?": red band, centred white Oswald heading, large light text, two outlined buttons.
export const MicroLamCentered = (props: HeadingCtaProps): JSX.Element => {
  const { page } = useSitecore();
  return renderMicroLam(props, 'centered', page.mode.isEditing);
};
