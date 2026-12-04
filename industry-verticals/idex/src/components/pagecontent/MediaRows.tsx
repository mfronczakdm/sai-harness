'use client';

import { JSX } from 'react';
import {
  Field,
  ImageField,
  LinkField,
  RichTextField,
  Text,
  RichText,
  Link,
  NextImage,
  useSitecore,
} from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';

// List component: stacked image-and-text rows (datasource children). Divider and link chevron are drawn in code (R26).
type MediaRowItem = {
  id: string;
  title?: { jsonValue: Field<string> };
  text?: { jsonValue: RichTextField };
  image?: { jsonValue: ImageField };
  link?: { jsonValue: LinkField };
};

export type MediaRowsProps = ComponentProps & {
  params: { [key: string]: string };
  fields: {
    data?: {
      datasource?: {
        id?: string;
        children?: { results?: MediaRowItem[] };
      };
    };
  };
};

const Chevron = (): JSX.Element => (
  <svg className="media-rows-chevron" viewBox="0 0 10 16" width="10" height="16" aria-hidden="true">
    <path d="M1.5 1.5 8 8l-6.5 6.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
  </svg>
);

const Rows = ({ props, variant }: { props: MediaRowsProps; variant: string }): JSX.Element | null => {
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const id = props.params?.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;
  const datasource = props.fields?.data?.datasource;
  const rows = datasource?.children?.results ?? [];

  if (!datasource) {
    return isEditing ? (
      <div className={`component media-rows ${sxaStyles}`}>
        <div className="component-content">MediaRows: choose a datasource</div>
      </div>
    ) : null;
  }

  return (
    <div className={`component media-rows variant-${variant} ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        {rows.map((row, i) => {
          const hasLink = isEditing || !!row.link?.jsonValue?.value?.href;
          return (
            <div key={row.id} className={`media-row ${i % 2 === 1 ? 'media-row-reverse' : ''}`}>
              <div className="media-row-image">
                {(isEditing || row.image?.jsonValue?.value?.src) && (
                  <NextImage field={row.image?.jsonValue} width={720} height={480} className="img-fluid" />
                )}
              </div>
              <div className="media-row-content">
                <h2 className="media-row-title">
                  {hasLink && !isEditing ? (
                    <Link field={row.link!.jsonValue!} className="media-row-title-link" showLinkTextWithChildrenPresent={false}>
                      <Text field={row.title?.jsonValue} />
                      <Chevron />
                    </Link>
                  ) : (
                    <Text field={row.title?.jsonValue} />
                  )}
                </h2>
                <span className="media-row-divider" aria-hidden="true" />
                <RichText field={row.text?.jsonValue} className="media-row-text" />
                {variant === 'idex'
                  ? hasLink && (
                      <Link field={row.link?.jsonValue ?? { value: {} }} className="media-row-button idex-text-button" />
                    )
                  : isEditing && <Link field={row.link?.jsonValue ?? { value: {} }} className="media-row-edit-link" />}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const Default = (props: MediaRowsProps): JSX.Element | null => <Rows props={props} variant="default" />;

export const Idex = (props: MediaRowsProps): JSX.Element | null => <Rows props={props} variant="idex" />;
