'use client';

import { JSX, useState } from 'react';
import {
  Field,
  ImageField,
  Link,
  LinkField,
  NextImage,
  RichText,
  RichTextField,
  Text,
  useSitecore,
} from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';

type JsonValue<T> = { jsonValue: T };

// Children come back generically (fields(ownFields: true) { name jsonValue }) to keep the query under Edge's complexity limit;
// they are looked up by field name, never parsed.
interface LiquidChild {
  id: string;
  fields?: { name: string; jsonValue: unknown }[];
}

interface LiquidLibraryFields {
  data?: {
    datasource?: {
      title?: JsonValue<Field<string>>;
      filterPlaceholder?: JsonValue<Field<string>>;
      video?: JsonValue<LinkField>;
      pumpsLabel?: JsonValue<Field<string>>;
      children?: { results?: LiquidChild[] };
    };
  };
}

export type LiquidLibraryProps = ComponentProps & { fields: LiquidLibraryFields };

interface Liquid {
  id: string;
  Title?: Field<string>;
  Image?: ImageField;
  Text?: RichTextField;
  Link?: LinkField;
  PumpLink?: LinkField;
  VideoLink?: LinkField;
  FlyerLink?: LinkField;
  // Multilist: Edge returns the referenced suggested-pump items with their fields
  SuggestedPumps?: SuggestedPump[];
}

interface SuggestedPump {
  id: string;
  fields?: {
    Title?: Field<string>;
    Material?: Field<string>;
    Text?: Field<string>;
    Image?: ImageField;
    Link?: LinkField;
  };
}

const PumpBody = ({ p }: { p: SuggestedPump }) => (
  <>
    {p.fields?.Image?.value?.src && (
      <NextImage field={p.fields.Image} width={102} height={102} className="liquid-pump__image" />
    )}
    <span className="liquid-pump__body">
      <strong className="liquid-pump__name">{p.fields?.Title?.value}</strong>
      {p.fields?.Material?.value && <span className="liquid-pump__material">{p.fields.Material.value}</span>}
      {p.fields?.Text?.value && <span className="liquid-pump__specs">{p.fields.Text.value}</span>}
    </span>
  </>
);

const toLiquid = (c: LiquidChild): Liquid => {
  const byName = Object.fromEntries((c.fields || []).map((f) => [f.name, f.jsonValue]));
  return { id: c.id, ...byName } as Liquid;
};

const hasLink = (f?: LinkField) => !!f?.value?.href;

const Icon = ({ kind }: { kind: 'pump' | 'video' | 'flyer' }) => {
  const paths = {
    pump: 'M4 9h3V6h6v3h3a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-1v2H5v-2H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2Zm5-1v1h2V8H9Zm-3 4v3h8v-3H6Z',
    video: 'M3 5h11a1 1 0 0 1 1 1v2.5l4-2.5v10l-4-2.5V16a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
    flyer: 'M5 2h7l5 5v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Zm6 1.5V8h4.5L11 3.5ZM7 11h7v1.5H7V11Zm0 3h7v1.5H7V14Z',
  };
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
      <path d={paths[kind]} fill="currentColor" />
    </svg>
  );
};

const LiquidLibraryView = ({ props, variantClass }: { props: LiquidLibraryProps; variantClass: string }): JSX.Element | null => {
  const { page } = useSitecore();
  const isEditing = !!page?.mode?.isEditing;
  const [query, setQuery] = useState('');
  const datasource = props.fields?.data?.datasource;
  const styles = props.params?.styles || '';
  const id = props.params?.RenderingIdentifier;

  if (!datasource) {
    return isEditing ? (
      <div className={`component liquid-library ${styles}`}>
        <div className="component-content">Liquid Library: choose a datasource</div>
      </div>
    ) : null;
  }

  const liquids = (datasource.children?.results ?? []).map(toLiquid);
  const q = query.trim().toLowerCase();
  const visible = q ? liquids.filter((l) => String(l.Title?.value || '').toLowerCase().includes(q)) : liquids;
  const placeholder = datasource.filterPlaceholder?.jsonValue?.value || 'Filter by name';

  return (
    <section className={`component liquid-library ${variantClass} ${styles}`} id={id || undefined}>
      <div className="container">
        {(datasource.title?.jsonValue?.value || isEditing) && (
          <h2 className="liquid-library__title">
            <Text field={datasource.title?.jsonValue} />
          </h2>
        )}
        <div className="liquid-library__filter">
          <label className="liquid-library__label" htmlFor={`${id || 'liquids'}-select`}>
            {placeholder}
          </label>
          <div className="liquid-library__controls">
            <select
              id={`${id || 'liquids'}-select`}
              value={liquids.some((l) => String(l.Title?.value || '') === query) ? query : ''}
              onChange={(e) => setQuery(e.target.value)}
            >
              <option value="">{placeholder}</option>
              {liquids.map((l) => (
                <option key={l.id} value={String(l.Title?.value || '')}>
                  {l.Title?.value}
                </option>
              ))}
            </select>
            <button type="button" className="liquid-library__clear" aria-label="Clear" onClick={() => setQuery('')}>
              ×
            </button>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholder}
              aria-label={placeholder}
            />
          </div>
        </div>
        <div className="liquid-library__grid">
          {visible.map((l) => (
            <article className="liquid-card" key={l.id}>
              {(l.Image?.value?.src || isEditing) && (
                <div className="liquid-card__image">
                  <NextImage field={l.Image} width={480} height={320} />
                </div>
              )}
              <div className="liquid-card__body">
                <h3 className="liquid-card__title">
                  {hasLink(l.Link) ? (
                    <Link field={l.Link as LinkField}>
                      <Text field={l.Title} />
                    </Link>
                  ) : (
                    <Text field={l.Title} />
                  )}
                </h3>
                <RichText field={l.Text} className="liquid-card__text" />
                <div className="liquid-card__icons">
                  {(hasLink(l.PumpLink) || isEditing) && (
                    <Link field={l.PumpLink as LinkField} className="liquid-card__icon" title="Recommended pumps">
                      <Icon kind="pump" />
                    </Link>
                  )}
                  {(hasLink(l.VideoLink) || isEditing) && (
                    <Link field={l.VideoLink as LinkField} className="liquid-card__icon" title="Video">
                      <Icon kind="video" />
                    </Link>
                  )}
                  {(hasLink(l.FlyerLink) || isEditing) && (
                    <Link field={l.FlyerLink as LinkField} className="liquid-card__icon" title="Flyer">
                      <Icon kind="flyer" />
                    </Link>
                  )}
                </div>
                {!!l.SuggestedPumps?.length && (
                  <div className="liquid-card__pumps">
                    {(datasource.pumpsLabel?.jsonValue?.value || isEditing) && (
                      <Text field={datasource.pumpsLabel?.jsonValue} tag="p" className="liquid-card__pumps-label" />
                    )}
                    <ul className="liquid-card__pump-list">
                      {l.SuggestedPumps.map((p) => (
                        <li key={p.id}>
                          {hasLink(p.fields?.Link) ? (
                            <Link field={p.fields?.Link as LinkField} className="liquid-pump">
                              <PumpBody p={p} />
                            </Link>
                          ) : (
                            <span className="liquid-pump">
                              <PumpBody p={p} />
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </article>
          ))}
          {!visible.length && <p className="liquid-library__empty">No liquids match “{query}”.</p>}
        </div>
      </div>
      {isEditing ? (
        <div className="container liquid-library__video-edit">
          <Link field={datasource.video?.jsonValue as LinkField} />
        </div>
      ) : (
        datasource.video?.jsonValue?.value?.href && (
          // full-width closing video below the list (muted autoplay loop, as on the live page)
          <div className="liquid-library__video">
            <video src={datasource.video.jsonValue.value.href} autoPlay muted loop playsInline preload="metadata" />
          </div>
        )
      )}
    </section>
  );
};

export const Default = (props: LiquidLibraryProps): JSX.Element | null => (
  <LiquidLibraryView props={props} variantClass="" />
);

export const VikingPump = (props: LiquidLibraryProps): JSX.Element | null => (
  <LiquidLibraryView props={props} variantClass="liquid-library--viking-pump" />
);
