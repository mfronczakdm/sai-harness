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

/* RotoRooter: lilac footer; logo left with the main links (Text1) in one uppercase row right, the app block (Title3 / Text3 as store
   badges), copyright, the legal links row (Text2) and the social links (Text4) as coloured squares. Title1, Title2 and Title4 head
   their rows when filled. */
export const RotoRooter = (props: FooterProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const f = props.fields ?? ({} as Fields);
  const has = (v?: { value?: unknown }): boolean => !!v?.value;
  return (
    <footer className={`component footer rr-footer ${props.params?.styles || ''}`.trim()} id={id ? id : undefined}>
      <div className="rr-footer__panel">
      <div className="rr-footer__drain" aria-hidden="true" />
      <div className="container">
        <div className="rr-footer__top">
          <div className="rr-footer__logo">
            <NextImage field={f.Image1} width={176} height={85} className="img-fluid" />
          </div>
          <nav className="rr-footer__main" aria-label={f.Title1?.value || 'Footer'}>
            {has(f.Title1) && (
              <p className="rr-footer__title">
                <Text field={f.Title1} />
              </p>
            )}
            <RichText field={f.Text1} className="rr-footer__links" />
          </nav>
        </div>
        <div className="rr-footer__app">
          <p className="rr-footer__app-title">
            <Text field={f.Title3} />
          </p>
          <div className="rr-footer__badges">
            {/* store badges: an image badge (SocialIcon + SocialLink) where the image exists, else the Text3 link */}
            <RichText field={f.Text3} className="rr-footer__badges-text" />
            {[
              [f.SocialIcon1, f.SocialLink1],
              [f.SocialIcon2, f.SocialLink2],
            ].map(([icon, link], i) =>
              (icon as ImageField)?.value?.src ? (
                <Link key={i} field={link as LinkField} className="rr-footer__badge">
                  <NextImage field={icon as ImageField} width={120} height={40} />
                </Link>
              ) : null
            )}
          </div>
        </div>
        <div className="rr-footer__bottom">
          <div className="rr-footer__legal">
            <p className="rr-footer__copy">
              <Text field={f.Copyright} />
            </p>
            {has(f.Title2) && (
              <p className="rr-footer__title">
                <Text field={f.Title2} />
              </p>
            )}
            <RichText field={f.Text2} className="rr-footer__links rr-footer__links--legal" />
          </div>
          <div className="rr-footer__social">
            {has(f.Title4) && (
              <p className="rr-footer__title">
                <Text field={f.Title4} />
              </p>
            )}
            <RichText field={f.Text4} className="rr-footer__socials" />
          </div>
        </div>
      </div>
      </div>
    </footer>
  );
};
