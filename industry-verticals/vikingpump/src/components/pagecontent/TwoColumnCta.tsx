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

/* VikingPump variant: optional section heading, then two photo cards with a dark overlay, centred slab title and a blue button */
type VikingPumpFields = Fields & { Title?: Field<string> };

const VikingPumpCards = (props: TwoColumnCtaProps): JSX.Element | null => {
  const id = props.params?.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = !!page?.mode?.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;
  const f = props.fields as VikingPumpFields | undefined;

  if (!f) {
    return isPageEditing ? (
      <div className={`component two-column-cta variant-viking-pump ${sxaStyles}`}>
        <div className="container">Two Column CTA: choose a datasource</div>
      </div>
    ) : null;
  }

  const cards = [
    { image: f.Image1, title: f.Title1, link: f.Link1 },
    { image: f.Image2, title: f.Title2, link: f.Link2 },
  ];

  return (
    <section className={`component two-column-cta variant-viking-pump ${sxaStyles}`} id={id || undefined}>
      <div className="container">
        {(isPageEditing || f.Title?.value) && (
          <h2 className="vp-two-col__heading">
            <Text field={f.Title} />
          </h2>
        )}
        <div className="vp-two-col__row">
          {cards.map((c, i) => (
            <div className="vp-two-col__card" key={i}>
              {(isPageEditing || c.image?.value?.src) && (
                <NextImage field={c.image} width={800} height={800} className="vp-two-col__image" />
              )}
              <div className="vp-two-col__overlay">
                {(isPageEditing || c.title?.value) && (
                  <h3 className="vp-two-col__title">
                    <Text field={c.title} />
                  </h3>
                )}
                {(isPageEditing || c.link?.value?.href) && (
                  <Link field={c.link} className="vp-two-col__button" />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export const VikingPump = (props: TwoColumnCtaProps): JSX.Element | null => <VikingPumpCards {...props} />;

export const VikingPumpOverlay = (props: TwoColumnCtaProps): JSX.Element | null => <VikingPumpCards {...props} />;
