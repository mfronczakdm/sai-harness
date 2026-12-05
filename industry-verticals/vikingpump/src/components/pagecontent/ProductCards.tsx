'use client';

import { JSX, useMemo, useRef, useState } from 'react';
import {
  Field,
  ImageField,
  Link,
  LinkField,
  NextImage,
  Text,
  useSitecore,
} from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';

type JsonValue<T> = { jsonValue: T };

interface ProductCardItem {
  id: string;
  image?: JsonValue<ImageField>;
  title?: JsonValue<Field<string>>;
  text?: JsonValue<Field<string>>;
  material?: JsonValue<Field<string>>;
  link?: JsonValue<LinkField>;
  downloadLink?: JsonValue<LinkField>;
}

// Children come back generically (fields(ownFields: true) { name jsonValue }): named field aliases on up to 30 children
// exceed Experience Edge's query complexity limit ("Query is too complex to execute").
interface ProductCardChild {
  id: string;
  fields?: { name: string; jsonValue: unknown }[];
}

const toItem = (c: ProductCardChild): ProductCardItem => {
  const byName = Object.fromEntries((c.fields || []).map((f) => [f.name, f.jsonValue]));
  const wrap = <T,>(name: string) => (byName[name] !== undefined ? { jsonValue: byName[name] as T } : undefined);
  return {
    id: c.id,
    image: wrap<ImageField>('Image'),
    title: wrap<Field<string>>('Title'),
    text: wrap<Field<string>>('Text'),
    material: wrap<Field<string>>('Material'),
    link: wrap<LinkField>('Link'),
    downloadLink: wrap<LinkField>('DownloadLink'),
  };
};

interface ProductCardsFields {
  data?: {
    datasource?: {
      title?: JsonValue<Field<string>>;
      children?: { results?: ProductCardChild[] };
    };
  };
}

export type ProductCardsProps = ComponentProps & { fields: ProductCardsFields };

type Look = 'grid' | 'slider' | 'showcase';

const hasValue = (f?: { value?: unknown }) => !!f?.value;
const hasLink = (f?: LinkField) => !!(f?.value?.href || f?.value?.text);

const Chevron = ({ dir }: { dir: 'left' | 'right' }) => (
  <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
    <path
      d={dir === 'left' ? 'M10.5 2.5 5 8l5.5 5.5' : 'M5.5 2.5 11 8l-5.5 5.5'}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    />
  </svg>
);

const Card = ({ item, isEditing, look }: { item: ProductCardItem; isEditing: boolean; look: Look }) => (
  <div className="product-card" data-material={item.material?.jsonValue?.value || ''}>
    {(hasValue(item.image?.jsonValue) || isEditing) && (
      <div className="product-card__image">
        <NextImage field={item.image?.jsonValue} width={400} height={400} />
      </div>
    )}
    <div className="product-card__body">
      <h3 className="product-card__title">
        {look === 'grid' && !isEditing && item.link?.jsonValue?.value?.href ? (
          <Link field={item.link.jsonValue} className="product-card__title-link">
            <Text field={item.title?.jsonValue} />
          </Link>
        ) : (
          <Text field={item.title?.jsonValue} />
        )}
      </h3>
      {isEditing ? (
        <>
          <p className="product-card__material">
            <Text field={item.material?.jsonValue} />
          </p>
          <p className="product-card__text">
            <Text field={item.text?.jsonValue} />
          </p>
        </>
      ) : look === 'grid' ? (
        // grid: material and spec line in one text block, as on the live product cards
        (hasValue(item.material?.jsonValue) || hasValue(item.text?.jsonValue)) && (
          <p className="product-card__specs">
            {item.material?.jsonValue?.value}
            {hasValue(item.material?.jsonValue) && hasValue(item.text?.jsonValue) && <br />}
            {item.text?.jsonValue?.value}
          </p>
        )
      ) : look === 'showcase' ? (
        // a multi-line text field: each line is its own paragraph
        String(item.text?.jsonValue?.value ?? '')
          .split(/\n+/)
          .filter((t) => t.trim())
          .map((t, i) => (
            <p key={i} className="product-card__text">
              {t}
            </p>
          ))
      ) : (
        <>
          {hasValue(item.material?.jsonValue) && (
            <p className="product-card__material">
              <Text field={item.material?.jsonValue} />
            </p>
          )}
          {hasValue(item.text?.jsonValue) && (
            <p className="product-card__text">
              <Text field={item.text?.jsonValue} />
            </p>
          )}
        </>
      )}
    </div>
    <div className="product-card__actions">
      {(hasLink(item.link?.jsonValue) || isEditing) && (
        <Link field={item.link?.jsonValue as LinkField} className="product-card__view" />
      )}
      {(hasLink(item.downloadLink?.jsonValue) || isEditing) && (
        <Link field={item.downloadLink?.jsonValue as LinkField} className="product-card__download" />
      )}
    </div>
  </div>
);

const ProductCardsView = ({ props, look, variantClass }: { props: ProductCardsProps; look: Look; variantClass: string }): JSX.Element | null => {
  const { page } = useSitecore();
  const isEditing = !!page?.mode?.isEditing;
  const datasource = props.fields?.data?.datasource;
  const items = (datasource?.children?.results ?? []).map(toItem);
  const [filter, setFilter] = useState<string>('');
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const materials = useMemo(
    () => Array.from(new Set(items.map((i) => i.material?.jsonValue?.value?.trim()).filter(Boolean) as string[])),
    [items]
  );
  const id = props.params?.RenderingIdentifier;
  const styles = props.params?.styles || '';

  if (!datasource) {
    return isEditing ? (
      <div className={`component product-cards ${styles}`}>
        <div className="component-content">Product Cards: choose a datasource</div>
      </div>
    ) : null;
  }

  const visible = filter ? items.filter((i) => i.material?.jsonValue?.value?.trim() === filter) : items;
  const scroll = (dir: number) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>('.product-card');
    el.scrollBy({ left: dir * ((card?.offsetWidth || 300) + 24), behavior: 'smooth' });
  };
  const count = items.length;
  const go = (i: number) => setIndex(count ? (i + count) % count : 0);

  return (
    <section
      className={`component product-cards product-cards--${look} ${variantClass} ${styles}`}
      id={id || undefined}
    >
      <div className="container">
        {(hasValue(datasource.title?.jsonValue) || isEditing) && (
          <h2 className="product-cards__title">
            <Text field={datasource.title?.jsonValue} />
          </h2>
        )}

        {look === 'grid' && materials.length > 0 && (
          <div className="product-cards__filters" role="group" aria-label="Filter by material">
            <button type="button" className={!filter ? 'active' : ''} onClick={() => setFilter('')}>
              Show All
            </button>
            {materials.map((m) => (
              <button key={m} type="button" className={filter === m ? 'active' : ''} onClick={() => setFilter(m)}>
                {m}
              </button>
            ))}
          </div>
        )}

        {look === 'grid' && (
          <div className="product-cards__grid">
            {visible.map((item) => (
              <Card key={item.id} item={item} isEditing={isEditing} look="grid" />
            ))}
          </div>
        )}

        {look === 'slider' && (
          <div className="product-cards__slider">
            <button type="button" className="product-cards__arrow prev" aria-label="Previous" onClick={() => scroll(-1)}>
              <Chevron dir="left" />
            </button>
            <div className="product-cards__track" ref={track}>
              {items.map((item) => (
                <Card key={item.id} item={item} isEditing={isEditing} look="slider" />
              ))}
            </div>
            <button type="button" className="product-cards__arrow next" aria-label="Next" onClick={() => scroll(1)}>
              <Chevron dir="right" />
            </button>
          </div>
        )}

        {look === 'showcase' && (
          <div className="product-cards__showcase">
            <div
              className={`product-cards__slides ${isEditing ? 'is-editing' : ''}`}
              style={{ ['--slide' as string]: isEditing ? 0 : index }}
            >
              {items.map((item, i) => (
                <div
                  key={item.id}
                  className={`product-cards__slide ${i === index || isEditing ? 'active' : ''}`}
                  aria-hidden={i !== index && !isEditing}
                >
                  <Card item={item} isEditing={isEditing} look="showcase" />
                </div>
              ))}
            </div>
            {count > 1 && !isEditing && (
              <>
                <button type="button" className="product-cards__arrow prev" aria-label="Previous" onClick={() => go(index - 1)}>
                  <Chevron dir="left" />
                </button>
                <button type="button" className="product-cards__arrow next" aria-label="Next" onClick={() => go(index + 1)}>
                  <Chevron dir="right" />
                </button>
                <div className="product-cards__dots">
                  {items.map((item, i) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={`Slide ${i + 1}`}
                      className={i === index ? 'active' : ''}
                      onClick={() => go(i)}
                    >
                      <span className="visually-hidden">{i + 1}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export const Default = (props: ProductCardsProps): JSX.Element | null => (
  <ProductCardsView props={props} look="grid" variantClass="" />
);

export const VikingPump = (props: ProductCardsProps): JSX.Element | null => (
  <ProductCardsView props={props} look="grid" variantClass="product-cards--viking-pump" />
);

export const VikingPumpGrid = (props: ProductCardsProps): JSX.Element | null => (
  <ProductCardsView props={props} look="grid" variantClass="product-cards--viking-pump" />
);

export const VikingPumpSlider = (props: ProductCardsProps): JSX.Element | null => (
  <ProductCardsView props={props} look="slider" variantClass="product-cards--viking-pump" />
);

export const VikingPumpShowcase = (props: ProductCardsProps): JSX.Element | null => (
  <ProductCardsView props={props} look="showcase" variantClass="product-cards--viking-pump" />
);
