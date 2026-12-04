'use client';

import { useState, JSX } from 'react';
import { Field, ImageField, NextImage, RichText, Text } from '@sitecore-content-sdk/nextjs';

interface AccordionItemFields {
  Icon: ImageField;
  Title: Field<string>;
  Content: Field<string>;
}

export type AccordionItemProps = {
  fields: AccordionItemFields;
  name: string;
  url?: string;
};

export type AccordionProps = {
  params: { [key: string]: string };
  fields: {
    items: AccordionItemProps[];
  };
};

const AccordionItem = ({ item }: { item: AccordionItemProps }): JSX.Element => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="accordion-group">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={`button-clear-appearance ${isExpanded ? 'expanded' : ''}`}
      >
        <div className="icon-wrapper">
          <NextImage field={item.fields.Icon} width={32} height={32} />
        </div>
        <h3 className="display-6 fw-bold mb-0">
          <Text field={item.fields.Title} />
        </h3>
        <span className="button-icon-wrapper">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 512 512"
            width={23}
            fill="currentColor"
          >
            <path d="M233.4 406.6c12.5 12.5 32.8 12.5 45.3 0l192-192c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L256 338.7 86.6 169.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l192 192z" />
          </svg>
        </span>
      </button>
      <div className={`content-wrapper ${isExpanded ? 'd-block' : 'd-none'}`}>
        <div className="row justify-content-end">
          <div className="col-12 col-lg-6">
            <div className="rich-text styled-list">
              <RichText field={item.fields.Content} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const Default = (props: AccordionProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const accordionItems = props.fields?.items;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div className={`component accordion component-spaced ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        {accordionItems?.map((item) => (
          <AccordionItem key={item.url} item={item} />
        ))}
      </div>
    </div>
  );
};

const IdexAccordionItem = ({ item, index }: { item: AccordionItemProps; index: number }): JSX.Element => {
  const [isExpanded, setIsExpanded] = useState(false);
  const panelId = `idex-acc-${index}-${item.name?.replace(/\W+/g, '-')}`;

  return (
    <div className={`idex-acc-item ${isExpanded ? 'is-open' : ''}`}>
      <button
        type="button"
        className="idex-acc-toggle"
        aria-expanded={isExpanded}
        aria-controls={panelId}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <Text field={item.fields?.Title} tag="h3" className="idex-acc-title" />
        <svg className="idex-acc-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path d="M1 8h14" stroke="currentColor" strokeWidth="1.6" fill="none" />
          {!isExpanded && <path d="M8 1v14" stroke="currentColor" strokeWidth="1.6" fill="none" />}
        </svg>
      </button>
      <div id={panelId} className="idex-acc-panel" hidden={!isExpanded}>
        <RichText field={item.fields?.Content} />
      </div>
    </div>
  );
};

/* Idex variant: white rows on a light grey band, blue titles, a plus sign that turns into a minus */
export const Idex = (props: AccordionProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div className={`component accordion variant-idex ${sxaStyles}`} id={id ? id : undefined}>
      <div className="idex-acc-list">
        {props.fields?.items?.map((item, i) => (
          <IdexAccordionItem key={item.url ?? i} item={item} index={i} />
        ))}
      </div>
    </div>
  );
};
