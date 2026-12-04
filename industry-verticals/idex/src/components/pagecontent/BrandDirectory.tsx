'use client';

import { JSX, useMemo, useState } from 'react';
import { Field, ImageField, LinkField, Text, Link, NextImage, useSitecore } from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';

// List component: a grid of brand logo cards with a client-side "filter by segment" dropdown.
// The "VIEW" label and the arrow are drawn in code (R26); the segment list comes from the children's Segment values.
// Data: the rendering uses the datasource-children contents resolver (a ComponentQuery over 58 children is "too complex"
// for Experience Edge), so the cards arrive as fields.items[].fields. The filter label is a control label drawn in code.
type BrandItem = {
  id: string;
  fields?: { Logo?: ImageField; Name?: Field<string>; Segment?: Field<string>; Link?: LinkField };
};

export type BrandDirectoryProps = ComponentProps & {
  params: { [key: string]: string };
  fields?: { items?: BrandItem[] };
};

const Directory = ({ props, variant }: { props: BrandDirectoryProps; variant: string }): JSX.Element | null => {
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const [segment, setSegment] = useState('');
  const id = props.params?.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;
  const hasDatasource = !!props.rendering?.dataSource || !!props.fields?.items;
  const items = useMemo(() => props.fields?.items ?? [], [props.fields?.items]);
  const segments = useMemo(
    () => [...new Set(items.map((x) => x.fields?.Segment?.value).filter((s): s is string => !!s))],
    [items]
  );

  if (!hasDatasource) {
    return isEditing ? (
      <div className={`component brand-directory ${sxaStyles}`}>
        <div className="component-content">BrandDirectory: choose a datasource</div>
      </div>
    ) : null;
  }

  const shown = segment ? items.filter((x) => x.fields?.Segment?.value === segment) : items;

  return (
    <div className={`component brand-directory variant-${variant} ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        {segments.length > 0 && (
          <div className="brand-directory-filter">
            <label htmlFor={`${id || 'brands'}-segment`}>
              Filter by segment
            </label>
            <select
              id={`${id || 'brands'}-segment`}
              value={segment}
              onChange={(e) => setSegment(e.target.value)}
            >
              <option value="">All segments</option>
              {segments.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="brand-directory-grid">
          {shown.map((item) => {
            const card = (
              <>
                <span className="brand-card-logo">
                  <NextImage field={item.fields?.Logo} width={240} height={120} />
                </span>
                <span className="brand-card-name">
                  <Text field={item.fields?.Name} />
                </span>
                <span className="brand-card-view" aria-hidden="true">
                  VIEW
                  <svg viewBox="0 0 16 10" width="16" height="10">
                    <path d="M0 5h14M10 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  </svg>
                </span>
              </>
            );
            return (
              <div key={item.id} className="brand-card" data-segment={item.fields?.Segment?.value ?? ''}>
                {!isEditing && item.fields?.Link?.value?.href ? (
                  <Link field={item.fields.Link} className="brand-card-link" showLinkTextWithChildrenPresent={false}>
                    {card}
                  </Link>
                ) : (
                  <div className="brand-card-link">
                    {card}
                    {isEditing && <Link field={item.fields?.Link ?? { value: {} }} />}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const Default = (props: BrandDirectoryProps): JSX.Element | null => <Directory props={props} variant="default" />;

export const Idex = (props: BrandDirectoryProps): JSX.Element | null => <Directory props={props} variant="idex" />;
