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

/* RotoRooter: prose in the page container; navy uppercase condensed headings, 16/26 body, blue underlined links. */
export const RotoRooter = (props: RichTextProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  return (
    <div className={`component rich-text rr-prose ${props.params?.styles || ''}`.trim()} id={id ? id : undefined}>
      <div className="container">
        {props.fields ? (
          <JssRichText field={props.fields.Text} className="rr-prose__body" />
        ) : (
          <span className="is-empty-hint">Rich text</span>
        )}
      </div>
    </div>
  );
};
