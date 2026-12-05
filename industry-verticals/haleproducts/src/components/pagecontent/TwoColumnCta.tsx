'use client';

import { JSX } from 'react';
import {
  Field,
  ImageField,
  LinkField,
  Text,
  RichText,
  RichTextField,
  Link,
  useSitecore,
  Placeholder,
  NextImage,
} from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';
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
  Heading?: Field<string>;
  Intro?: RichTextField;
}

export type TwoColumnCtaProps = ComponentProps & {
  params: { [key: string]: string };
  fields: Fields;
};

export const Default = (props: TwoColumnCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;

  const Column = ({
    image,
    title,
    text,
    link,
    placeholder,
    delay,
  }: {
    image: ImageField;
    title: Field<string>;
    text: Field<string>;
    link: LinkField;
    placeholder: string;
    delay?: number;
  }) => {
    const [isVisible, domRef] = useVisibility(delay);
    const buttonStyle = props.params?.ButtonStyle
      ? `button-${props.params.ButtonStyle.toLowerCase()}`
      : 'button-main';

    return (
      <div
        className={`col-sm-12 col-lg-6 ${
          !isPageEditing ? `fade-section ${isVisible ? 'is-visible' : ''}` : ''
        }`}
        ref={domRef}
      >
        <div className="content-wrapper">
          <NextImage field={image} width={800} height={800} />
          {(isPageEditing || title?.value) && (
            <h2>
              <Text field={title} />
            </h2>
          )}
          {(isPageEditing || text?.value) && (
            <p>
              <Text field={text} />
            </p>
          )}
          {(isPageEditing || link?.value?.href) && (
            <Link field={link} className={`button ${buttonStyle}`} />
          )}
          <Placeholder name={placeholder} rendering={props.rendering} />
        </div>
      </div>
    );
  };

  return (
    <div className={`component two-column-cta pb-5 ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        <div className="row">
          <Column
            image={props.fields.Image1}
            title={props.fields.Title1}
            text={props.fields.Text1}
            link={props.fields.Link1}
            placeholder="two-col-placeholder-left"
            delay={0}
          />
          <Column
            image={props.fields.Image2}
            title={props.fields.Title2}
            text={props.fields.Text2}
            link={props.fields.Link2}
            placeholder="two-col-placeholder-right"
            delay={500}
          />
        </div>
      </div>
    </div>
  );
};

/* Hale two cards: optional centered heading + intro (TwoColumnCtaHale fields), then two cards (photo, title, text, black button) */
const HaleTwoColumnView = ({
  props,
  centered,
}: {
  props: TwoColumnCtaProps;
  centered: boolean;
}): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const f = props.fields;
  const cards = [
    { image: f?.Image1, title: f?.Title1, text: f?.Text1, link: f?.Link1 },
    { image: f?.Image2, title: f?.Title2, text: f?.Text2, link: f?.Link2 },
  ];
  const showHead = centered && (isPageEditing || f?.Heading?.value || f?.Intro?.value);

  return (
    <div
      className={`component two-column-cta variant-hale ${centered ? 'variant-hale-centered' : ''} ${
        props.params?.styles || ''
      }`}
      id={id ? id : undefined}
    >
      <div className="hale-container">
        {showHead && (
          <div className="hale-two-col-head">
            {(isPageEditing || f?.Heading?.value) && (
              <h2 className="hale-two-col-heading">
                <Text field={f?.Heading} />
              </h2>
            )}
            {(isPageEditing || f?.Intro?.value) && (
              <RichText field={f?.Intro} className="hale-two-col-intro" />
            )}
          </div>
        )}
        <div className="hale-two-col-cards">
          {cards.map((c, i) => (
            <div className="hale-two-col-card" key={i}>
              {(isPageEditing || c.image?.value?.src) && (
                <div className="hale-two-col-media">
                  <NextImage field={c.image} width={1228} height={920} />
                </div>
              )}
              {(isPageEditing || c.title?.value) && (
                <h3 className="hale-two-col-title">
                  <Text field={c.title} />
                </h3>
              )}
              {(isPageEditing || c.text?.value) && (
                <p className="hale-two-col-text">
                  <Text field={c.text} />
                </p>
              )}
              {(isPageEditing || c.link?.value?.href) && (
                <Link field={c.link} className="hale-btn hale-btn-dark" />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* Hale variant: two cards side by side */
export const Hale = (props: TwoColumnCtaProps): JSX.Element => (
  <HaleTwoColumnView props={props} centered={false} />
);

/* HaleCentered variant: Fire & Rescue "Innovation", centered heading and intro above two cards */
export const HaleCentered = (props: TwoColumnCtaProps): JSX.Element => (
  <HaleTwoColumnView props={props} centered />
);
