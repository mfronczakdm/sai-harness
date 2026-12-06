'use client';

import { JSX } from 'react';
import {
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

interface Fields {
  Heading?: Field<string>;
  Text?: RichTextField;
  Image?: ImageField;
  Title1?: Field<string>;
  Text1?: RichTextField;
  Image1?: ImageField;
  Link1?: LinkField;
  Title2?: Field<string>;
  Text2?: RichTextField;
  Image2?: ImageField;
  Link2?: LinkField;
  Title3?: Field<string>;
  Text3?: RichTextField;
  Image3?: ImageField;
  Link3?: LinkField;
  Title4?: Field<string>;
  Text4?: RichTextField;
  Image4?: ImageField;
  Link4?: LinkField;
  Subheading?: Field<string>;
}

export type TextColumnsProps = {
  params: { [key: string]: string };
  fields?: Fields;
};

type Block = { title?: Field<string>; text?: RichTextField; image?: ImageField; link?: LinkField };

const blocksOf = (f: Fields | undefined): Block[] => [
  { title: f?.Title1, text: f?.Text1, image: f?.Image1, link: f?.Link1 },
  { title: f?.Title2, text: f?.Text2, image: f?.Image2, link: f?.Link2 },
  { title: f?.Title3, text: f?.Text3, image: f?.Image3, link: f?.Link3 },
  { title: f?.Title4, text: f?.Text4, image: f?.Image4, link: f?.Link4 },
];

const hasBlock = (b: Block): boolean =>
  !!(b.title?.value || b.text?.value || b.image?.value?.src || b.link?.value?.href);

const TextColumnsView = ({
  props,
  variant,
  inlineLinks = false,
}: {
  props: TextColumnsProps;
  variant: string;
  /** Intro look: each block is an icon followed by a text link (no title, text or button). */
  inlineLinks?: boolean;
}): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const f = props.fields;

  if (!f) {
    return (
      <div className={`component text-columns ${variant} ${sxaStyles}`} id={id ? id : undefined}>
        <div className="component-content">
          <span className="is-empty-hint">Text Columns</span>
        </div>
      </div>
    );
  }

  const blocks = blocksOf(f).filter((b) => isEditing || hasBlock(b));
  const cols = Math.max(1, Math.min(blocks.length, 4));

  return (
    <section className={`component text-columns ${variant} ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        {(isEditing || f.Heading?.value) && f.Heading && (
          <h2 className="text-columns-heading">
            <Text field={f.Heading} />
          </h2>
        )}
        {(isEditing || f.Text?.value) && f.Text && <RichText field={f.Text} className="text-columns-intro" />}
        {(isEditing || f.Image?.value?.src) && f.Image && (
          <div className="text-columns-image">
            <Image field={f.Image} className="img-fluid" />
          </div>
        )}
        {blocks.length > 0 && (
          <div className={`text-columns-row cols-${cols}`}>
            {inlineLinks &&
              blocks.map((b, i) => (
                <div className="text-columns-block text-columns-inline" key={i}>
                  {(isEditing || b.image?.value?.src) && b.image && <Image field={b.image} className="text-columns-inline-icon" />}
                  {(isEditing || b.link?.value?.href) && b.link && <Link field={b.link} className="text-columns-inline-link" />}
                </div>
              ))}
            {!inlineLinks && blocks.map((b, i) => (
              <div className="text-columns-block" key={i}>
                {(isEditing || b.image?.value?.src) && b.image && (
                  <div className="text-columns-block-image">
                    <Image field={b.image} className="img-fluid" />
                  </div>
                )}
                {(isEditing || b.title?.value) && b.title && (
                  <h3 className="text-columns-block-title">
                    <Text field={b.title} />
                  </h3>
                )}
                {(isEditing || b.text?.value) && b.text && (
                  <RichText field={b.text} className="text-columns-block-text" />
                )}
                {(isEditing || b.link?.value?.href) && b.link && (
                  <Link field={b.link} className="button button-main text-columns-block-button" />
                )}
              </div>
            ))}
          </div>
        )}
        {(isEditing || f.Subheading?.value) && f.Subheading && (
          <p className="text-columns-subheading">
            <Text field={f.Subheading} />
          </p>
        )}
      </div>
    </section>
  );
};

export const Default = (props: TextColumnsProps): JSX.Element => (
  <TextColumnsView props={props} variant="variant-default" />
);

export const IdexHs = (props: TextColumnsProps): JSX.Element => (
  <TextColumnsView props={props} variant="variant-idex-hs" />
);

export const IdexHsBlue = (props: TextColumnsProps): JSX.Element => (
  <TextColumnsView props={props} variant="variant-idex-hs look-blue" />
);

export const IdexHsGreen = (props: TextColumnsProps): JSX.Element => (
  <TextColumnsView props={props} variant="variant-idex-hs look-green" />
);

export const IdexHsIntro = (props: TextColumnsProps): JSX.Element => (
  <TextColumnsView props={props} variant="variant-idex-hs look-intro" inlineLinks />
);

/** A full-width banner image, then two columns: the intro text on the left, the blocks stacked on the right (text above its image). */
export const IdexHsSplit = (props: TextColumnsProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const f = props.fields;
  if (!f) return <TextColumnsView props={props} variant="variant-idex-hs look-split" />;
  const blocks = blocksOf(f).filter((b) => isEditing || hasBlock(b));

  return (
    <section className={`component text-columns variant-idex-hs look-split ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        {(isEditing || f.Image?.value?.src) && f.Image && (
          <div className="text-columns-image">
            <Image field={f.Image} className="img-fluid" />
          </div>
        )}
        {(isEditing || f.Heading?.value) && f.Heading && (
          <h2 className="text-columns-heading">
            <Text field={f.Heading} />
          </h2>
        )}
        <div className="text-columns-split">
          <div className="text-columns-split-main">
            {(isEditing || f.Text?.value) && f.Text && <RichText field={f.Text} className="text-columns-intro" />}
          </div>
          <div className="text-columns-split-side">
            {blocks.map((b, i) => (
              <div className="text-columns-block" key={i}>
                {(isEditing || b.title?.value) && b.title && (
                  <h3 className="text-columns-block-title">
                    <Text field={b.title} />
                  </h3>
                )}
                {(isEditing || b.text?.value) && b.text && <RichText field={b.text} className="text-columns-block-text" />}
                {(isEditing || b.image?.value?.src) && b.image && (
                  <div className="text-columns-block-image">
                    <Image field={b.image} className="img-fluid" />
                  </div>
                )}
                {(isEditing || b.link?.value?.href) && b.link && (
                  <Link field={b.link} className="button button-main text-columns-block-button" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

/** One narrow column: each block's title directly above its text (FAQs, a testimonial). */
export const IdexHsStacked = (props: TextColumnsProps): JSX.Element => (
  <TextColumnsView props={props} variant="variant-idex-hs look-stacked" />
);
