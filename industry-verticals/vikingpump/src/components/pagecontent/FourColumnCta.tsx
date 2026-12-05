'use client';

import { JSX } from 'react';
import {
  Field,
  ImageField,
  LinkField,
  Text,
  RichText,
  Link,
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

/* VikingPump variant: 2x2 segment cards (Industrial / Energy / Hygienic / Transport), each in its own measured colour:
   title + round product thumbnail, text, divider, "Go to Viking TV" (VideoLinkN, extended template) and a solid button. */
type VikingPumpFields = Fields & {
  VideoLink1?: LinkField;
  VideoLink2?: LinkField;
  VideoLink3?: LinkField;
  VideoLink4?: LinkField;
  Body1?: Field<string>;
  Body2?: Field<string>;
  Body3?: Field<string>;
  Body4?: Field<string>;
};

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
    <rect x="2.5" y="4.5" width="19" height="15" rx="4" fill="none" stroke="currentColor" strokeWidth="1.6" />
    <path d="m10 9 5 3-5 3z" fill="currentColor" />
  </svg>
);

const VikingPumpSegments = (props: FourColumnCtaProps): JSX.Element | null => {
  const id = props.params?.RenderingIdentifier;
  const { page } = useSitecore();
  const isPageEditing = !!page?.mode?.isEditing;
  const sxaStyles = `${props.params?.styles || ''}`;
  const f = props.fields as VikingPumpFields | undefined;

  if (!f) {
    return isPageEditing ? (
      <div className={`component four-column-cta variant-viking-pump ${sxaStyles}`}>
        <div className="container">Four Column CTA: choose a datasource</div>
      </div>
    ) : null;
  }

  const cards = [
    { image: f.Image1, title: f.Title1, text: f.Text1, link: f.Link1, video: f.VideoLink1, body: f.Body1 },
    { image: f.Image2, title: f.Title2, text: f.Text2, link: f.Link2, video: f.VideoLink2, body: f.Body2 },
    { image: f.Image3, title: f.Title3, text: f.Text3, link: f.Link3, video: f.VideoLink3, body: f.Body3 },
    { image: f.Image4, title: f.Title4, text: f.Text4, link: f.Link4, video: f.VideoLink4, body: f.Body4 },
  ];

  return (
    <section className={`component four-column-cta variant-viking-pump ${sxaStyles}`} id={id || undefined}>
      <div className="container">
        <div className="vp-segments">
          {cards.map((c, i) => (
            <div className={`vp-segment vp-segment--${i + 1}`} key={i}>
              <div className="vp-segment__head">
                {(isPageEditing || c.title?.value) && (
                  <h3 className="vp-segment__title">
                    {!isPageEditing && c.link?.value?.href ? (
                      <Link field={c.link} className="vp-segment__title-link">
                        <Text field={c.title} />
                      </Link>
                    ) : (
                      <Text field={c.title} />
                    )}
                  </h3>
                )}
                {(isPageEditing || c.image?.value?.src) && (
                  <NextImage field={c.image} width={96} height={96} className="vp-segment__thumb" />
                )}
              </div>
              {c.body?.value || (isPageEditing && !c.text?.value) ? (
                <RichText field={c.body} className="vp-segment__text" />
              ) : (
                (isPageEditing || c.text?.value) && (
                  <p className="vp-segment__text">
                    <Text field={c.text} />
                  </p>
                )
              )}
              <div className="vp-segment__foot">
                {(isPageEditing || c.video?.value?.href) && (
                  <span className="vp-segment__video">
                    <PlayIcon />
                    <Link field={c.video as LinkField} />
                  </span>
                )}
                {(isPageEditing || c.link?.value?.href) && (
                  <Link field={c.link} className="vp-segment__button" />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export const VikingPump = (props: FourColumnCtaProps): JSX.Element | null => <VikingPumpSegments {...props} />;

export const VikingPumpSegmentCards = (props: FourColumnCtaProps): JSX.Element | null => (
  <VikingPumpSegments {...props} />
);
