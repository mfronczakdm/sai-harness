'use client';

// HeroSlider: full-bleed hero slider on the Carousel datasource template (children = slides with Title, Text, Image, Link, Video).
// A separate rendering because the shared Carousel rendering's datasource template is a branch this environment lacks.
import { useState, JSX } from 'react';
import {
  ComponentParams,
  ComponentRendering,
  Field,
  ImageField,
  RichTextField,
  LinkField,
  Text,
  Link,
  RichText,
  useSitecore,
  NextImage,
} from '@sitecore-content-sdk/nextjs';

interface SlideFields {
  Title: Field<string>;
  Text: RichTextField;
  Image: ImageField;
  Link: LinkField;
  Video: ImageField;
}

export type HeroSlideProps = {
  id: string;
  fields: SlideFields;
};

export interface HeroSliderProps {
  rendering: ComponentRendering & { params: ComponentParams };
  params: ComponentParams;
  fields: {
    items: HeroSlideProps[];
  };
}

const HaleArrow = ({ dir }: { dir: 'left' | 'right' }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d={dir === 'right' ? 'M3 8h10M9 4l4 4-4 4' : 'M13 8H3M7 4L3 8l4 4'}
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/* Hale hero: full-bleed photo or video, uppercase heading, text and a white button bottom-left; arrows bottom-right */
export const HaleHeroView = ({
  props,
  variantClass,
}: {
  props: HeroSliderProps;
  variantClass: string;
}): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const [index, setIndex] = useState(0);
  const { page } = useSitecore();
  const isPageEditing = page.mode.isEditing;
  const items = props.fields?.items ?? [];
  const count = items.length;
  const go = (step: number) => setIndex((i) => (count ? (i + step + count) % count : 0));

  return (
    <section
      className={`component carousel hero-slider hale-hero ${variantClass} ${props.params?.styles || ''}`}
      id={id ? id : undefined}
    >
      <div className="hale-hero-track">
        {items.map((item, i) => (
          <div key={item.id ?? i} className={`hale-hero-slide ${i === index ? 'active' : ''}`}>
            <div className="hale-hero-media">
              {!isPageEditing && item.fields?.Video?.value?.src ? (
                <video autoPlay loop muted playsInline poster={item.fields.Image?.value?.src}>
                  <source src={item.fields.Video.value.src} />
                </video>
              ) : isPageEditing ? (
                <NextImage field={item.fields?.Image} width={1920} height={938} priority={i === 0} />
              ) : (
                item.fields?.Image?.value?.src && (
                  <div
                    className="hale-hero-bg"
                    role="img"
                    aria-label={String(item.fields.Image.value.alt ?? '')}
                    style={{ backgroundImage: `url("${item.fields.Image.value.src}")` }}
                  />
                )
              )}
            </div>
            <div className="hale-hero-content">
              {(isPageEditing || item.fields?.Title?.value) && (
                <h1 className="hale-hero-title">
                  <Text field={item.fields?.Title} />
                </h1>
              )}
              {(isPageEditing || item.fields?.Text?.value) && (
                <RichText field={item.fields?.Text} className="hale-hero-text" />
              )}
              {(isPageEditing || item.fields?.Link?.value?.href) && (
                <Link field={item.fields?.Link} className="hale-btn hale-btn-light">
                  {item.fields?.Link?.value?.text}
                  <HaleArrow dir="right" />
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
      {count > 1 && (
        <div className="hale-hero-controls">
          <button type="button" className="hale-hero-arrow" onClick={() => go(-1)} aria-label="Previous slide">
            <HaleArrow dir="left" />
          </button>
          <button type="button" className="hale-hero-arrow" onClick={() => go(1)} aria-label="Next slide">
            <HaleArrow dir="right" />
          </button>
        </div>
      )}
    </section>
  );
};

/* Hale variant: the Hale hero slider */
export const Hale = (props: HeroSliderProps): JSX.Element => (
  <HaleHeroView props={props} variantClass="variant-hale" />
);

/* HaleHero variant: Home and Structural hero (measured: 696px tall, content left at 64px, heading 60px uppercase) */
export const HaleHero = (props: HeroSliderProps): JSX.Element => (
  <HaleHeroView props={props} variantClass="variant-hale variant-hale-hero" />
);

/* Default variant: the same slider with the base styling */
export const Default = (props: HeroSliderProps): JSX.Element => (
  <HaleHeroView props={props} variantClass="variant-hero-slider-default" />
);
