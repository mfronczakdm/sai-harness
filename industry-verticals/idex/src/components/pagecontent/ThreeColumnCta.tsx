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

/* Idex: the derived datasource template (ThreeColumnCtaIdex) adds an eyebrow per column and a band background image */
type IdexFields = Fields & {
  Eyebrow1?: Field<string>;
  Eyebrow2?: Field<string>;
  Eyebrow3?: Field<string>;
  BackgroundImage?: ImageField;
};

type IdexColumn = {
  key: string;
  eyebrow?: Field<string>;
  image: ImageField;
  text: Field<string>;
  subText: Field<string>;
  link: LinkField;
};

const idexColumns = (f: IdexFields | undefined): IdexColumn[] =>
  !f
    ? []
    : [
        { key: 'c1', eyebrow: f.Eyebrow1, image: f.Image1, text: f.Text1, subText: f.SubText1, link: f.Link1 },
        { key: 'c2', eyebrow: f.Eyebrow2, image: f.Image2, text: f.Text2, subText: f.SubText2, link: f.Link2 },
        { key: 'c3', eyebrow: f.Eyebrow3, image: f.Image3, text: f.Text3, subText: f.SubText3, link: f.Link3 },
      ];

/* Idex variant: white-outlined cards (photo, italic eyebrow, title, text, yellow button) over a full-band photo */
const IdexCardsBand = (props: ThreeColumnCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;
  const f = props.fields as IdexFields | undefined;
  const bg = f?.BackgroundImage?.value?.src;

  return (
    <div
      className={`component three-column-cta variant-idex variant-idex-cards ${sxaStyles}`}
      id={id ? id : undefined}
      style={bg ? { backgroundImage: `url("${bg}")` } : undefined}
    >
      {isPageEditing && (
        <div className="idex-bg-editor">
          <NextImage field={f?.BackgroundImage} width={160} height={90} />
        </div>
      )}
      <div className="idex-cards-row">
        {idexColumns(f).map((c) => (
          <div className="idex-card" key={c.key}>
            {(isPageEditing || c.image?.value?.src) && (
              <NextImage field={c.image} width={272} height={218} className="idex-card-image" />
            )}
            {(isPageEditing || c.eyebrow?.value) && (
              <p className="idex-card-eyebrow">
                <Text field={c.eyebrow} />
              </p>
            )}
            <Text field={c.text} tag="h3" className="idex-card-title" />
            {(isPageEditing || c.subText?.value) && (
              <p className="idex-card-text">
                <Text field={c.subText} />
              </p>
            )}
            {(isPageEditing || c.link?.value?.href) && (
              <Link field={c.link} className="idex-button idex-button-yellow" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const Idex = (props: ThreeColumnCtaProps): JSX.Element => <IdexCardsBand {...props} />;

export const IdexCards = (props: ThreeColumnCtaProps): JSX.Element => <IdexCardsBand {...props} />;

/* Idex variant: three edge-to-edge segment columns (blue, light blue, red): uppercase title, photo, text, link */
export const IdexSegments = (props: ThreeColumnCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div
      className={`component three-column-cta variant-idex variant-idex-segments ${sxaStyles}`}
      id={id ? id : undefined}
    >
      <div className="idex-segments-row">
        {idexColumns(props.fields).map((c, i) => (
          <div className={`idex-segment idex-segment-${i + 1}`} key={c.key}>
            <h2 className="idex-segment-title">
              {!isPageEditing && c.link?.value?.href ? (
                <Link field={c.link} showLinkTextWithChildrenPresent={false}>
                  <Text field={c.text} />
                </Link>
              ) : (
                <Text field={c.text} />
              )}
            </h2>
            {(isPageEditing || c.image?.value?.src) && (
              <NextImage field={c.image} width={480} height={240} className="idex-segment-image" />
            )}
            <div className="idex-segment-body">
              {(isPageEditing || c.subText?.value) && (
                <p className="idex-segment-text">
                  <Text field={c.subText} />
                </p>
              )}
              {(isPageEditing || c.link?.value?.href) && (
                <Link field={c.link} className="idex-text-link idex-text-link-white" />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
