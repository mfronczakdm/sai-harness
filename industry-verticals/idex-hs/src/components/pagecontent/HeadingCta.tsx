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

// --- IdexHs client variants ---
/**
 * statement: the Heading is a brand statement set as large body text (a paragraph, not a section heading).
 * linkTitle: the Link is drawn as a large bold text link (inside a sub-heading), not as a button.
 * boxed: the coloured band is an inner box inside a white section.
 */
type IdexHsOptions = { statement?: boolean; linkTitle?: boolean; boxed?: boolean };

const IdexHsHeading = ({
  props,
  look,
  options = {},
}: {
  props: HeadingCtaProps;
  look: string;
  options?: IdexHsOptions;
}): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;
  const f = props.fields;

  const body = (
    <>
      <div className="heading-content-wrapper">
        {(isPageEditing || f?.Eyebrow?.value) && f?.Eyebrow && (
          <p className="heading-cta-eyebrow">
            <Text field={f.Eyebrow} />
          </p>
        )}
        {f?.Heading &&
          (options.statement ? (
            <p className="heading-cta-title heading-cta-statement">
              <Text field={f.Heading} />
            </p>
          ) : (
            <h2 className="heading-cta-title">
              <Text field={f.Heading} />
            </h2>
          ))}
        {(isPageEditing || f?.Text?.value) && f?.Text && (
          <p className="heading-cta-text">
            <Text field={f.Text} />
          </p>
        )}
      </div>
      {(isPageEditing || f?.Link?.value?.href) &&
        f?.Link &&
        (options.linkTitle ? (
          <h3 className="heading-cta-link-title">
            <Link field={f.Link} />
          </h3>
        ) : (
          <div className="heading-cta-action">
            <Link field={f.Link} className="button button-main" />
          </div>
        ))}
    </>
  );

  return (
    <div className={`component heading-cta variant-idex-hs ${look} ${sxaStyles}`} id={id ? id : undefined}>
      {options.boxed ? (
        <div className="heading-cta-box">
          <div className="container">{body}</div>
        </div>
      ) : (
        <div className="container">{body}</div>
      )}
    </div>
  );
};

export const IdexHs = (props: HeadingCtaProps): JSX.Element => <IdexHsHeading props={props} look="look-default" />;
export const IdexHsGreen = (props: HeadingCtaProps): JSX.Element => (
  <IdexHsHeading props={props} look="look-green" options={{ linkTitle: true }} />
);
export const IdexHsGrey = (props: HeadingCtaProps): JSX.Element => (
  <IdexHsHeading props={props} look="look-grey" options={{ statement: true }} />
);
export const IdexHsStatement = (props: HeadingCtaProps): JSX.Element => (
  <IdexHsHeading props={props} look="look-statement" options={{ statement: true, boxed: true }} />
);
export const IdexHsQuoteRequest = (props: HeadingCtaProps): JSX.Element => (
  <IdexHsHeading props={props} look="look-quote-request" />
);
