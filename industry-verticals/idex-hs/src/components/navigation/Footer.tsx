'use client';

import { JSX } from 'react';
import {
  Field,
  ImageField,
  LinkField,
  Link,
  Text,
  RichTextField,
  RichText,
  NextImage,
  Image,
} from '@sitecore-content-sdk/nextjs';

interface Fields {
  Image1: ImageField;
  Title1: Field<string>;
  Text1: RichTextField;
  Title2: Field<string>;
  Text2: RichTextField;
  Title3: Field<string>;
  Text3: RichTextField;
  Title4: Field<string>;
  Text4: RichTextField;
  Copyright: Field<string>;
  Link1: LinkField;
  Link2: LinkField;
  SocialsTitle: Field<string>;
  SocialLink1: LinkField;
  SocialIcon1: ImageField;
  SocialLink2: LinkField;
  SocialIcon2: ImageField;
  SocialLink3: LinkField;
  SocialIcon3: ImageField;
  /** Extra fields of the demo's derived footer template (FooterIdexHs); Default ignores them. */
  Tagline?: ImageField;
  SocialLink4?: LinkField;
  SocialIcon4?: ImageField;
  NewsletterLink?: LinkField;
}

export type FooterProps = {
  params: { [key: string]: string };
  fields: Fields;
};

export const Default = (props: FooterProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div className={`component component-spaced footer ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        <div className="content">
          <div className="logo">
            <NextImage
              field={props.fields?.Image1}
              width={200}
              height={200}
              className="img-fluid"
            />
          </div>
          <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-4 row-gap-5 gx-5">
            <div className="col">
              <div className="title">
                <Text field={props.fields?.Title1} />
              </div>
              <div className="links">
                <RichText field={props.fields?.Text1} />
              </div>
            </div>
            <div className="col">
              <div className="title">
                <Text field={props.fields?.Title2} />
              </div>
              <div className="links">
                <RichText field={props.fields?.Text2} />
              </div>
            </div>
            <div className="col">
              <div className="title">
                <Text field={props.fields?.Title3} />
              </div>
              <div className="links">
                <RichText field={props.fields?.Text3} />
              </div>
            </div>
            <div className="col">
              <div className="title">
                <Text field={props.fields?.Title4} />
              </div>
              <div className="links">
                <RichText field={props.fields?.Text4} />
              </div>
            </div>
          </div>
        </div>
        <hr />
        <div className="footnote">
          <Text field={props.fields?.Copyright} />
          <div className="privacy-links">
            <Link field={props.fields?.Link1} />
            <Link field={props.fields?.Link2} />
          </div>
        </div>
      </div>
    </div>
  );
};

export const WithSocials = (props: FooterProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div
      className={`component component-spaced footer with-socials ${sxaStyles}`}
      id={id ? id : undefined}
    >
      <div className="container">
        <div className="content">
          <div className="logo">
            <NextImage
              field={props.fields?.Image1}
              width={200}
              height={200}
              className="img-fluid"
            />
          </div>
          <div className="row row-cols-1 row-cols-md-3 row-gap-5 gx-5">
            <div className="col">
              <div className="title eyebrow-accent">
                <Text field={props.fields?.Title1} />
              </div>
              <div className="links">
                <RichText field={props.fields?.Text1} />
              </div>
            </div>
            <div className="col">
              <div className="title eyebrow-accent">
                <Text field={props.fields?.Title2} />
              </div>
              <div className="links">
                <RichText field={props.fields?.Text2} />
              </div>
            </div>
            <div className="col">
              <div className="title eyebrow-accent">
                <Text field={props.fields?.SocialsTitle} />
              </div>
              <div className="links links-socials">
                <Link field={props.fields?.SocialLink1}>
                  <NextImage field={props.fields?.SocialIcon1} width={16} height={16} />
                </Link>
                <Link field={props.fields?.SocialLink2}>
                  <NextImage field={props.fields?.SocialIcon2} width={16} height={16} />
                </Link>
                <Link field={props.fields?.SocialLink3}>
                  <NextImage field={props.fields?.SocialIcon3} width={16} height={16} />
                </Link>
              </div>
            </div>
          </div>
        </div>
        <hr />
        <div className="footnote">
          <Text field={props.fields?.Copyright} />
          <div className="privacy-links">
            <Link field={props.fields?.Link1} />
            <Link field={props.fields?.Link2} />
          </div>
        </div>
      </div>
    </div>
  );
};

export const IdexHs = (props: FooterProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;
  const f = props.fields;
  const socials: Array<[LinkField | undefined, ImageField | undefined]> = [
    [f?.SocialLink1, f?.SocialIcon1],
    [f?.SocialLink2, f?.SocialIcon2],
    [f?.SocialLink3, f?.SocialIcon3],
    [f?.SocialLink4, f?.SocialIcon4],
  ];
  const columns: Array<[typeof f.Title1 | undefined, RichTextField | undefined]> = [
    [f?.Title1, f?.Text1],
    [f?.Title2, f?.Text2],
    [f?.Title3, f?.Text3],
    [f?.Title4, f?.Text4],
  ];

  return (
    <footer className={`component footer variant-idex-hs ${sxaStyles}`} id={id ? id : undefined}>
      <div className="footer-top">
        <div className="container footer-brand">
          <div className="footer-logo">{f?.Image1 && <Image field={f.Image1} />}</div>
          <div className="footer-tagline">{f?.Tagline && <Image field={f.Tagline} />}</div>
        </div>
        <div className="container">
          <div className="footer-columns">
            {columns.map(([title, text], i) => (
              <div className="footer-column" key={i}>
                {title?.value && (
                  <div className="footer-column-title">
                    <Text field={title} />
                  </div>
                )}
                {text && <RichText field={text} className="footer-links" />}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <div className="footer-legal">
            {f?.Copyright && (
              <p className="footer-copyright">
                <Text field={f.Copyright} />
              </p>
            )}
            {f?.Link1?.value?.href && (
              <p className="footer-support">
                Problems with the site? <Link field={f.Link1} />
              </p>
            )}
          </div>
          {f?.NewsletterLink?.value?.href && (
            <div className="footer-newsletter">
              <h3 className="footer-newsletter-title">
                <Link field={f.NewsletterLink} />
              </h3>
            </div>
          )}
          <div className="footer-socials">
            {f?.SocialsTitle?.value && (
              <h3 className="footer-socials-title">
                <Text field={f.SocialsTitle} />
              </h3>
            )}
            <div className="footer-socials-icons">
              {socials.map(([link, icon], i) =>
                link?.value?.href ? (
                  <Link field={link} key={i} aria-label={link.value.text || undefined}>
                    {icon && <Image field={icon} />}
                  </Link>
                ) : null
              )}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};