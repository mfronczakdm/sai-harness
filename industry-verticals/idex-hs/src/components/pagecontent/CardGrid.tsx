'use client';

import { JSX } from 'react';
import {
  ComponentParams,
  ComponentRendering,
  Field,
  ImageField,
  LinkField,
  RichTextField,
  Image,
  Link,
  RichText,
  Text,
  useSitecore,
} from '@sitecore-content-sdk/nextjs';

type Card = {
  id: string;
  image?: { jsonValue: ImageField };
  title?: { jsonValue: Field<string> };
  text?: { jsonValue: RichTextField };
  link?: { jsonValue: LinkField };
  newRow?: { jsonValue: Field<boolean | string> };
};

type Datasource = {
  id: string;
  name: string;
  heading?: { jsonValue: Field<string> };
  text?: { jsonValue: RichTextField };
  image?: { jsonValue: ImageField };
  /** The video's embed URL (a General Link). */
  video?: { jsonValue: LinkField };
  heading2?: { jsonValue: Field<string> };
  link?: { jsonValue: LinkField };
  /** Closing text below the closing link. */
  text2?: { jsonValue: RichTextField };
  children?: { results?: Card[] };
};

export type CardGridProps = {
  rendering: ComponentRendering & { params: ComponentParams };
  params: ComponentParams;
  fields: { data?: { datasource?: Datasource } };
};

const isTicked = (f?: Field<boolean | string>): boolean => f?.value === true || f?.value === '1';

/** Splits the cards into rows: a ticked NewRow starts a new row. */
const toRows = (cards: Card[]): Card[][] => {
  const rows: Card[][] = [];
  cards.forEach((card, i) => {
    if (i === 0 || isTicked(card.newRow?.jsonValue)) rows.push([]);
    rows[rows.length - 1].push(card);
  });
  return rows;
};

const CardItem = ({ card, isEditing }: { card: Card; isEditing: boolean }): JSX.Element => (
  <div className="card-grid-card">
    {(isEditing || card.image?.jsonValue?.value?.src) && card.image?.jsonValue && (
      <div className="card-grid-card-image">
        <Image field={card.image.jsonValue} className="img-fluid" />
      </div>
    )}
    <div className="card-grid-card-body">
      {card.title?.jsonValue && (
        <h3 className="card-grid-card-title">
          {/* A link without its own text links the title; a link with text is drawn as a button below */}
          {card.link?.jsonValue?.value?.href && !card.link.jsonValue.value.text && !isEditing ? (
            <Link field={card.link.jsonValue}>
              <Text field={card.title.jsonValue} />
            </Link>
          ) : (
            <Text field={card.title.jsonValue} />
          )}
        </h3>
      )}
      {(isEditing || card.text?.jsonValue?.value) && card.text?.jsonValue && (
        <RichText field={card.text.jsonValue} className="card-grid-card-text" />
      )}
      {(isEditing || (card.link?.jsonValue?.value?.href && card.link?.jsonValue?.value?.text)) && card.link?.jsonValue && (
        <Link field={card.link.jsonValue} className="button button-main card-grid-card-button" />
      )}
    </div>
  </div>
);

const CardGridView = ({ props, variant }: { props: CardGridProps; variant: string }): JSX.Element => {
  const onBand = /\blook-(blue|teal)\b/.test(variant);
  const id = props.params?.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const ds = props.fields?.data?.datasource;

  if (!ds) {
    return (
      <div className={`component card-grid ${variant} ${sxaStyles}`} id={id ? id : undefined}>
        <div className="component-content">
          <span className="is-empty-hint">Card Grid</span>
        </div>
      </div>
    );
  }

  const cards = ds.children?.results ?? [];
  const rows = toRows(cards);
  const videoHref = ds.video?.jsonValue?.value?.href;
  // Heading2 sits before the first row that a ticked NewRow starts
  const secondStart = rows.findIndex((row) => isTicked(row[0]?.newRow?.jsonValue));

  return (
    <section className={`component card-grid ${variant} ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        {(isEditing || ds.heading?.jsonValue?.value) && ds.heading?.jsonValue && (
          <h2 className="card-grid-heading">
            <Text field={ds.heading.jsonValue} />
          </h2>
        )}
        {(isEditing || ds.text?.jsonValue?.value) && ds.text?.jsonValue && (
          <RichText field={ds.text.jsonValue} className="card-grid-intro" />
        )}
        {(isEditing || ds.image?.jsonValue?.value?.src) && ds.image?.jsonValue && (
          <div className="card-grid-image">
            <Image field={ds.image.jsonValue} className="img-fluid" />
          </div>
        )}
        {videoHref && !isEditing && (
          <div className="card-grid-video ratio ratio-16x9">
            <iframe
              src={videoHref}
              title={ds.heading?.jsonValue?.value || 'Video'}
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}
        {isEditing && ds.video?.jsonValue && (
          <div className="card-grid-edit-link">
            <Link field={ds.video.jsonValue}>Video link</Link>
          </div>
        )}
        <div className="card-grid-rows">
          {rows.map((row, r) => {
            const detailed = row.some((c) => !!c.text?.jsonValue?.value);
            const cols = detailed ? (row.length <= 3 ? row.length : 2) : Math.min(row.length, 6);
            const startsSecondPart = secondStart >= 0 && r >= secondStart;
            return (
              <div
                key={row[0]?.id ?? r}
                className={`card-grid-group ${startsSecondPart ? 'is-second' : 'is-first'}`}
              >
                {r === secondStart &&
                  (isEditing || ds.heading2?.jsonValue?.value) &&
                  ds.heading2?.jsonValue && (
                    <h3 className="card-grid-heading2">
                      <Text field={ds.heading2.jsonValue} />
                    </h3>
                  )}
                <div className={`card-grid-row cols-${cols} ${detailed ? 'is-detailed' : 'is-icons'}`}>
                  {row.map((card) => (
                    <CardItem key={card.id} card={card} isEditing={isEditing} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        {(isEditing || ds.link?.jsonValue?.value?.href) &&
          ds.link?.jsonValue &&
          (onBand ? (
            // on a coloured band the closing link is a large bold text link
            <h3 className="card-grid-footer-link">
              <Link field={ds.link.jsonValue} />
            </h3>
          ) : (
            <div className="card-grid-footer-link">
              <Link field={ds.link.jsonValue} className="button button-main" />
            </div>
          ))}
        {(isEditing || ds.text2?.jsonValue?.value) && ds.text2?.jsonValue && (
          <RichText field={ds.text2.jsonValue} className="card-grid-outro" />
        )}
      </div>
    </section>
  );
};

export const Default = (props: CardGridProps): JSX.Element => <CardGridView props={props} variant="variant-default" />;

export const IdexHs = (props: CardGridProps): JSX.Element => <CardGridView props={props} variant="variant-idex-hs" />;

export const IdexHsBlue = (props: CardGridProps): JSX.Element => (
  <CardGridView props={props} variant="variant-idex-hs look-blue" />
);

export const IdexHsTeal = (props: CardGridProps): JSX.Element => (
  <CardGridView props={props} variant="variant-idex-hs look-teal" />
);

/** Grey horizontal tiles: the card's image beside its title and text. */
export const IdexHsTiles = (props: CardGridProps): JSX.Element => (
  <CardGridView props={props} variant="variant-idex-hs look-tiles" />
);
