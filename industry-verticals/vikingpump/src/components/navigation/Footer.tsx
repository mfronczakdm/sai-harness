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
  useSitecore,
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

/* VikingPump variant: logo + Company Overview (Title1/Text1) on the first row, a rule, three link columns
   (Resources / Support / Our Company = Title2-4), then a rounded blue bar: social icons, copyright, legal links.
   The icons are drawn in code (decoration, R26) in the order Facebook, YouTube, LinkedIn; the link text is the label. */
const SocialGlyph = ({ index }: { index: number }) => {
  if (index === 0)
    return (
      <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
        <path fill="currentColor" d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12Z" />
      </svg>
    );
  if (index === 1)
    return (
      <svg viewBox="0 0 32 24" width="34" height="26" aria-hidden="true">
        <rect width="32" height="24" rx="6" fill="currentColor" />
        <path d="m13 7 8 5-8 5z" fill="#0072cf" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
      <path fill="currentColor" d="M20.4 20.5h-3.6v-5.6c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9v5.7H9.3V9h3.4v1.6c.5-.9 1.6-1.8 3.4-1.8 3.6 0 4.3 2.4 4.3 5.5v6.2ZM5.3 7.4a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2ZM7.1 20.5H3.5V9h3.6v11.5ZM22.2 0H1.8C.8 0 0 .8 0 1.7v20.6c0 .9.8 1.7 1.8 1.7h20.4c1 0 1.8-.8 1.8-1.7V1.7C24 .8 23.2 0 22.2 0Z" />
    </svg>
  );
};

export const VikingPump = (props: FooterProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;
  const { page } = useSitecore();
  const isPageEditing = !!page?.mode?.isEditing;
  const f = props.fields;
  const columns = [
    { title: f?.Title2, text: f?.Text2 },
    { title: f?.Title3, text: f?.Text3 },
    { title: f?.Title4, text: f?.Text4 },
  ];
  const socials = [f?.SocialLink1, f?.SocialLink2, f?.SocialLink3];
  const icons = [f?.SocialIcon1, f?.SocialIcon2, f?.SocialIcon3];

  return (
    <footer className={`component footer variant-viking-pump ${sxaStyles}`} id={id || undefined}>
      <div className="container">
        <div className="vp-footer__top">
          <div className="vp-footer__logo">
            {(isPageEditing || f?.Image1?.value?.src) && (
              <NextImage field={f?.Image1} width={360} height={40} className="img-fluid" />
            )}
          </div>
          <div className="vp-footer__overview">
            {(isPageEditing || f?.Title1?.value) && (
              <div className="vp-footer__title">
                <Text field={f?.Title1} tag="strong" />
              </div>
            )}
            <RichText field={f?.Text1} className="vp-footer__overview-text" />
          </div>
        </div>
        <hr className="vp-footer__rule" />
        <div className="vp-footer__columns">
          {columns.map((c, i) => (
            <div className="vp-footer__column" key={i}>
              {(isPageEditing || c.title?.value) && (
                <div className="vp-footer__title">
                  <Text field={c.title} tag="strong" />
                </div>
              )}
              <RichText field={c.text} className="vp-footer__links" />
            </div>
          ))}
        </div>
        <div className="vp-footer__bar">
          <div className="vp-footer__socials">
            {socials.map((s, i) =>
              isPageEditing ? (
                <span className="vp-footer__social-edit" key={i}>
                  <NextImage field={icons[i]} width={32} height={32} className="vp-footer__social-icon" />
                  <Link field={s as LinkField} />
                </span>
              ) : s?.value?.href ? (
                <Link field={s} key={i} aria-label={s.value.text || undefined} className="vp-footer__social">
                  {icons[i]?.value?.src ? (
                    <NextImage field={icons[i]} width={32} height={32} className="vp-footer__social-icon" />
                  ) : (
                    <SocialGlyph index={i} />
                  )}
                </Link>
              ) : null
            )}
          </div>
          <div className="vp-footer__copyright">
            <Text field={f?.Copyright} />
          </div>
          <div className="vp-footer__legal">
            {(isPageEditing || f?.Link1?.value?.href) && <Link field={f?.Link1} />}
            {(isPageEditing || f?.Link2?.value?.href) && <Link field={f?.Link2} />}
          </div>
        </div>
      </div>
    </footer>
  );
};
