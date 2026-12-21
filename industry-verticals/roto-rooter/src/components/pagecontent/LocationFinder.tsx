'use client';

import { JSX } from 'react';
import { Field, LinkField, Link as ContentSdkLink, RichText, Text, useSitecore } from '@sitecore-content-sdk/nextjs';
import { usePathname } from 'next/navigation';
import { ComponentProps } from 'lib/component-props';
import { SearchMessage, useLocationSearch } from 'lib/rr-location';

/** A Link field that may be missing: render-safe empty value. */
const lf = (l?: LinkField): LinkField => l ?? { value: {} };

/**
 * LocationFinder: a list component. Parent: Title, Text, FinderLabel, FinderPlaceholder, FinderButtonText, ListTitle, SecondaryLink, MapQuery.
 * Children: one Link each (a state or a city). The ZIP box submits ?zip= to the current page; the map is a Google Maps embed
 * built from MapQuery (plain text such as "United States" or "Ohio").
 */

type JsonValue<T> = { jsonValue?: T };

interface FinderFields {
  data?: {
    datasource?: {
      id?: string;
      title?: JsonValue<Field<string>>;
      text?: JsonValue<Field<string>>;
      finderLabel?: JsonValue<Field<string>>;
      finderPlaceholder?: JsonValue<Field<string>>;
      finderButtonText?: JsonValue<Field<string>>;
      listTitle?: JsonValue<Field<string>>;
      secondaryLink?: JsonValue<LinkField>;
      mapQuery?: JsonValue<Field<string>>;
      children?: { results?: { id: string; link?: JsonValue<LinkField> }[] };
    };
  };
}

type LocationFinderProps = ComponentProps & { fields: FinderFields };

const Arrow = (): JSX.Element => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
    <path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

const Finder = ({ props, look }: { props: LocationFinderProps; look: string }): JSX.Element => {
  const { page } = useSitecore();
  const pathname = usePathname() || '';
  const { state, search } = useLocationSearch();
  const isEditing = !!page?.mode?.isEditing;
  const ds = props.fields?.data?.datasource;
  const id = props.params?.RenderingIdentifier;
  if (!ds) {
    return (
      <section className={`component location-finder ${props.params?.styles || ''}`}>
        <div className="container py-5 text-center">LocationFinder: no datasource selected</div>
      </section>
    );
  }
  const items = ds.children?.results ?? [];
  const mapQuery = ds.mapQuery?.jsonValue?.value;
  // Breadcrumb from the page's path: Home > intermediate segments > this page.
  const route = page?.layout?.sitecore?.route;
  const segs = pathname.split('/').filter(Boolean);
  const titleCase = (s: string) =>
    s.length <= 2 ? s.toUpperCase() : s.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
  const ownTitle =
    (route?.fields?.NavigationTitle as Field<string> | undefined)?.value ||
    (route?.fields?.Title as Field<string> | undefined)?.value ||
    route?.displayName;
  const crumbs = segs.map((s, i) => ({
    href: '/' + segs.slice(0, i + 1).join('/'),
    label: i === segs.length - 1 && ownTitle ? String(ownTitle) : titleCase(decodeURIComponent(s)),
  }));
  return (
    <section
      className={`component location-finder location-finder--${look} ${props.params?.styles || ''}`.trim()}
      id={id ? id : undefined}
    >
      <div className="container">
        <div className="row g-4">
          <div className="col-lg-6">
            {crumbs.length > 0 && (
              <nav className="location-finder__crumbs" aria-label="breadcrumbs">
                <ol>
                  <li>
                    <a href="/">Home</a>
                  </li>
                  {crumbs.map((c, i) => (
                    <li key={c.href}>
                      {i < crumbs.length - 1 ? <a href={c.href}>{c.label}</a> : <span aria-current="page">{c.label}</span>}
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            <h1 className="location-finder__title">
              <Text field={ds.title?.jsonValue} />
            </h1>
            <RichText field={ds.text?.jsonValue} className="location-finder__text" />
            <form
              className="location-finder__form"
              method="get"
              onSubmit={(e) => {
                e.preventDefault();
                if (isEditing) return;
                const q = new FormData(e.currentTarget).get('zip');
                search(String(q || ''));
              }}
            >
              <label className="location-finder__label" htmlFor={`zip-${ds.id}`}>
                <Text field={ds.finderLabel?.jsonValue} />
              </label>
              <div className="location-finder__search">
                <input
                  id={`zip-${ds.id}`}
                  name="zip"
                  type="search"
                  inputMode="text"
                  placeholder={ds.finderPlaceholder?.jsonValue?.value || ''}
                />
                <button type="submit" disabled={state.status === 'searching'}>
                  <Text field={ds.finderButtonText?.jsonValue} />
                </button>
              </div>
              <SearchMessage state={state} />
            </form>
            <div className="location-finder__list-head">
              <h2 className="location-finder__list-title">
                <Text field={ds.listTitle?.jsonValue} />
              </h2>
              {(ds.secondaryLink?.jsonValue?.value?.href || isEditing) && (
                <ContentSdkLink field={lf(ds.secondaryLink?.jsonValue)} className="location-finder__secondary">
                  {ds.secondaryLink?.jsonValue?.value?.text}
                  <Arrow />
                </ContentSdkLink>
              )}
            </div>
            <ul className="location-finder__links">
              {items.map((item) => (
                <li key={item.id}>
                  <ContentSdkLink field={lf(item.link?.jsonValue)} />
                </li>
              ))}
            </ul>
          </div>
          <div className="col-lg-6">
            <div className="location-finder__map">
              {mapQuery ? (
                <iframe
                  title={`Map: ${mapQuery}`}
                  loading="lazy"
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&z=4&output=embed`}
                />
              ) : (
                isEditing && <Text field={ds.mapQuery?.jsonValue} />
              )}
            </div>
            {isEditing && (
              <p className="location-finder__map-field">
                Map: <Text field={ds.mapQuery?.jsonValue} />
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export const Default = (props: LocationFinderProps): JSX.Element => <Finder props={props} look="default" />;
export const RotoRooter = (props: LocationFinderProps): JSX.Element => <Finder props={props} look="rr" />;
