'use client';

import { JSX } from 'react';
import {
  Field,
  ImageField,
  RichTextField,
  Text,
  RichText,
  useSitecore,
  NextImage,
} from '@sitecore-content-sdk/nextjs';

interface Fields {
  Title: Field<string>;
  Text: RichTextField;
  Image: ImageField;
}

export type AppPromoProps = {
  params: { [key: string]: string };
  fields: Fields;
};

export const Default = (props: AppPromoProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div className={`component app-promo ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        <div className="row row-gap-5 align-items-center g-5">
          <div className="col-lg-6 text-center text-lg-start">
            <h1 className="display-6 fw-bold mb-3">
              <Text field={props.fields.Title} />
            </h1>
            <div className="col-lg-10 fs-5">
              <RichText field={props.fields.Text} />
            </div>
          </div>
          <div className="col-md-10 mx-auto col-lg-6 image-wrapper">
            <NextImage
              field={props.fields.Image}
              className={`${isPageEditing ? 'd-block' : 'd-none'} mx-lg-auto img-fluid`}
              width={700}
              height={700}
            />
            <img
              src={props.fields.Image.value?.src}
              alt={props.fields.Image.value?.alt as string}
              loading="lazy"
              className={`${isPageEditing ? 'd-none' : 'd-block'} mx-lg-auto img-fluid`}
              style={{ transformOrigin: 'bottom' }}
            ></img>
          </div>
        </div>
      </div>
    </div>
  );
};

/* RotoRooterBanner: lilac app download band; big navy two-line title and tagline left, app picture right, flush with the band bottom. */
export const RotoRooterBanner = (props: AppPromoProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const f = props.fields ?? ({} as Fields);
  return (
    <div className={`component app-promo rr-app ${props.params?.styles || ''}`.trim()} id={id ? id : undefined}>
      <div className="container rr-app__row">
        <div className="rr-app__content">
          <h2 className="rr-app__title">
            <Text field={f.Title} />
          </h2>
          {(f.Text?.value || isEditing) && <RichText field={f.Text} className="rr-app__text" />}
        </div>
        <div className="rr-app__media">
          <NextImage field={f.Image} className="rr-app__img" width={520} height={260} />
        </div>
      </div>
    </div>
  );
};

/* RotoRooter: the client's base App Promo look (the app download band). */
export const RotoRooter = (props: AppPromoProps): JSX.Element => <RotoRooterBanner {...props} />;
