import { JSX } from 'react';
import {
  Field,
  ImageField,
  Link as ContentSdkLink,
  LinkField,
  NextImage as ContentSdkImage,
  RichText,
  RichTextField,
  Text,
} from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';

type JsonValue<T> = { jsonValue: T };

interface FeatureListItem {
  id: string;
  image?: JsonValue<ImageField>;
  logo?: JsonValue<ImageField>;
  title?: JsonValue<Field<string>>;
  text?: JsonValue<RichTextField>;
  link?: JsonValue<LinkField>;
}

interface FeatureListFields {
  data?: {
    datasource?: {
      title?: JsonValue<Field<string>>;
      text?: JsonValue<RichTextField>;
      children?: { results?: FeatureListItem[] };
    };
  };
}

export type FeatureListProps = ComponentProps & {
  fields: FeatureListFields;
};

type Layout = 'grid' | 'rows' | 'toggles';

const hasValue = (f?: { value?: unknown }) => !!f && f.value !== undefined && f.value !== '';
const hasImage = (f?: ImageField) => !!f?.value?.src;
const hasLink = (f?: LinkField) => !!(f?.value?.href || f?.value?.text);

/** Grid shape follows the items: photos only -> 2 per row, labels only -> up to 6, else 3. */
const gridMode = (items: FeatureListItem[]): 'photos' | 'labels' | 'cards' => {
  const anyText = items.some((i) => hasValue(i.text?.jsonValue));
  const anyTitle = items.some((i) => hasValue(i.title?.jsonValue));
  if (!anyText && !anyTitle) return 'photos';
  if (!anyText) return 'labels';
  return 'cards';
};

/** Decoration, drawn in code (R26). */
const Chevron = (): JSX.Element => (
  <svg className="feature-list__chevron" viewBox="0 0 512 512" width={14} height={14} fill="currentColor" aria-hidden="true">
    <path d="M233.4 406.6c12.5 12.5 32.8 12.5 45.3 0l192-192c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L256 338.7 86.6 169.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l192 192z" />
  </svg>
);

const render = (props: FeatureListProps, layout: Layout, look: string): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const styles = props.params?.styles || '';
  const isEditing = !!props.page?.mode?.isEditing;
  const datasource = props.fields?.data?.datasource;

  if (!datasource) {
    return (
      <div className={`component feature-list ${styles}`} id={id || undefined}>
        <div className="component-content">
          <span className="is-empty-hint">FeatureList</span>
        </div>
      </div>
    );
  }

  const items = datasource.children?.results ?? [];
  const title = datasource.title?.jsonValue;
  const text = datasource.text?.jsonValue;
  const mode = gridMode(items);
  const cols = mode === 'photos' ? Math.min(Math.max(items.length, 1), 2) : mode === 'labels' ? Math.min(Math.max(items.length, 1), 6) : Math.min(Math.max(items.length, 1), 3);
  // Band colour: a style choice the editor makes per placement (rendering parameter "Background": a theme
  // background name such as main, saturated, dark, light, black, charcoal, accent, grey). Never content.
  const background = (props.params?.Background || '').toLowerCase().replace(/[^a-z-]/g, '');
  const bgClass = background ? `bg-band-${background}` : '';
  // Card picture size per placement (rendering parameter "ImageSize": small | medium | large).
  const imageSize = (props.params?.ImageSize || '').toLowerCase().replace(/[^a-z]/g, '');
  const sizeClass = imageSize ? `feature-list--image-${imageSize}` : '';
  // Grid columns: from the content by default; an editor may fix them per placement (rendering parameter "Columns", 1-6),
  // e.g. one wide card per row.
  const columnsParam = parseInt(props.params?.Columns || '', 10);
  const gridCols = columnsParam >= 1 && columnsParam <= 6 ? columnsParam : cols;
  // Item titles are sub-headings only under a list heading; without one (or as short labels) they are captions.
  const itemTitleTag = mode === 'cards' && hasValue(title) ? 'h3' : 'p';

  return (
    <div
      className={`component component-spaced feature-list feature-list--${layout} feature-list--${mode} ${look} ${bgClass} ${sizeClass} ${styles}`}
      id={id || undefined}
    >
      <div className="container">
        {(hasValue(title) || hasValue(text) || isEditing) && (
          <div className="feature-list__intro">
            {(hasValue(title) || isEditing) && <Text tag="h2" className="feature-list__title" field={title} />}
            {(hasValue(text) || isEditing) && <RichText className="feature-list__text" field={text} />}
          </div>
        )}

        {layout === 'grid' ? (
          <div className={`feature-list__grid feature-list__grid--cols-${gridCols} row row-cols-1 row-cols-sm-${Math.min(2, gridCols)} row-cols-lg-${gridCols} g-4`}>
            {items.map((item) => (
              <div className="col" key={item.id}>
                <div className="feature-list__item">
                  {(hasImage(item.image?.jsonValue) || isEditing) && (
                    <div className="feature-list__media">
                      <ContentSdkImage
                        field={item.image?.jsonValue}
                        width={mode === 'photos' || gridCols === 1 ? 1080 : 400}
                        height={mode === 'photos' || gridCols === 1 ? 640 : 400}
                      />
                    </div>
                  )}
                  {(hasValue(item.title?.jsonValue) || isEditing) && (
                    <Text tag={itemTitleTag} className="feature-list__item-title" field={item.title?.jsonValue} />
                  )}
                  {(hasValue(item.text?.jsonValue) || isEditing) && (
                    <RichText className="feature-list__item-text" field={item.text?.jsonValue} />
                  )}
                  {(hasLink(item.link?.jsonValue) || isEditing) && (
                    <ContentSdkLink className="feature-list__item-link" field={item.link?.jsonValue as LinkField} />
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : layout === 'toggles' ? (
          <div className="feature-list__toggles">
            {items.map((item) =>
              hasValue(item.text?.jsonValue) || isEditing ? (
                <details className="feature-list__toggle" key={item.id}>
                  <summary className="feature-list__toggle-head">
                    <Text tag="span" field={item.title?.jsonValue} />
                    <Chevron />
                  </summary>
                  <div className="feature-list__toggle-body">
                    <RichText className="feature-list__item-text" field={item.text?.jsonValue} />
                    {(hasLink(item.link?.jsonValue) || isEditing) && (
                      <ContentSdkLink className="feature-list__item-link" field={item.link?.jsonValue as LinkField} />
                    )}
                  </div>
                </details>
              ) : (
                <ContentSdkLink
                  key={item.id}
                  className="feature-list__toggle feature-list__toggle-head"
                  field={item.link?.jsonValue as LinkField}
                >
                  <span>{item.title?.jsonValue?.value || item.link?.jsonValue?.value?.text}</span>
                  <Chevron />
                </ContentSdkLink>
              )
            )}
          </div>
        ) : (
          <div className="feature-list__rows">
            {items.map((item) => (
              <div className="feature-list__row row align-items-center g-4" key={item.id}>
                {(hasImage(item.image?.jsonValue) || isEditing) && (
                  <div className="col-12 col-md-5 feature-list__media">
                    <ContentSdkImage field={item.image?.jsonValue} width={720} height={480} />
                  </div>
                )}
                <div className="col feature-list__body">
                  {(hasImage(item.logo?.jsonValue) || isEditing) && (
                    <div className="feature-list__logo">
                      <ContentSdkImage field={item.logo?.jsonValue} width={330} height={60} />
                    </div>
                  )}
                  {(hasValue(item.title?.jsonValue) || isEditing) && (
                    <Text tag="h3" className="feature-list__item-title" field={item.title?.jsonValue} />
                  )}
                  {(hasValue(item.text?.jsonValue) || isEditing) && (
                    <RichText className="feature-list__item-text" field={item.text?.jsonValue} />
                  )}
                  {(hasLink(item.link?.jsonValue) || isEditing) && (
                    <ContentSdkLink className="feature-list__item-link button" field={item.link?.jsonValue as LinkField} />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const Default = (props: FeatureListProps): JSX.Element => render(props, 'grid', '');
export const Rows = (props: FeatureListProps): JSX.Element => render(props, 'rows', '');
export const MicroLam = (props: FeatureListProps): JSX.Element => render(props, 'grid', 'feature-list--micro-lam');
export const MicroLamRows = (props: FeatureListProps): JSX.Element => render(props, 'rows', 'feature-list--micro-lam');
export const Toggles = (props: FeatureListProps): JSX.Element => render(props, 'toggles', '');
export const MicroLamToggles = (props: FeatureListProps): JSX.Element =>
  render(props, 'toggles', 'feature-list--micro-lam');
