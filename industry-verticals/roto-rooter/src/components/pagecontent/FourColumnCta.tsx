'use client';

import { JSX } from 'react';
import {
  Field,
  ImageField,
  LinkField,
  Text,
  Link,
  RichText,
  useSitecore,
  NextImage,
} from '@sitecore-content-sdk/nextjs';
import useVisibility from 'src/hooks/useVisibility';

interface Fields {
  Title1: Field<string>;
  Text1: Field<string>;
  Image1: ImageField;
  Link1: LinkField;
  Title2: Field<string>;
  Text2: Field<string>;
  Image2: ImageField;
  Link2: LinkField;
  Title3: Field<string>;
  Text3: Field<string>;
  Image3: ImageField;
  Link3: LinkField;
  Title4: Field<string>;
  Text4: Field<string>;
  Image4: ImageField;
  Link4: LinkField;
}

export type FourColumnCtaProps = {
  params: { [key: string]: string };
  fields: Fields;
};

export const Default = (props: FourColumnCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;

  const Column = ({
    image,
    title,
    text,
    link,
    delay,
  }: {
    image: ImageField;
    title: Field<string>;
    text: Field<string>;
    link: LinkField;
    delay?: number;
  }) => {
    const [isVisible, domRef] = useVisibility(delay);
    return (
      <div
        className={`col-sm-12 col-lg-3 ${
          !isPageEditing ? `fade-section ${isVisible ? 'is-visible' : ''}` : ''
        }`}
        ref={domRef}
      >
        <Link field={link}>
          <div className="content-wrapper">
            <NextImage field={image} width={300} height={300} />
            <div className="text-wrapper">
              <h2>
                <Text field={title} />
              </h2>
              <p>
                <Text field={text} />
              </p>
            </div>
          </div>
        </Link>
      </div>
    );
  };

  return (
    <div
      className={`component component-spaced four-column-cta ${sxaStyles}`}
      id={id ? id : undefined}
    >
      <div className="container">
        <div className="row">
          <Column
            image={props.fields.Image1}
            title={props.fields.Title1}
            text={props.fields.Text1}
            link={props.fields.Link1}
          />
          <Column
            image={props.fields.Image2}
            title={props.fields.Title2}
            text={props.fields.Text2}
            link={props.fields.Link2}
            delay={500}
          />
          <Column
            image={props.fields.Image3}
            title={props.fields.Title3}
            text={props.fields.Text3}
            link={props.fields.Link3}
            delay={1000}
          />
          <Column
            image={props.fields.Image4}
            title={props.fields.Title4}
            text={props.fields.Text4}
            link={props.fields.Link4}
            delay={1500}
          />
        </div>
      </div>
    </div>
  );
};

/* ---------------- Roto-Rooter variants ---------------- */

type RRItem = { title?: Field<string>; text?: Field<string>; image?: ImageField; link?: LinkField };
const rrItems = (f: Fields): RRItem[] => [
  { title: f.Title1, text: f.Text1, image: f.Image1, link: f.Link1 },
  { title: f.Title2, text: f.Text2, image: f.Image2, link: f.Link2 },
  { title: f.Title3, text: f.Text3, image: f.Image3, link: f.Link3 },
  { title: f.Title4, text: f.Text4, image: f.Image4, link: f.Link4 },
];
const rrHas = (v?: { value?: unknown }): boolean => !!v?.value;
const rrHasLink = (l?: LinkField): boolean => !!l?.value?.href;

const RRChev = (): JSX.Element => (
  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
    <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3" />
  </svg>
);

/* RotoRooterTiles: a row of four lilac rounded tiles, each a centered uppercase link with a chevron. */
export const RotoRooterTiles = (props: FourColumnCtaProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const items = rrItems(props.fields ?? ({} as Fields)).filter((it) => rrHas(it.title) || isEditing);
  // Heading: the section heading, only on the derived FourColumnCtaRotoRooter template (R22 extend)
  const heading = (props.fields as (Fields & { Heading?: Field<string> }) | undefined)?.Heading;
  return (
    <div className={`component four-column-cta rr-4col rr-4col--tiles ${props.params?.styles || ''}`.trim()} id={id ? id : undefined}>
      <div className="container">
        {(heading?.value || (isEditing && heading)) && (
          <h2 className="rr-4col__heading">
            <Text field={heading} />
          </h2>
        )}
        <div className="rr-4col__tiles">
          {items.map((it, i) =>
            rrHasLink(it.link) && !isEditing ? (
              <Link key={i} field={it.link as LinkField} className="rr-4col__tile" showLinkTextWithChildrenPresent={false}>
                <h3 className="rr-4col__tile-title">
                  {it.title?.value}
                  <RRChev />
                </h3>
              </Link>
            ) : (
              <div key={i} className="rr-4col__tile">
                <h3 className="rr-4col__tile-title">
                  <Text field={it.title} />
                </h3>
                {isEditing && <Link field={it.link ?? { value: {} }} />}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};

/* RotoRooterLogos: lilac band, three columns: award logos under Title2, a member list (Title1 / Text1), licenses with gold stars (Title4 / Text4). */
export const RotoRooterLogos = (props: FourColumnCtaProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const f = props.fields ?? ({} as Fields);
  const logos = rrItems(f).filter((it) => it.image?.value?.src || isEditing);
  const rich = f as Fields & { RichText1?: Field<string>; RichText4?: Field<string> };
  return (
    <div className={`component four-column-cta rr-4col rr-4col--logos ${props.params?.styles || ''}`.trim()} id={id ? id : undefined}>
      <div className="container rr-4col__cols">
        <div className="rr-4col__col">
          {(rrHas(f.Title2) || isEditing) && (
            <h2 className="rr-4col__title">
              <Text field={f.Title2} />
            </h2>
          )}
          <div className="rr-4col__logos">
            {logos.map((it, i) => {
              const img = <NextImage field={it.image} className="rr-4col__logo" width={140} height={140} />;
              return rrHasLink(it.link) && !isEditing ? (
                <Link key={i} field={it.link as LinkField} className="rr-4col__logo-link" showLinkTextWithChildrenPresent={false}>
                  {img}
                </Link>
              ) : (
                <span key={i} className="rr-4col__logo-link">
                  {img}
                  {isEditing && <Link field={it.link ?? { value: {} }} />}
                </span>
              );
            })}
          </div>
          {/* the linked logos' names as text links below the row */}
          {!isEditing && logos.some((it) => rrHasLink(it.link) && it.link?.value?.text) && (
            <p className="rr-4col__captions">
              {logos
                .filter((it) => rrHasLink(it.link) && it.link?.value?.text)
                .map((it, i) => (
                  <Link key={i} field={it.link as LinkField} className="rr-4col__caption" />
                ))}
            </p>
          )}
        </div>
        <div className="rr-4col__col">
          <h2 className="rr-4col__title">
            <Text field={f.Title1} />
          </h2>
          {/* RichText1 / RichText4: formatted columns on the derived FourColumnCtaRotoRooter template (R22 extend); Text1 / Text4 otherwise */}
          {rich.RichText1?.value || (isEditing && rich.RichText1) ? (
            <RichText field={rich.RichText1} className="rr-4col__rich rr-4col__rich--dot" />
          ) : (
            (rrHas(f.Text1) || isEditing) && (
              <p className="rr-4col__text rr-4col__text--dot">
                <Text field={f.Text1} />
              </p>
            )
          )}
        </div>
        <div className="rr-4col__col">
          <h2 className="rr-4col__title">
            <Text field={f.Title4} />
          </h2>
          {rich.RichText4?.value || (isEditing && rich.RichText4) ? (
            <RichText field={rich.RichText4} className="rr-4col__rich rr-4col__rich--star" />
          ) : (
            (rrHas(f.Text4) || isEditing) && (
              <p className="rr-4col__text rr-4col__text--star">
                <Text field={f.Text4} />
              </p>
            )
          )}
        </div>
      </div>
    </div>
  );
};

/* RotoRooter: the client's base Four Column CTA look (link tiles). */
export const RotoRooter = (props: FourColumnCtaProps): JSX.Element => <RotoRooterTiles {...props} />;
