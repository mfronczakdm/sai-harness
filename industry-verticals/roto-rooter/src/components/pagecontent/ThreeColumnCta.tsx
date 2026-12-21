'use client';

import { JSX } from 'react';
import {
  Field,
  ImageField,
  Text,
  LinkField,
  Link,
  useSitecore,
  NextImage,
} from '@sitecore-content-sdk/nextjs';
import useVisibility from 'src/hooks/useVisibility';

interface Fields {
  Text1: Field<string>;
  SubText1: Field<string>;
  Image1: ImageField;
  Link1: LinkField;
  Text2: Field<string>;
  SubText2: Field<string>;
  Image2: ImageField;
  Link2: LinkField;
  Text3: Field<string>;
  SubText3: Field<string>;
  Image3: ImageField;
  Link3: LinkField;
}

export type ThreeColumnCtaProps = {
  params: { [key: string]: string };
  fields: Fields;
};

export const Default = (props: ThreeColumnCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;

  const Column = ({
    image,
    text,
    subText,
    link,
    delay,
  }: {
    image: ImageField;
    text: Field<string>;
    subText: Field<string>;
    link: LinkField;
    delay?: number;
  }) => {
    const [isVisible, domRef] = useVisibility(delay);
    const buttonStyle = props.params?.ButtonStyle
      ? `button-${props.params.ButtonStyle.toLowerCase()}`
      : 'button-main';

    return (
      <div
        className={`col-sm-12 col-lg-4 ${
          !isPageEditing ? `fade-section ${isVisible ? 'is-visible' : ''}` : ''
        } `}
        ref={domRef}
      >
        <div className="content-wrapper">
          <NextImage field={image} width={400} height={400} />
          <h2>
            <Text field={text} />
          </h2>
          <p>
            <Text field={subText} />
          </p>
          {(isPageEditing || link?.value?.href) && (
            <Link field={link} className={`button ${buttonStyle}`} />
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className={`component component-spaced three-column-cta ${sxaStyles}`}
      id={id ? id : undefined}
    >
      <div className="container">
        <div className="row">
          <Column
            image={props.fields.Image1}
            text={props.fields.Text1}
            subText={props.fields.SubText1}
            link={props.fields.Link1}
          />
          <Column
            image={props.fields.Image2}
            text={props.fields.Text2}
            subText={props.fields.SubText2}
            link={props.fields.Link2}
            delay={500}
          />
          <Column
            image={props.fields.Image3}
            text={props.fields.Text3}
            subText={props.fields.SubText3}
            link={props.fields.Link3}
            delay={1000}
          />
        </div>
      </div>
    </div>
  );
};

export const WithIcons = (props: ThreeColumnCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;

  const Column = ({
    image,
    text,
    subText,
    link,
    delay,
  }: {
    image: ImageField;
    text: Field<string>;
    subText: Field<string>;
    link: LinkField;
    delay?: number;
  }) => {
    const [isVisible, domRef] = useVisibility(delay);
    return (
      <div
        className={`col-sm-12 col-lg-4 ${
          !isPageEditing ? `fade-section ${isVisible ? 'is-visible' : ''}` : ''
        } `}
        ref={domRef}
      >
        <Link field={link} className="wrapper-link">
          <div className="content-wrapper">
            <div className="image-wrapper mb-5">
              <NextImage field={image} width={32} height={32} />
            </div>
            <h2>
              <Text field={text} />
            </h2>
            <p>
              <Text field={subText} />
            </p>
          </div>
        </Link>
      </div>
    );
  };

  return (
    <div
      className={`component component-spaced three-column-cta with-icons ${sxaStyles}`}
      id={id ? id : undefined}
    >
      <div className="container">
        <div className="row gx-0">
          <Column
            image={props.fields.Image1}
            text={props.fields.Text1}
            subText={props.fields.SubText1}
            link={props.fields.Link1}
          />
          <Column
            image={props.fields.Image2}
            text={props.fields.Text2}
            subText={props.fields.SubText2}
            link={props.fields.Link2}
            delay={500}
          />
          <Column
            image={props.fields.Image3}
            text={props.fields.Text3}
            subText={props.fields.SubText3}
            link={props.fields.Link3}
            delay={1000}
          />
        </div>
      </div>
    </div>
  );
};

export const WithIconsCompact = (props: ThreeColumnCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;

  const Column = ({
    image,
    text,
    subText,
    link,
    delay,
  }: {
    image: ImageField;
    text: Field<string>;
    subText: Field<string>;
    link: LinkField;
    delay?: number;
  }) => {
    const [isVisible, domRef] = useVisibility(delay);
    return (
      <div
        className={`col-sm-12 col-lg-4 ${
          !isPageEditing ? `fade-section ${isVisible ? 'is-visible' : ''}` : ''
        } `}
        ref={domRef}
      >
        <Link field={link} className="wrapper-link">
          <div className="content-wrapper">
            <div className="d-flex align-items-center gap-3 mb-4">
              <div className="image-wrapper">
                <NextImage field={image} width={32} height={32} />
              </div>
              <h2 className="eyebrow-accent mb-0 mt-2">
                <Text field={text} />
              </h2>
            </div>
            <p>
              <Text field={subText} />
            </p>
          </div>
        </Link>
      </div>
    );
  };

  return (
    <div
      className={`component component-spaced three-column-cta with-icons with-icons-compact ${sxaStyles}`}
      id={id ? id : undefined}
    >
      <div className="container">
        <div className="row gx-0">
          <Column
            image={props.fields.Image1}
            text={props.fields.Text1}
            subText={props.fields.SubText1}
            link={props.fields.Link1}
          />
          <Column
            image={props.fields.Image2}
            text={props.fields.Text2}
            subText={props.fields.SubText2}
            link={props.fields.Link2}
            delay={500}
          />
          <Column
            image={props.fields.Image3}
            text={props.fields.Text3}
            subText={props.fields.SubText3}
            link={props.fields.Link3}
            delay={1000}
          />
        </div>
      </div>
    </div>
  );
};

/* ---------------- Roto-Rooter variant ---------------- */

type RRCol = { image?: ImageField; text?: Field<string>; subText?: Field<string>; link?: LinkField };

const rrHasLink = (l?: LinkField): boolean => !!l?.value?.href || !!l?.value?.text;
/** An icon is a small picture (the editor's upload size): the column becomes an icon step instead of a photo card. */
const isIcon = (img?: ImageField): boolean => {
  const w = Number(img?.value?.width ?? 0);
  return w > 0 && w <= 160;
};

/* RotoRooter: photo cards (photo, navy category chip, linked uppercase title) or, with icons, centered icon steps. */
export const RotoRooter = (props: ThreeColumnCtaProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const f = props.fields ?? ({} as Fields);
  const cols: RRCol[] = [
    { image: f.Image1, text: f.Text1, subText: f.SubText1, link: f.Link1 },
    { image: f.Image2, text: f.Text2, subText: f.SubText2, link: f.Link2 },
    { image: f.Image3, text: f.Text3, subText: f.SubText3, link: f.Link3 },
  ];
  const icons = cols.some((c) => isIcon(c.image));
  // Heading: the section heading, only on the derived ThreeColumnCtaRotoRooter template (R22 extend)
  const heading = (f as Fields & { Heading?: Field<string> }).Heading;
  return (
    <div
      className={`component three-column-cta rr-3col rr-3col--${icons ? 'steps' : 'cards'} ${props.params?.styles || ''}`.trim()}
      id={id ? id : undefined}
    >
      <div className="container">
        {(heading?.value || (isEditing && heading)) && (
          <h2 className="rr-3col__heading">
            <Text field={heading} />
          </h2>
        )}
        <div className="rr-3col__grid">
          {cols.map((c, i) =>
            icons ? (
              <div key={i} className="rr-3col__step">
                {(c.image?.value?.src || isEditing) && (
                  <div className="rr-3col__icon">
                    <NextImage field={c.image} width={86} height={86} />
                  </div>
                )}
                <h3 className="rr-3col__title">
                  <Text field={c.text} />
                </h3>
                {(c.subText?.value || isEditing) && (
                  <p className="rr-3col__sub">
                    <Text field={c.subText} />
                  </p>
                )}
                {(rrHasLink(c.link) || isEditing) && <Link field={c.link ?? { value: {} }} className="rr-btn" />}
              </div>
            ) : (
              <article key={i} className="rr-3col__card">
                <div className="rr-3col__photo">
                  <NextImage field={c.image} width={416} height={200} />
                  {/* category chip: a link to the card's article (the chip has no link of its own) */}
                  {c.subText?.value && c.link?.value?.href && !isEditing ? (
                    <a className="rr-3col__chip" href={c.link.value.href} target={c.link.value.target || undefined}>
                      {c.subText.value}
                    </a>
                  ) : (
                    (c.subText?.value || isEditing) && (
                      <span className="rr-3col__chip">
                        <Text field={c.subText} />
                      </span>
                    )
                  )}
                </div>
                <h3 className="rr-3col__title">
                  {c.link?.value?.href && !isEditing ? (
                    <Link field={c.link} showLinkTextWithChildrenPresent={false}>
                      {c.text?.value}
                    </Link>
                  ) : (
                    <Text field={c.text} />
                  )}
                </h3>
                {isEditing && <Link field={c.link ?? { value: {} }} />}
              </article>
            )
          )}
        </div>
      </div>
    </div>
  );
};
