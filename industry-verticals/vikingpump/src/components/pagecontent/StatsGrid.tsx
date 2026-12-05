'use client';

import { JSX } from 'react';
import { Field, Link, LinkField, Text, useSitecore } from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';

type JsonValue<T> = { jsonValue: T };

interface StatItem {
  id: string;
  number?: JsonValue<Field<string>>;
  text?: JsonValue<Field<string>>;
  link?: JsonValue<LinkField>;
}

interface StatsGridFields {
  data?: {
    datasource?: {
      title?: JsonValue<Field<string>>;
      children?: { results?: StatItem[] };
    };
  };
}

export type StatsGridProps = ComponentProps & { fields: StatsGridFields };

const hasLink = (f?: LinkField) => !!(f?.value?.href || f?.value?.text);

const StatsGridView = ({ props, variantClass }: { props: StatsGridProps; variantClass: string }): JSX.Element | null => {
  const { page } = useSitecore();
  const isEditing = !!page?.mode?.isEditing;
  const datasource = props.fields?.data?.datasource;
  const items = datasource?.children?.results ?? [];
  const styles = props.params?.styles || '';
  const id = props.params?.RenderingIdentifier;

  if (!datasource) {
    return isEditing ? (
      <div className={`component stats-grid ${styles}`}>
        <div className="component-content">Stats Grid: choose a datasource</div>
      </div>
    ) : null;
  }

  return (
    <section className={`component stats-grid ${variantClass} ${styles}`} id={id || undefined}>
      <div className="container">
        {(datasource.title?.jsonValue?.value || isEditing) && (
          <h2 className="stats-grid__title">
            <Text field={datasource.title?.jsonValue} />
          </h2>
        )}
        <div className="stats-grid__items">
          {items.map((item) => (
            <div className="stats-grid__item" key={item.id}>
              <div className="stats-grid__number">
                <Text field={item.number?.jsonValue} />
              </div>
              <p className="stats-grid__text">
                <Text field={item.text?.jsonValue} />
              </p>
              {(hasLink(item.link?.jsonValue) || isEditing) && (
                <Link field={item.link?.jsonValue as LinkField} className="stats-grid__link" />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export const Default = (props: StatsGridProps): JSX.Element | null => (
  <StatsGridView props={props} variantClass="" />
);

export const VikingPump = (props: StatsGridProps): JSX.Element | null => (
  <StatsGridView props={props} variantClass="stats-grid--viking-pump" />
);
