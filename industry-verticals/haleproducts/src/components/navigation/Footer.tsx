'use client';

import { JSX } from 'react';
import {
  Field,
  ImageField,
  LinkField,
  Link,
  Text,
  useSitecore,
  RichTextField,
  RichText,
  NextImage,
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
  // FooterHale (derived template): the IDEX Fire & Safety panel
  GroupLink?: LinkField;
  GroupLogo?: ImageField;
  GroupBackground?: ImageField;
  SocialLink4?: LinkField; // the fourth social link (YouTube); the base Footer template has three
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

/* Hale variant: dark panel (logo, Markets / Support / About columns, legal links) beside the blue IDEX Fire & Safety panel (Title4 + brand list) */
export const Hale = (props: FooterProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const f = props.fields;
  const columns = [
    { title: f?.Title1, text: f?.Text1 },
    { title: f?.Title2, text: f?.Text2 },
    { title: f?.Title3, text: f?.Text3 },
  ];
  const socials = [f?.SocialLink1, f?.SocialLink2, f?.SocialLink3, f?.SocialLink4].filter(
    (l) => isPageEditing || l?.value?.href
  );

  return (
    <footer className={`component footer variant-hale ${props.params?.styles || ''}`} id={id ? id : undefined}>
      {/* full-width dark band (live: the footer background), the blue group panel inside it on the right */}
      <div className="hale-footer-inner">
      <div className="hale-footer-main">
        {(isPageEditing || f?.Image1?.value?.src) && (
          <div className="hale-footer-logo">
            <NextImage field={f?.Image1} width={82} height={50} />
          </div>
        )}
        <div className="hale-footer-columns">
          {columns.map((c, i) => (
            <div className="hale-footer-col" key={i}>
              {(isPageEditing || c.title?.value) && (
                <h2 className="hale-footer-title">
                  <Text field={c.title} />
                </h2>
              )}
              {(isPageEditing || c.text?.value) && (
                <RichText field={c.text} className="hale-footer-links" />
              )}
            </div>
          ))}
        </div>
        <hr className="hale-footer-rule" />
        <div className="hale-footer-legal">
          {(isPageEditing || f?.Link1?.value?.href) && <Link field={f?.Link1} />}
          {(isPageEditing || f?.Link2?.value?.href) && <Link field={f?.Link2} />}
          {socials.map((l, i) => (
            <Link field={l as LinkField} key={i} />
          ))}
        </div>
        {(isPageEditing || f?.Copyright?.value) && (
          <p className="hale-footer-copyright">
            <Text field={f?.Copyright} />
          </p>
        )}
      </div>
      <div className="hale-footer-group">
        {(isPageEditing || f?.GroupBackground?.value?.src) && (
          <div className="hale-footer-group-bg">
            <NextImage field={f?.GroupBackground} width={1230} height={1816} />
          </div>
        )}
        <div className="hale-footer-group-head">
          {(isPageEditing || f?.GroupLogo?.value?.src) && (
            <NextImage field={f?.GroupLogo} width={87} height={34} className="hale-footer-group-logo" />
          )}
          {isPageEditing ? (
            <Link field={f?.GroupLink as LinkField} className="hale-footer-group-link" />
          ) : f?.GroupLink?.value?.href ? (
            // live: an arrow icon (inline SVG titled "arrow-right") before the group name; drawn here, not authored
            <Link field={f.GroupLink as LinkField} className="hale-footer-group-link">
              <svg className="hale-footer-group-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" role="img">
                <title>arrow-right</title>
                <path d="M4 12h15M13 6l6 6-6 6" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              </svg>{' '}
              {f.GroupLink.value.text}
            </Link>
          ) : (
            f?.Title4?.value && (
              <h2 className="hale-footer-group-title">
                <Text field={f?.Title4} />
              </h2>
            )
          )}
        </div>
        {(isPageEditing || f?.Text4?.value) && (
          <RichText field={f?.Text4} className="hale-footer-brands" />
        )}
      </div>
      </div>
    </footer>
  );
};
