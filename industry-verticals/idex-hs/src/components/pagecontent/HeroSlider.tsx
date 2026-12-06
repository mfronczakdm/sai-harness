'use client';

import { JSX, useEffect, useRef, useState } from 'react';
import {
  ComponentParams,
  ComponentRendering,
  Field,
  ImageField,
  LinkField,
  RichTextField,
  Image,
  Link,
  RichText,
  Text,
  useSitecore,
} from '@sitecore-content-sdk/nextjs';

type Slide = {
  id: string;
  title?: { jsonValue: Field<string> };
  tagline?: { jsonValue: Field<string> };
  text?: { jsonValue: RichTextField };
  image?: { jsonValue: ImageField };
  link?: { jsonValue: LinkField };
};

export type HeroSliderProps = {
  rendering: ComponentRendering & { params: ComponentParams };
  params: ComponentParams;
  fields: {
    data?: {
      datasource?: {
        id: string;
        name: string;
        children?: { results?: Slide[] };
      };
    };
  };
};

const ROTATE_MS = 7000;

const HeroSliderView = ({ props, variant }: { props: HeroSliderProps; variant: string }): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const slides = props.fields?.data?.datasource?.children?.results ?? [];
  const [index, setIndex] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  // rotate only while the slider is on screen and not hovered (WCAG 2.2.2: moving content pauses)
  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (isEditing || slides.length < 2 || !inView || hovered) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), ROTATE_MS);
    return () => clearInterval(timer);
  }, [isEditing, slides.length, inView, hovered]);

  if (!props.fields?.data?.datasource) {
    return (
      <div className={`component hero-slider ${variant} ${sxaStyles}`} id={id ? id : undefined}>
        <div className="component-content">
          <span className="is-empty-hint">Hero Slider</span>
        </div>
      </div>
    );
  }

  return (
    <section
      ref={sectionRef}
      className={`component hero-slider ${variant} ${sxaStyles}`}
      id={id ? id : undefined}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="hero-slider-track">
        {slides.map((slide, i) => (
          <div
            key={slide.id}
            className={`hero-slide ${i === index || isEditing ? 'active' : ''}`}
            aria-hidden={i === index ? undefined : true}
          >
            <div className="container">
              <div className="row align-items-center gx-5">
                <div className="col-12 col-lg-6 hero-slide-media">
                  {slide.image?.jsonValue && <Image field={slide.image.jsonValue} className="img-fluid" />}
                </div>
                <div className="col-12 col-lg-6 hero-slide-content">
                  {slide.title?.jsonValue && (
                    <h1 className="hero-slide-title">
                      <Text field={slide.title.jsonValue} />
                    </h1>
                  )}
                  {(isEditing || slide.tagline?.jsonValue?.value) && slide.tagline?.jsonValue && (
                    <p className="hero-slide-tagline">
                      <Text field={slide.tagline.jsonValue} />
                    </p>
                  )}
                  {slide.text?.jsonValue && <RichText field={slide.text.jsonValue} className="hero-slide-text" />}
                  {(isEditing || slide.link?.jsonValue?.value?.href) && slide.link?.jsonValue && (
                    <Link field={slide.link.jsonValue} className="button button-main hero-slide-button" />
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      {slides.length > 1 && !isEditing && (
        <ol className="hero-slider-dots">
          {slides.map((slide, i) => (
            <li key={slide.id}>
              <button
                type="button"
                aria-label={`Slide ${i + 1}`}
                className={i === index ? 'active' : ''}
                onClick={() => setIndex(i)}
              />
            </li>
          ))}
        </ol>
      )}
      <div className="hero-slider-chevron" aria-hidden="true" />
    </section>
  );
};

export const Default = (props: HeroSliderProps): JSX.Element => (
  <HeroSliderView props={props} variant="variant-default" />
);

export const IdexHs = (props: HeroSliderProps): JSX.Element => (
  <HeroSliderView props={props} variant="variant-idex-hs" />
);
