'use client';

import { JSX, useState } from 'react';
import {
  Field,
  ImageField,
  LinkField,
  Link as ContentSdkLink,
  NextImage as ContentSdkImage,
  RichText,
  Text,
  useSitecore,
} from '@sitecore-content-sdk/nextjs';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination } from 'swiper/modules';
import { ComponentProps } from 'lib/component-props';

/** A Link field that may be missing: render-safe empty value. */
const lf = (l?: LinkField): LinkField => l ?? { value: {} };

/**
 * CardCarousel: a list component (parent Title + Link, child cards with Title, Text, Image, Link, Video).
 * Default: a plain multi-card slider. Client variants:
 *  - RotoRooter: service cards (icon left, title, text, link), centre card enlarged, diagonal navy / lilac band.
 *  - RotoRooterVideos: video cards (poster image, play button drawn in code, title), list Link as the button below.
 *  - RotoRooterReviews: review cards (item image as the source logo, stars drawn in code, text, author), list Link below.
 *  - RotoRooterReviewsLocal: the same cards without the background circles (location pages).
 */

type JsonValue<T> = { jsonValue?: T };

interface CardItem {
  id: string;
  title?: JsonValue<Field<string>>;
  text?: JsonValue<Field<string>>;
  image?: JsonValue<ImageField>;
  link?: JsonValue<LinkField>;
  video?: JsonValue<LinkField>;
}

interface CardCarouselFields {
  data?: {
    datasource?: {
      id?: string;
      title?: JsonValue<Field<string>>;
      /** Text (subtitle under the heading) and Link2 (a second button), added for the water heater page. */
      text?: JsonValue<Field<string>>;
      link?: JsonValue<LinkField>;
      link2?: JsonValue<LinkField>;
      children?: { results?: CardItem[] };
    };
  };
}

type CardCarouselProps = ComponentProps & { fields: CardCarouselFields };

const Chevron = ({ dir = 'right' }: { dir?: 'left' | 'right' }): JSX.Element => (
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false">
    <path
      d={dir === 'right' ? 'M8 4l8 8-8 8' : 'M16 4l-8 8 8 8'}
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const PlayButton = (): JSX.Element => (
  <svg className="card-carousel__play" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <circle cx="32" cy="32" r="29" fill="rgba(0,0,0,0.15)" stroke="#fff" strokeWidth="5" />
    <path d="M26 20l18 12-18 12z" fill="#fff" />
  </svg>
);

const REVIEWS_DECOR =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 426 353'%3E%3Ccircle cx='150' cy='240' r='150' fill='%23eceef6' opacity='.7'/%3E%3Ccircle cx='310' cy='260' r='120' fill='%23eceef6' opacity='.5'/%3E%3C/svg%3E";

const Stars = (): JSX.Element => (
  <span className="card-carousel__stars" aria-label="5 out of 5 stars">
    {[0, 1, 2, 3, 4].map((i) => (
      <svg key={i} viewBox="0 0 24 24" width="32" height="32" aria-hidden="true" focusable="false">
        <path
          d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7.1L12 17.3 5.8 21l1.6-7.1L2 9.2l7.1-.6z"
          fill="#f4b400"
        />
      </svg>
    ))}
  </span>
);

function useData(props: CardCarouselProps) {
  const { page } = useSitecore();
  const ds = props.fields?.data?.datasource;
  const items = ds?.children?.results ?? [];
  return { ds, items, isEditing: !!page?.mode?.isEditing };
}

const Shell = ({
  props,
  look,
  children,
}: {
  props: CardCarouselProps;
  look: string;
  children: React.ReactNode;
}): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  return (
    <section
      className={`component card-carousel card-carousel--${look} ${props.params?.styles || ''}`.trim()}
      id={id ? id : undefined}
    >
      {children}
    </section>
  );
};

const Empty = ({ props }: { props: CardCarouselProps }): JSX.Element => (
  <Shell props={props} look="empty">
    <div className="container py-5 text-center">CardCarousel: no datasource selected</div>
  </Shell>
);

/** Shared slider: three cards visible on desktop, centred active card, arrows and dots. */
const Slider = ({
  items,
  render,
  name,
  isEditing,
}: {
  items: CardItem[];
  render: (item: CardItem, i: number) => JSX.Element;
  name: string;
  isEditing: boolean;
}): JSX.Element => {
  if (isEditing) {
    return (
      <div className="card-carousel__grid">
        {items.map((item, i) => (
          <div key={item.id} className="card-carousel__grid-item">
            {render(item, i)}
          </div>
        ))}
      </div>
    );
  }
  // Swiper's loop needs at least twice the visible slides (3 on desktop): repeat a short list, as a looping carousel's clones do
  const loop = items.length > 3;
  const slides = loop && items.length < 6 ? [...items, ...items] : items;
  return (
    <div className="card-carousel__slider">
      <button className={`card-carousel__arrow card-carousel__arrow--prev ${name}-prev`} aria-label="Previous">
        <Chevron dir="left" />
      </button>
      <Swiper
        modules={[Navigation, Pagination]}
        navigation={{ prevEl: `.${name}-prev`, nextEl: `.${name}-next` }}
        pagination={{
          clickable: true,
          el: `.${name}-dots`,
          renderBullet: (index: number, className: string) =>
            `<span class="${className}${index >= items.length ? ' is-repeat' : ''}"></span>`,
        }}
        centeredSlides
        loop={loop}
        initialSlide={items.length > 1 ? 1 : 0}
        slidesPerView={1.15}
        spaceBetween={16}
        breakpoints={{ 768: { slidesPerView: 2, spaceBetween: 16 }, 1024: { slidesPerView: 3, spaceBetween: 16 } }}
      >
        {slides.map((item, i) => (
          <SwiperSlide key={`${item.id}-${i}`}>{render(item, i % items.length)}</SwiperSlide>
        ))}
      </Swiper>
      <button className={`card-carousel__arrow card-carousel__arrow--next ${name}-next`} aria-label="Next">
        <Chevron />
      </button>
      <div className={`card-carousel__dots ${name}-dots`} />
    </div>
  );
};

const hasHref = (l?: LinkField): boolean => !!(l?.value?.href || l?.value?.text);

const ButtonLink = ({ link, className }: { link?: LinkField; className: string }): JSX.Element => (
  <ContentSdkLink field={lf(link)} className={className}>
    {link?.value?.text}
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
      <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3" />
    </svg>
  </ContentSdkLink>
);

/** The list's button (Link) and an optional second one (Link2, outlined), side by side. */
const ListButton = ({ link, link2, className }: { link?: LinkField; link2?: LinkField; className: string }): JSX.Element | null =>
  hasHref(link) || hasHref(link2) ? (
    <div className="card-carousel__cta">
      {hasHref(link) && <ButtonLink link={link} className={className} />}
      {hasHref(link2) && <ButtonLink link={link2} className="rr-btn rr-btn--white card-carousel__btn2" />}
    </div>
  ) : null;

export const Default = (props: CardCarouselProps): JSX.Element => {
  const { ds, items, isEditing } = useData(props);
  if (!ds) return <Empty props={props} />;
  const uid = `cc-${(ds.id || 'x').replace(/[^a-z0-9]/gi, '').slice(0, 8)}`;
  return (
    <Shell props={props} look="default">
      <div className="container">
        {(ds.title?.jsonValue?.value || isEditing) && (
          <h2 className="card-carousel__title">
            <Text field={ds.title?.jsonValue} />
          </h2>
        )}
        <Slider
          items={items}
          name={uid}
          isEditing={isEditing}
          render={(item) => (
            <div className="card-carousel__card">
              <ContentSdkImage field={item.image?.jsonValue} className="card-carousel__image" />
              <h3 className="card-carousel__card-title">
                <Text field={item.title?.jsonValue} />
              </h3>
              <RichText field={item.text?.jsonValue} className="card-carousel__text" />
              <ContentSdkLink field={lf(item.link?.jsonValue)} className="card-carousel__link" />
            </div>
          )}
        />
        <ListButton link={ds.link?.jsonValue} className="rr-btn" />
      </div>
    </Shell>
  );
};

export const RotoRooter = (props: CardCarouselProps): JSX.Element => {
  const { ds, items, isEditing } = useData(props);
  if (!ds) return <Empty props={props} />;
  const uid = `ccs-${(ds.id || 'x').replace(/[^a-z0-9]/gi, '').slice(0, 8)}`;
  return (
    <Shell props={props} look="services">
      <div className="card-carousel__bg" aria-hidden="true" />
      <div className="container position-relative">
        {(ds.title?.jsonValue?.value || isEditing) && (
          <h2 className="card-carousel__title">
            <Text field={ds.title?.jsonValue} />
          </h2>
        )}
        <Slider
          items={items}
          name={uid}
          isEditing={isEditing}
          render={(item) => {
            const body = (
              <>
                <div className="card-carousel__icon">
                  <ContentSdkImage field={item.image?.jsonValue} />
                </div>
                <div className="card-carousel__body">
                  <h3 className="card-carousel__card-title">
                    <Text field={item.title?.jsonValue} />
                  </h3>
                  <RichText field={item.text?.jsonValue} className="card-carousel__text" />
                  {!isEditing && item.link?.jsonValue?.value?.text && (
                    <span className="card-carousel__link">
                      {item.link.jsonValue.value.text}
                      <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" focusable="false">
                        <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3" />
                      </svg>
                    </span>
                  )}
                  {isEditing && <ContentSdkLink field={lf(item.link?.jsonValue)} className="card-carousel__link" />}
                </div>
              </>
            );
            // as on the live site, the whole white card is the link
            return item.link?.jsonValue?.value?.href && !isEditing ? (
              <ContentSdkLink field={lf(item.link?.jsonValue)} className="card-carousel__card card-carousel__card--link">
                {body}
              </ContentSdkLink>
            ) : (
              <div className="card-carousel__card">{body}</div>
            );
          }}
        />
        <ListButton link={ds.link?.jsonValue} className="rr-btn" />
      </div>
    </Shell>
  );
};

export const RotoRooterVideos = (props: CardCarouselProps): JSX.Element => {
  const { ds, items, isEditing } = useData(props);
  const [playing, setPlaying] = useState<string | null>(null);
  if (!ds) return <Empty props={props} />;
  const uid = `ccv-${(ds.id || 'x').replace(/[^a-z0-9]/gi, '').slice(0, 8)}`;
  return (
    <Shell props={props} look="videos">
      <div className="container">
        {(ds.title?.jsonValue?.value || isEditing) && (
          <h2 className="card-carousel__title">
            <Text field={ds.title?.jsonValue} />
          </h2>
        )}
        {(ds.text?.jsonValue?.value || isEditing) && <RichText field={ds.text?.jsonValue} className="card-carousel__subtitle" />}
        <Slider
          items={items}
          name={uid}
          isEditing={isEditing}
          render={(item) => {
            const href = item.video?.jsonValue?.value?.href;
            return (
              <div className="card-carousel__card">
                <button
                  type="button"
                  className="card-carousel__poster"
                  onClick={() => (href && !isEditing ? setPlaying(href) : undefined)}
                  aria-label={`Play video: ${item.title?.jsonValue?.value || ''}`}
                >
                  <ContentSdkImage field={item.image?.jsonValue} className="card-carousel__image" />
                  <PlayButton />
                </button>
                <h3 className="card-carousel__card-title">
                  <Text field={item.title?.jsonValue} />
                </h3>
                {isEditing && <ContentSdkLink field={lf(item.video?.jsonValue)} />}
              </div>
            );
          }}
        />
        <ListButton link={ds.link?.jsonValue} link2={ds.link2?.jsonValue} className="rr-btn" />
        {isEditing && <ContentSdkLink field={lf(ds.link2?.jsonValue)} className="card-carousel__link" />}
      </div>
      {playing && (
        <div className="card-carousel__modal" role="dialog" aria-modal="true" onClick={() => setPlaying(null)}>
          <div className="card-carousel__modal-inner" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="card-carousel__modal-close" onClick={() => setPlaying(null)} aria-label="Close">
              ×
            </button>
            <iframe src={playing} title="Video" allow="autoplay; encrypted-media; fullscreen" allowFullScreen />
          </div>
        </div>
      )}
    </Shell>
  );
};

/** Review cards; decor: the faint circles behind the cards (Home and service pages), left out on the location pages as live. */
const Reviews = ({ props, decor }: { props: CardCarouselProps; decor: boolean }): JSX.Element => {
  const { ds, items, isEditing } = useData(props);
  if (!ds) return <Empty props={props} />;
  return (
    <Shell props={props} look="reviews">
      {/* the faint circles behind the cards, as on the live site: decoration drawn in code (an inline SVG image) */}
      {decor && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="card-carousel__decor" src={REVIEWS_DECOR} alt="" aria-hidden="true" width={426} height={353} />
      )}
      <div className="container">
        {(ds.title?.jsonValue?.value || isEditing) && (
          <h2 className="card-carousel__title">
            <Text field={ds.title?.jsonValue} />
          </h2>
        )}
        <div className="card-carousel__grid">
          {items.map((item) => (
            <div key={item.id} className="card-carousel__card">
              <div className="card-carousel__rating">
                <ContentSdkImage field={item.image?.jsonValue} className="card-carousel__source" />
                <Stars />
              </div>
              <RichText field={item.text?.jsonValue} className="card-carousel__text" />
              {(item.title?.jsonValue?.value || isEditing) && (
                <p className="card-carousel__author">
                  <Text field={item.title?.jsonValue} />
                </p>
              )}
            </div>
          ))}
        </div>
        <ListButton link={ds.link?.jsonValue} className="rr-btn rr-btn--navy" />
      </div>
    </Shell>
  );
};

export const RotoRooterReviews = (props: CardCarouselProps): JSX.Element => <Reviews props={props} decor />;
export const RotoRooterReviewsLocal = (props: CardCarouselProps): JSX.Element => <Reviews props={props} decor={false} />;
