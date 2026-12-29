import { JSX } from 'react';
import {
  Field,
  ImageField,
  LinkField,
  Link as ContentSdkLink,
  NextImage as ContentSdkImage,
  RichText,
  Text,
} from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';

/** A Link field that may be missing: render-safe empty value. */
const lf = (l?: LinkField): LinkField => l ?? { value: {} };

/**
 * ServiceGrid: a list component. Parent: Title. Children: Icon, Title, Text, Link.
 * Default / RotoRooter: a static 3-column grid of icon + linked title + text.
 * RotoRooterStacked: the same items one per row, no icons (titled paragraphs).
 * Parent Text (intro), Note (closing paragraph) and Link (one button), added for the water heater page:
 * RotoRooterProblemCards: navy band; heading, intro, white cards with a round icon on top, title and a bullet list (item Text).
 * RotoRooterTipCards: heading, intro, cards with a navy title bar and centred text, one centred button.
 * RotoRooterChecklist: heading, intro, the item titles as a bulleted list, the closing note.
 */

type JsonValue<T> = { jsonValue?: T };

interface GridItem {
  id: string;
  icon?: JsonValue<ImageField>;
  title?: JsonValue<Field<string>>;
  text?: JsonValue<Field<string>>;
  link?: JsonValue<LinkField>;
}

interface ServiceGridFields {
  data?: {
    datasource?: {
      title?: JsonValue<Field<string>>;
      text?: JsonValue<Field<string>>;
      note?: JsonValue<Field<string>>;
      link?: JsonValue<LinkField>;
      children?: { results?: GridItem[] };
    };
  };
}

type ServiceGridProps = ComponentProps & { fields: ServiceGridFields };

const Chevron = (): JSX.Element => (
  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
    <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3" />
  </svg>
);

const ItemTitle = ({ item, isEditing }: { item: GridItem; isEditing: boolean }): JSX.Element => {
  const link = item.link?.jsonValue;
  if (link?.value?.href && !isEditing) {
    return (
      <h3 className="service-grid__item-title">
        <ContentSdkLink field={lf(link)} className="service-grid__item-link">
          <Text field={item.title?.jsonValue} />
          <Chevron />
        </ContentSdkLink>
      </h3>
    );
  }
  return (
    <>
      <h3 className="service-grid__item-title">
        <Text field={item.title?.jsonValue} />
      </h3>
      {isEditing && <ContentSdkLink field={lf(link)} className="service-grid__item-link-edit" />}
    </>
  );
};

const Grid = ({ props, look }: { props: ServiceGridProps; look: 'grid' | 'stacked' }): JSX.Element => {
  const ds = props.fields?.data?.datasource;
  const id = props.params?.RenderingIdentifier;
  const isEditing = !!props.page?.mode?.isEditing;
  if (!ds) {
    return (
      <section className={`component service-grid ${props.params?.styles || ''}`}>
        <div className="container py-5 text-center">ServiceGrid: no datasource selected</div>
      </section>
    );
  }
  const items = ds.children?.results ?? [];
  return (
    <section
      className={`component service-grid service-grid--${look} ${props.params?.styles || ''}`.trim()}
      id={id ? id : undefined}
    >
      <div className="container">
        {(ds.title?.jsonValue?.value || isEditing) && (
          <h2 className="service-grid__title">
            <Text field={ds.title?.jsonValue} />
          </h2>
        )}
        <div className="service-grid__items">
          {items.map((item) => (
            <div key={item.id} className="service-grid__item">
              {look === 'grid' && (item.icon?.jsonValue?.value?.src || isEditing) && (
                <div className="service-grid__icon">
                  <ContentSdkImage field={item.icon?.jsonValue} />
                </div>
              )}
              <div className="service-grid__body">
                <ItemTitle item={item} isEditing={isEditing} />
                <RichText field={item.text?.jsonValue} className="service-grid__text" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

/**
 * RotoRooterFaq: the items as an accordion (item Title = question, item Text = answer); native details/summary, no client state.
 * open: every answer shown (the live city pages that list their FAQ open, without a Read More button).
 */
const Faq = ({ props, open = false }: { props: ServiceGridProps; open?: boolean }): JSX.Element => {
  const ds = props.fields?.data?.datasource;
  const id = props.params?.RenderingIdentifier;
  const isEditing = !!props.page?.mode?.isEditing;
  if (!ds) {
    return (
      <section className={`component service-grid ${props.params?.styles || ''}`}>
        <div className="container py-5 text-center">ServiceGrid: no datasource selected</div>
      </section>
    );
  }
  const items = ds.children?.results ?? [];
  const anchor = id || 'faq';
  return (
    <section
      className={`component service-grid rr-faq rr-faq--grid ${props.params?.styles || ''}`.trim()}
      id={anchor}
    >
      <div className="container">
        {(ds.title?.jsonValue?.value || isEditing) && (
          <h2 className="rr-faq__title">
            <Text field={ds.title?.jsonValue} />
          </h2>
        )}
        {items.map((item) => (
          <details key={item.id} className="rr-faq__item" open={isEditing || open}>
            <summary className="rr-faq__q">
              <h3 className="rr-faq__q-text">
                <Text field={item.title?.jsonValue} />
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false" className="rr-faq__chev">
                  <path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="3" />
                </svg>
              </h3>
            </summary>
            <RichText field={item.text?.jsonValue} className="rr-faq__a" />
          </details>
        ))}
        {/* "Read More" opens every answer (CSS :target on the section), drawn in code: no field */}
        {!isEditing && !open && items.length > 0 && (
          <a className="rr-faq__more-btn" href={`#${anchor}`}>
            Read More
          </a>
        )}
      </div>
    </section>
  );
};

type DS = NonNullable<NonNullable<ServiceGridFields['data']>['datasource']>;
const val = (f?: JsonValue<Field<string>>): boolean => !!f?.jsonValue?.value;
const hasLink = (l?: JsonValue<LinkField>): boolean => !!l?.jsonValue?.value?.href;

const Empty = ({ props }: { props: ServiceGridProps }): JSX.Element => (
  <section className={`component service-grid ${props.params?.styles || ''}`}>
    <div className="container py-5 text-center">ServiceGrid: no datasource selected</div>
  </section>
);

/** The band heading and intro shared by the card and checklist looks. */
const Head = ({ ds, isEditing }: { ds: DS; isEditing: boolean }): JSX.Element => (
  <>
    {(val(ds.title) || isEditing) && (
      <h2 className="rr-sg__title">
        <Text field={ds.title?.jsonValue} />
      </h2>
    )}
    {(val(ds.text) || isEditing) && <RichText field={ds.text?.jsonValue} className="rr-sg__intro" />}
  </>
);

const Button = ({ ds, isEditing }: { ds: DS; isEditing: boolean }): JSX.Element | null =>
  hasLink(ds.link) || isEditing ? (
    <div className="rr-sg__actions">
      <ContentSdkLink field={lf(ds.link?.jsonValue)} className="rr-btn" />
    </div>
  ) : null;

const Cards = ({ props, look }: { props: ServiceGridProps; look: 'problems' | 'tips' }): JSX.Element => {
  const ds = props.fields?.data?.datasource;
  const id = props.params?.RenderingIdentifier;
  const isEditing = !!props.page?.mode?.isEditing;
  if (!ds) return <Empty props={props} />;
  const items = ds.children?.results ?? [];
  return (
    <section className={`component service-grid rr-sg rr-sg--${look} ${props.params?.styles || ''}`.trim()} id={id ? id : undefined}>
      <div className="container">
        <Head ds={ds} isEditing={isEditing} />
        <ul className="rr-sg__cards">
          {items.map((item) => (
            <li key={item.id} className="rr-sg__card">
              {look === 'problems' && (item.icon?.jsonValue?.value?.src || isEditing) && (
                <span className="rr-sg__icon">
                  <ContentSdkImage field={item.icon?.jsonValue} width={60} height={60} />
                </span>
              )}
              <h3 className="rr-sg__card-title">
                <Text field={item.title?.jsonValue} />
              </h3>
              <RichText field={item.text?.jsonValue} className="rr-sg__card-text" />
            </li>
          ))}
        </ul>
        <Button ds={ds} isEditing={isEditing} />
      </div>
    </section>
  );
};

const Checklist = ({ props }: { props: ServiceGridProps }): JSX.Element => {
  const ds = props.fields?.data?.datasource;
  const id = props.params?.RenderingIdentifier;
  const isEditing = !!props.page?.mode?.isEditing;
  if (!ds) return <Empty props={props} />;
  const items = ds.children?.results ?? [];
  return (
    <section className={`component service-grid rr-sg rr-sg--checklist ${props.params?.styles || ''}`.trim()} id={id ? id : undefined}>
      <div className="container">
        <Head ds={ds} isEditing={isEditing} />
        <ul className="rr-sg__list">
          {items.map((item) => (
            <li key={item.id}>
              <Text field={item.title?.jsonValue} />
            </li>
          ))}
        </ul>
        {(val(ds.note) || isEditing) && <RichText field={ds.note?.jsonValue} className="rr-sg__note" />}
        <Button ds={ds} isEditing={isEditing} />
      </div>
    </section>
  );
};

export const Default = (props: ServiceGridProps): JSX.Element => <Grid props={props} look="grid" />;
export const RotoRooterProblemCards = (props: ServiceGridProps): JSX.Element => <Cards props={props} look="problems" />;
export const RotoRooterTipCards = (props: ServiceGridProps): JSX.Element => <Cards props={props} look="tips" />;
export const RotoRooterChecklist = (props: ServiceGridProps): JSX.Element => <Checklist props={props} />;
export const RotoRooterFaq = (props: ServiceGridProps): JSX.Element => <Faq props={props} />;
export const RotoRooterFaqOpen = (props: ServiceGridProps): JSX.Element => <Faq props={props} open />;
export const RotoRooter = (props: ServiceGridProps): JSX.Element => <Grid props={props} look="grid" />;
export const RotoRooterStacked = (props: ServiceGridProps): JSX.Element => <Grid props={props} look="stacked" />;
