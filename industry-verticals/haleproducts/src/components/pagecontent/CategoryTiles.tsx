'use client';

import { JSX } from 'react';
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

type JsonValue<T> = { jsonValue?: T };

interface CategoryTileItem {
  id: string;
  title?: JsonValue<Field<string>>;
  text?: JsonValue<Field<string>>;
  image?: JsonValue<ImageField>;
  link?: JsonValue<LinkField>;
}

interface CategoryTilesDatasource {
  id?: string;
  title?: JsonValue<Field<string>>;
  text?: JsonValue<Field<string>>;
  children?: { results?: CategoryTileItem[] };
}

export type CategoryTilesProps = {
  params: { [key: string]: string };
  fields?: { data?: { datasource?: CategoryTilesDatasource } };
};

const Arrow = (): JSX.Element => (
  <svg className="tile-arrow" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

const hasText = (f?: Field<string>) => !!f?.value;

const Heading = ({
  datasource,
  isEditing,
}: {
  datasource: CategoryTilesDatasource;
  isEditing: boolean;
}): JSX.Element | null => {
  const title = datasource.title?.jsonValue;
  const text = datasource.text?.jsonValue;
  if (!isEditing && !hasText(title) && !hasText(text)) return null;
  return (
    <div className="category-tiles-head">
      {(isEditing || hasText(title)) && title && <Text tag="h2" field={title} className="category-tiles-title" />}
      {(isEditing || hasText(text)) && text && <RichText field={text} className="category-tiles-text" />}
    </div>
  );
};

const CategoryTilesView = ({
  props,
  variantClass,
  cards,
}: {
  props: CategoryTilesProps;
  variantClass: string;
  cards: boolean;
}): JSX.Element => {
  const { page } = useSitecore();
  const isEditing = !!page?.mode?.isEditing;
  const id = props.params?.RenderingIdentifier;
  const sxaStyles = props.params?.styles || '';
  const datasource = props.fields?.data?.datasource;

  if (!datasource) {
    return (
      <div className={`component category-tiles ${variantClass} ${sxaStyles}`} id={id || undefined}>
        <div className="component-content">
          <span className="is-empty-hint">Category Tiles</span>
        </div>
      </div>
    );
  }

  const items = datasource.children?.results ?? [];

  return (
    <section className={`component category-tiles ${variantClass} ${sxaStyles}`} id={id || undefined}>
      <div className="container">
        <Heading datasource={datasource} isEditing={isEditing} />
        <div className="category-tiles-grid">
          {items.map((item) => {
            const image = item.image?.jsonValue;
            const title = item.title?.jsonValue;
            const text = item.text?.jsonValue;
            const link = item.link?.jsonValue;
            const showLink = isEditing || !!link?.value?.href;
            return (
              <div className="category-tile" key={item.id}>
                {image && (isEditing || image.value?.src) && (
                  <div className="category-tile-media">
                    <NextImage field={image} width={411} height={228} />
                  </div>
                )}
                {cards ? (
                  <div className="category-tile-body">
                    {title && (isEditing || hasText(title)) && <Text tag="h3" field={title} className="category-tile-title" />}
                    {text && (isEditing || hasText(text)) && <Text tag="p" field={text} className="category-tile-text" />}
                    {showLink && link && (
                      <Link field={link} className="category-tile-more">
                        {link.value?.text || 'Read more'}
                        <Arrow />
                      </Link>
                    )}
                  </div>
                ) : (
                  showLink &&
                  link && (
                    <Link field={link} className="category-tile-label category-tile-cta">
                      {title && hasText(title) && !isEditing ? title.value : link.value?.text}
                      <Arrow />
                    </Link>
                  )
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export const Default = (props: CategoryTilesProps): JSX.Element => (
  <CategoryTilesView props={props} variantClass="" cards={false} />
);

export const Hale = (props: CategoryTilesProps): JSX.Element => (
  <CategoryTilesView props={props} variantClass="variant-hale" cards={false} />
);

export const HaleCards = (props: CategoryTilesProps): JSX.Element => (
  <CategoryTilesView props={props} variantClass="variant-hale variant-hale-cards" cards={true} />
);
