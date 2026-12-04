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

/* Idex: the derived datasource template (FooterIdex) adds the third and fourth legal links */
type IdexFooterFields = Fields & { Link3?: LinkField; Link4?: LinkField };

/* Idex variant: white footer, "Follow Us" with the social icons, copyright line, four blue legal links, all centred */
export const Idex = (props: FooterProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const f = props.fields as IdexFooterFields | undefined;
  const socials = [
    { key: 's1', link: f?.SocialLink1, icon: f?.SocialIcon1 },
    { key: 's2', link: f?.SocialLink2, icon: f?.SocialIcon2 },
    { key: 's3', link: f?.SocialLink3, icon: f?.SocialIcon3 },
  ].filter((s) => isPageEditing || s.link?.value?.href);
  const legal = [f?.Link1, f?.Link2, f?.Link3, f?.Link4].filter(
    (l): l is LinkField => !!l && (isPageEditing || !!l.value?.href)
  );

  return (
    <footer className={`component footer variant-idex ${sxaStyles}`} id={id ? id : undefined}>
      <div className="idex-footer-inner">
        <div className="idex-footer-follow">
          {(isPageEditing || f?.SocialsTitle?.value) && (
            <Text field={f?.SocialsTitle} tag="p" className="idex-footer-follow-title" />
          )}
          <div className="idex-footer-socials">
            {socials.map((s) => (
              <Link key={s.key} field={s.link as LinkField} className="idex-footer-social">
                <NextImage field={s.icon} width={32} height={32} />
              </Link>
            ))}
          </div>
        </div>
        {(isPageEditing || f?.Copyright?.value) && (
          /* "Copyright © <current year>" is drawn by code (it changes every year); the field holds the rest of the line */
          <p className="idex-footer-copyright">
            Copyright &copy; <span className="idex-footer-year">{new Date().getFullYear()}</span>{' '}
            <Text field={f?.Copyright} />
          </p>
        )}
        {legal.length > 0 && (
          <nav className="idex-footer-legal" aria-label="Legal">
            {legal.map((l, i) => (
              <Link key={`l${i}`} field={l} />
            ))}
          </nav>
        )}
      </div>
    </footer>
  );
};
