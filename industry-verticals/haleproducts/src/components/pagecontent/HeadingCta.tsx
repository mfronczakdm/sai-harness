'use client';

import { JSX } from 'react';
import { Field, Text, Link, LinkField, useSitecore } from '@sitecore-content-sdk/nextjs';
import Head from 'next/head';

interface Fields {
  Eyebrow: Field<string>;
  Heading: Field<string>;
  Text: Field<string>;
  Link: LinkField;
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

type HaleHeadingLook = 'plain' | 'split' | 'dash' | 'centered';

/* Hale heading block: only the elements the live band shows (no eyebrow on any Hale band) */
const HaleHeadingCtaView = ({
  props,
  look,
}: {
  props: HeadingCtaProps;
  look: HaleHeadingLook;
}): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const f = props.fields;
  const heading = (isPageEditing || f?.Heading?.value) && (
    <h2 className="hale-heading-title">
      <Text field={f?.Heading} />
    </h2>
  );
  const text = (isPageEditing || f?.Text?.value) && (
    <p className="hale-heading-text">
      <Text field={f?.Text} />
    </p>
  );
  const button = look !== 'split' && (isPageEditing || f?.Link?.value?.href) && (
    <Link field={f?.Link} className="hale-btn hale-btn-dark" />
  );

  return (
    <div
      className={`component heading-cta variant-hale variant-hale-${look} ${props.params?.styles || ''}`}
      id={id ? id : undefined}
    >
      <div className="hale-container">
        {look === 'split' ? (
          <div className="hale-heading-split">
            <div className="hale-heading-split-left">{heading}</div>
            <div className="hale-heading-split-right">{text}</div>
          </div>
        ) : (
          <div className="hale-heading-inner">
            {heading}
            {text}
            {button}
          </div>
        )}
      </div>
    </div>
  );
};

/* Hale variant: left-aligned heading, text and a black button */
export const Hale = (props: HeadingCtaProps): JSX.Element => (
  <HaleHeadingCtaView props={props} look="plain" />
);

/* HaleSplit variant: Home intro, heading left (48px) and paragraph right, no button */
export const HaleSplit = (props: HeadingCtaProps): JSX.Element => (
  <HaleHeadingCtaView props={props} look="split" />
);

/* HaleDash variant: Fire & Rescue equipment blocks, heading with a blue dash, text, black button */
export const HaleDash = (props: HeadingCtaProps): JSX.Element => (
  <HaleHeadingCtaView props={props} look="dash" />
);

/* HaleCentered variant: centered heading, paragraph and button ("We work for you, the heroes") */
export const HaleCentered = (props: HeadingCtaProps): JSX.Element => (
  <HaleHeadingCtaView props={props} look="centered" />
);
