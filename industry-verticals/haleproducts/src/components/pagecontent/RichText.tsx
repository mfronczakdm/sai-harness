'use client';

import { JSX } from 'react';
import { Field, RichText as JssRichText } from '@sitecore-content-sdk/nextjs';

interface Fields {
  Text: Field<string>;
}

export type RichTextProps = {
  params: { [key: string]: string };
  fields: Fields;
};

export const Default = (props: RichTextProps): JSX.Element => {
  const text = props.fields ? (
    <JssRichText field={props.fields.Text} />
  ) : (
    <span className="is-empty-hint">Rich text</span>
  );
  const id = props.params.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div className={`component rich-text ${sxaStyles}`} id={id ? id : undefined}>
      <div className="component-content">{text}</div>
    </div>
  );
};

/* Hale variant: a heading and paragraphs in the Hale content width and type (Manrope headings, 16/24 text). */
export const Hale = (props: RichTextProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <section className={`component rich-text variant-hale ${sxaStyles}`} id={id || undefined}>
      <div className="hale-container">
        {props.fields?.Text ? (
          <JssRichText field={props.fields.Text} className="hale-rich-text" />
        ) : (
          <span className="is-empty-hint">Rich text</span>
        )}
      </div>
    </section>
  );
};
