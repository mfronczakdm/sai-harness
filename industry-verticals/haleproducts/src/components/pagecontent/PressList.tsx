'use client';

import { JSX } from 'react';
import { Field, ImageField, LinkField, NextImage, Link, Text, useSitecore } from '@sitecore-content-sdk/nextjs';

type JsonValue<T> = { jsonValue?: T };

interface PressItem {
  id: string;
  outlet?: JsonValue<Field<string>>;
  date?: JsonValue<Field<string>>;
  headline?: JsonValue<LinkField>;
  image?: JsonValue<ImageField>;
}

interface PressListDatasource {
  id?: string;
  title?: JsonValue<Field<string>>;
  children?: { results?: PressItem[] };
}

export type PressListProps = {
  params: { [key: string]: string };
  fields?: { data?: { datasource?: PressListDatasource } };
};

const hasText = (f?: Field<string>) => !!f?.value;

const PressRow = ({ item, isEditing }: { item: PressItem; isEditing: boolean }): JSX.Element => {
  const outlet = item.outlet?.jsonValue;
  const date = item.date?.jsonValue;
  const headline = item.headline?.jsonValue;
  const image = item.image?.jsonValue;
  // DOM order = the live row's reading order (headline, photo, outlet/date); the grid places outlet/date in the left column
  return (
    <div className="press-row">
      <div className="press-row-headline">
        {headline && (isEditing || headline.value?.href) && <Link field={headline} />}
      </div>
      {image && (isEditing || image.value?.src) && (
        <div className="press-row-media">
          <NextImage field={image} width={200} height={133} />
        </div>
      )}
      <div className="press-row-meta">
        {outlet && (isEditing || hasText(outlet)) && <Text tag="span" field={outlet} className="press-row-outlet" />}
        {date && (isEditing || hasText(date)) && <Text tag="span" field={date} className="press-row-date" />}
      </div>
    </div>
  );
};

const PressListView = ({ props, variantClass }: { props: PressListProps; variantClass: string }): JSX.Element => {
  const { page } = useSitecore();
  const isEditing = !!page?.mode?.isEditing;
  const id = props.params?.RenderingIdentifier;
  const sxaStyles = props.params?.styles || '';
  const datasource = props.fields?.data?.datasource;

  if (!datasource) {
    return (
      <div className={`component press-list ${variantClass} ${sxaStyles}`} id={id || undefined}>
        <div className="component-content">
          <span className="is-empty-hint">Press List</span>
        </div>
      </div>
    );
  }

  const title = datasource.title?.jsonValue;
  const items = datasource.children?.results ?? [];
  const head = title && (isEditing || hasText(title)) && (
    <Text tag="h2" field={title} className="press-list-title" />
  );

  // In Pages the list stays one block (one editing frame); on the site each press row is its own band, as on the live page.
  if (isEditing) {
    return (
      <section className={`component press-list ${variantClass} ${sxaStyles}`} id={id || undefined}>
        <div className="container">
          {head}
          {items.map((item) => (
            <PressRow key={item.id} item={item} isEditing />
          ))}
        </div>
      </section>
    );
  }

  return (
    <>
      <section className={`component press-list ${variantClass} ${sxaStyles}`} id={id || undefined}>
        <div className="container">{head}</div>
      </section>
      {items.map((item) => (
        <div className={`component press-list-row ${variantClass}`} key={item.id}>
          <div className="container">
            <PressRow item={item} isEditing={false} />
          </div>
        </div>
      ))}
    </>
  );
};

export const Default = (props: PressListProps): JSX.Element => <PressListView props={props} variantClass="" />;

export const Hale = (props: PressListProps): JSX.Element => <PressListView props={props} variantClass="variant-hale" />;
