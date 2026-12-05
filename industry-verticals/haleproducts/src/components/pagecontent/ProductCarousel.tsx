'use client';

import { JSX, useRef, useState } from 'react';
import {
  Field,
  ImageField,
  LinkField,
  NextImage,
  Link,
  RichText,
  Text,
  useSitecore,
} from '@sitecore-content-sdk/nextjs';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperType } from 'swiper';

type JsonValue<T> = { jsonValue?: T };

interface ProductCardItem {
  id: string;
  name?: JsonValue<Field<string>>;
  partNumber?: JsonValue<Field<string>>;
  image?: JsonValue<ImageField>;
  brandLogo?: JsonValue<ImageField>;
  link?: JsonValue<LinkField>;
}

interface ProductCarouselDatasource {
  id?: string;
  title?: JsonValue<Field<string>>;
  text?: JsonValue<Field<string>>;
  link?: JsonValue<LinkField>;
  children?: { results?: ProductCardItem[] };
}

export type ProductCarouselProps = {
  params: { [key: string]: string };
  fields?: { data?: { datasource?: ProductCarouselDatasource } };
};

const ArrowIcon = ({ left }: { left?: boolean }): JSX.Element => (
  <svg width="16" height="16" viewBox="0 0 16 16" role="img" style={left ? { transform: 'scaleX(-1)' } : undefined}>
    {/* the live arrows are SVG icons titled arrow-left / arrow-right */}
    <title>{left ? 'arrow-left' : 'arrow-right'}</title>
    <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

const CompareIcon = (): JSX.Element => (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
    <path d="M4 2v10M1 9l3 3 3-3M14 16V6M11 9l3-3 3 3" fill="none" stroke="currentColor" strokeWidth="1.4" />
  </svg>
);

const HeartIcon = (): JSX.Element => (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
    <path d="M9 15.5S2 11.3 2 6.6A3.6 3.6 0 0 1 9 5a3.6 3.6 0 0 1 7 1.6c0 4.7-7 8.9-7 8.9z" fill="none" stroke="currentColor" strokeWidth="1.4" />
  </svg>
);

const hasText = (f?: Field<string>) => !!f?.value;

const ProductCarouselView = ({ props, variantClass }: { props: ProductCarouselProps; variantClass: string }): JSX.Element => {
  const { page } = useSitecore();
  const isEditing = !!page?.mode?.isEditing;
  const swiperRef = useRef<SwiperType | null>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const id = props.params?.RenderingIdentifier;
  const sxaStyles = props.params?.styles || '';
  const datasource = props.fields?.data?.datasource;

  if (!datasource) {
    return (
      <div className={`component product-carousel ${variantClass} ${sxaStyles}`} id={id || undefined}>
        <div className="component-content">
          <span className="is-empty-hint">Product Carousel</span>
        </div>
      </div>
    );
  }

  const items = datasource.children?.results ?? [];
  const title = datasource.title?.jsonValue;
  const text = datasource.text?.jsonValue;
  const link = datasource.link?.jsonValue;
  // An intro text puts the heading in a column beside the cards (market pages); without it the heading sits above them (Home).
  const withIntro = isEditing || hasText(text);

  const controls = (
    <div className="product-carousel-controls">
      <button
        type="button"
        className="product-carousel-arrow"
        aria-label="Previous"
        disabled={edges.start}
        onClick={() => swiperRef.current?.slidePrev()}
      >
        <ArrowIcon left />
      </button>
      <button
        type="button"
        className="product-carousel-arrow"
        aria-label="Next"
        disabled={edges.end}
        onClick={() => swiperRef.current?.slideNext()}
      >
        <ArrowIcon />
      </button>
      {/* live: the "Discover more" label follows the arrows in the markup and is shown before them (order: -1) */}
      <span className="product-carousel-discover">Discover more</span>
    </div>
  );

  const slider = (
    <Swiper
      spaceBetween={4}
      slidesPerView={1.15}
      breakpoints={withIntro ? { 992: { slidesPerView: 1.5 } } : { 768: { slidesPerView: 2.2 }, 1200: { slidesPerView: 3.5 } }}
      onSwiper={(s) => {
        swiperRef.current = s;
        setEdges({ start: s.isBeginning, end: s.isEnd });
      }}
      onSlideChange={(s) => setEdges({ start: s.isBeginning, end: s.isEnd })}
    >
      {items.map((item) => {
        const image = item.image?.jsonValue;
        const logo = item.brandLogo?.jsonValue;
        const name = item.name?.jsonValue;
        const part = item.partNumber?.jsonValue;
        const itemLink = item.link?.jsonValue;
        return (
          <SwiperSlide key={item.id}>
            <div className="product-card">
              <div className="product-card-media">
                {image && (isEditing || image.value?.src) && <NextImage field={image} width={600} height={600} />}
                {logo && (isEditing || logo.value?.src) && (
                  <span className="product-card-logo">
                    <NextImage field={logo} width={75} height={47} />
                  </span>
                )}
              </div>
              {name &&
                (isEditing || hasText(name)) &&
                (!isEditing && itemLink?.value?.href ? (
                  <Link field={itemLink} className="product-card-name">
                    {String(name.value ?? '')}
                  </Link>
                ) : (
                  <Text tag="p" field={name} className="product-card-name" />
                ))}
              {part && (isEditing || hasText(part)) && <Text tag="p" field={part} className="product-card-part" />}
              {isEditing && itemLink && (
                <div className="product-card-actions">
                  <Link field={itemLink} className="product-card-edit-link" />
                </div>
              )}
            </div>
          </SwiperSlide>
        );
      })}
    </Swiper>
  );

  return (
    <section
      className={`component product-carousel ${variantClass} ${withIntro ? 'with-intro' : ''} ${sxaStyles}`}
      id={id || undefined}
    >
      {withIntro ? (
        <div className="product-carousel-layout">
          <div className="product-carousel-intro">
            {title && <Text tag="h2" field={title} className="product-carousel-title" />}
            {text && <RichText field={text} className="product-carousel-text" />}
            {link && (isEditing || link.value?.href) && <Link field={link} className="product-carousel-link" />}
          </div>
          <div className="product-carousel-track">
            {slider}
            {/* live market pages scroll the cards without arrow buttons; the editor keeps them to page through */}
            {isEditing && controls}
          </div>
        </div>
      ) : (
        <>
          <div className="container product-carousel-head">
            {title && (isEditing || hasText(title)) && <Text tag="h2" field={title} className="product-carousel-title" />}
            {controls}
          </div>
          <div className="product-carousel-track">{slider}</div>
        </>
      )}
    </section>
  );
};

export const Default = (props: ProductCarouselProps): JSX.Element => (
  <ProductCarouselView props={props} variantClass="" />
);

export const Hale = (props: ProductCarouselProps): JSX.Element => (
  <ProductCarouselView props={props} variantClass="variant-hale" />
);
