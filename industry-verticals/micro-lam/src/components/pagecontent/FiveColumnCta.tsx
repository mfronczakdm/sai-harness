'use client';

import { JSX } from 'react';
import {
  Field,
  ImageField,
  LinkField,
  Link,
  Text,
  useSitecore,
  NextImage,
} from '@sitecore-content-sdk/nextjs';
import useVisibility from 'src/hooks/useVisibility';

interface Fields {
  Text1: Field<string>;
  Image1: ImageField;
  Link1: LinkField;
  Text2: Field<string>;
  Image2: ImageField;
  Link2: LinkField;
  Text3: Field<string>;
  Image3: ImageField;
  Link3: LinkField;
  Text4: Field<string>;
  Image4: ImageField;
  Link4: LinkField;
  Text5: Field<string>;
  Image5: ImageField;
  Link5: LinkField;
}

export type FiveColumnCtaProps = {
  params: { [key: string]: string };
  fields: Fields;
};

export const Default = (props: FiveColumnCtaProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;

  const Column = ({
    image,
    text,
    link,
    delay,
  }: {
    image: ImageField;
    text: Field<string>;
    link: LinkField;
    delay?: number;
  }) => {
    const [isVisible, domRef] = useVisibility(delay);
    return (
      <div
        className={`col ${!isPageEditing ? `fade-section ${isVisible ? 'is-visible' : ''}` : ''} `}
        ref={domRef}
      >
        <Link field={link}>
          <div className="image-container">
            <NextImage field={image} className="d-block w-100 h-100" width={200} height={200} />
          </div>
        </Link>
        <div className="text-container">
          <Text field={text} />
        </div>
      </div>
    );
  };

  return (
    <div
      className={`component component-spaced five-column-cta ${sxaStyles}`}
      id={id ? id : undefined}
    >
      <div className="container">
        <div className="row row-cols-2 row-cols-sm-3 row-cols-lg-5 row-gap-3 gx-5 justify-content-center">
          <Column image={props.fields.Image1} text={props.fields.Text1} link={props.fields.Link1} />
          <Column
            image={props.fields.Image2}
            text={props.fields.Text2}
            link={props.fields.Link2}
            delay={500}
          />
          <Column
            image={props.fields.Image3}
            text={props.fields.Text3}
            link={props.fields.Link3}
            delay={1000}
          />
          <Column
            image={props.fields.Image4}
            text={props.fields.Text4}
            link={props.fields.Link4}
            delay={1500}
          />
          <Column
            image={props.fields.Image5}
            text={props.fields.Text5}
            link={props.fields.Link5}
            delay={2000}
          />
        </div>
      </div>
    </div>
  );
};

const renderMicroLam = (props: FiveColumnCtaProps, variantClass: string) => {
  const id = props.params.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;
  const f = props.fields;
  const columns = [
    { n: 1, image: f?.Image1, text: f?.Text1, link: f?.Link1 },
    { n: 2, image: f?.Image2, text: f?.Text2, link: f?.Link2 },
    { n: 3, image: f?.Image3, text: f?.Text3, link: f?.Link3 },
    { n: 4, image: f?.Image4, text: f?.Text4, link: f?.Link4 },
    { n: 5, image: f?.Image5, text: f?.Text5, link: f?.Link5 },
  ];

  return (
    <div className={`component five-column-cta ${variantClass} ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        <div className="row row-cols-2 row-cols-sm-3 row-cols-lg-5 row-gap-4 justify-content-center">
          {columns.map((c) => {
            const body = (
              <>
                <div className="ml-icon">
                  <NextImage field={c.image} width={200} height={200} />
                </div>
                <p className="ml-label">
                  <Text field={c.text} />
                </p>
              </>
            );
            return (
              <div className="col text-center" key={c.n}>
                {c.link?.value?.href ? (
                  <Link field={c.link} className="ml-icon-link">
                    {body}
                  </Link>
                ) : (
                  body
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// Micro-LAM industries row: dark band, five centred columns, a picture above an uppercase light Roboto label.
export const MicroLam = (props: FiveColumnCtaProps): JSX.Element =>
  renderMicroLam(props, 'variant-micro-lam');

// Micro-LAM industry icons: same row with small line icons instead of pictures.
export const MicroLamIcons = (props: FiveColumnCtaProps): JSX.Element =>
  renderMicroLam(props, 'variant-micro-lam variant-micro-lam-icons');
