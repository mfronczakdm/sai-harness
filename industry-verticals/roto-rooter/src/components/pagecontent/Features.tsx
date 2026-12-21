'use client';

import { JSX } from 'react';
import {
  Field,
  ImageField,
  Link,
  LinkField,
  NextImage,
  RichText,
  RichTextField,
  Text,
  useSitecore,
} from '@sitecore-content-sdk/nextjs';

interface Fields {
  Eyebrow: Field<string>;
  Text: RichTextField;
  Link: LinkField;
  Image1: ImageField;
  Title1: Field<string>;
  Text1: Field<string>;
  Title2: Field<string>;
  Text2: Field<string>;
}

export type FeaturesProps = {
  params: { [key: string]: string };
  fields: Fields;
};

export const Default = (props: FeaturesProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div className={`component features component-spaced ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        <div className="info">
          <div className="eyebrow-accent">
            <Text field={props.fields?.Eyebrow} />
          </div>
          <div className="tagline">
            <RichText field={props.fields?.Text} />
          </div>
          <div className="button button-main">
            <Link field={props.fields?.Link} />
          </div>
        </div>
        <div className="items">
          <div className="item left">
            <div className="icon">
              <NextImage field={props.fields?.Image1} width={32} height={32} />
            </div>
            <div className="title">
              <Text field={props.fields?.Title1} />
            </div>
            <p className="subtitle">
              <Text field={props.fields?.Text1} />
            </p>
          </div>
          <div className="item right">
            <div className="title">
              <Text field={props.fields?.Title2} />
            </div>
            <p className="subtitle">
              <Text field={props.fields?.Text2} />
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Roto-Rooter variants ---------------- */

type RRFeaturesProps = FeaturesProps & { fields: Partial<Fields> & { Image2?: ImageField } };

const RRPros = ({ props }: { props: RRFeaturesProps }): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const f = props.fields ?? {};
  const img1 = !!f.Image1?.value?.src;
  const img2 = !!f.Image2?.value?.src;
  return (
    <div
      className={`component features rr-pros${img2 || isEditing ? '' : ' rr-pros--single'} ${props.params?.styles || ''}`.trim()}
      id={id ? id : undefined}
    >
      <div className="container rr-pros__row">
        <div className="rr-pros__content">
          <h2 className="rr-pros__title">
            <Text field={f.Eyebrow} />
          </h2>
          <RichText field={f.Text} className="rr-pros__text" />
          {isEditing && <Link field={f.Link ?? { value: {} }} className="rr-pros__edit-link" />}
        </div>
        <div className={`rr-pros__media${img2 || isEditing ? ' rr-pros__media--two' : ''}`}>
          {(img1 || isEditing) && <NextImage field={f.Image1} className="rr-pros__img rr-pros__img--1" width={440} height={330} />}
          {(img2 || isEditing) && <NextImage field={f.Image2} className="rr-pros__img rr-pros__img--2" width={450} height={330} />}
        </div>
      </div>
    </div>
  );
};

/* RotoRooterPros: "Leave plumbing to the Pros"; navy heading, headed paragraphs with red underlines, two staggered photos right. */
export const RotoRooterPros = (props: RRFeaturesProps): JSX.Element => <RRPros props={props} />;

/* RotoRooter: the client's base Features look (same structure). */
export const RotoRooter = (props: RRFeaturesProps): JSX.Element => <RRPros props={props} />;
