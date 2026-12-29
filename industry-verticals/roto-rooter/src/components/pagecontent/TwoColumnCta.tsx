'use client';

import { JSX } from 'react';
import {
  Field,
  ImageField,
  LinkField,
  Text,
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

/* ---------------- Roto-Rooter variants ---------------- */

type RRCard = { image?: ImageField; title?: Field<string>; text?: Field<string>; link?: LinkField };

/** One promo card: navy title bar, photo, red button over the photo's bottom edge; Text (optional) under the title. */
const PromoCard = ({ c, isEditing }: { c: RRCard; isEditing: boolean }): JSX.Element => (
  <li className="rr-two__card">
    <h2 className="rr-two__title">
      <Text field={c.title} />
    </h2>
    {(c.text?.value || isEditing) && (
      <p className="rr-two__text">
        <Text field={c.text} />
      </p>
    )}
    <div className="rr-two__media">
      <NextImage field={c.image} className="rr-two__img" width={526} height={294} />
    </div>
    {(c.link?.value?.href || isEditing) && <Link field={c.link ?? { value: {} }} className="rr-btn rr-two__btn" />}
  </li>
);

/* RotoRooterPromoCards: two rounded promo cards side by side (financing, inspection): navy title bar, photo, red button. */
export const RotoRooterPromoCards = (props: TwoColumnCtaProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const f = props.fields ?? ({} as Partial<Fields>);
  const cards: RRCard[] = [
    { image: f.Image1, title: f.Title1, text: f.Text1, link: f.Link1 },
    { image: f.Image2, title: f.Title2, text: f.Text2, link: f.Link2 },
  ];
  return (
    <div className={`component two-column-cta rr-two ${props.params?.styles || ''}`.trim()} id={id ? id : undefined}>
      <ul className="container rr-two__cards">
        {cards.map((c, i) => (
          <PromoCard key={i} c={c} isEditing={isEditing} />
        ))}
      </ul>
    </div>
  );
};

/* RotoRooter: the client's base two-card look. */
export const RotoRooter = (props: TwoColumnCtaProps): JSX.Element => <RotoRooterPromoCards {...props} />;
