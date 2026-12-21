'use client';

import { useState, JSX } from 'react';
import { Field, RichText, Text } from '@sitecore-content-sdk/nextjs';

interface QuestionFields {
  Question: Field<string>;
  Answer: Field<string>;
}

export type QuestionItemProps = {
  fields: QuestionFields;
  name: string;
  url: string;
};

export type QuestionsProps = {
  params: { [key: string]: string };
  fields: {
    items: QuestionItemProps[];
  };
};

const Question = ({ item }: { item: QuestionItemProps }): JSX.Element => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="question-item">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={`button-clear-appearance ${isExpanded ? 'expanded' : ''}`}
      >
        <h3>
          <Text field={item.fields.Question} />
        </h3>
        <span className="icon-wrapper">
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
      <div className={`answer ${isExpanded ? 'd-block' : 'd-none'}`}>
        <RichText field={item.fields.Answer} />
      </div>
    </div>
  );
};

export const Default = (props: QuestionsProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const questions = props.fields?.items;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div className={`component questions ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        <div className="row">
          <div className="col-sm-12 col-lg-6">
            {questions
              ?.filter((_, index) => index % 2 === 0)
              ?.map((item) => (
                <Question key={item.url} item={item} />
              ))}
          </div>
          <div className="col-sm-12 col-lg-6">
            {questions
              ?.filter((_, index) => index % 2 !== 0)
              ?.map((item) => (
                <Question key={item.url} item={item} />
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const SingleColumn = (props: QuestionsProps): JSX.Element => {
  const id = props.params.RenderingIdentifier;
  const questions = props.fields?.items;
  const sxaStyles = `${props.params?.styles || ''}`;

  return (
    <div className={`component questions single-column ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        <div className="questions-wrapper">
          {questions?.map((item) => (
            <Question key={item.url} item={item} />
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------------- Roto-Rooter variant ---------------- */

const RRQuestion = ({ item, index, uid }: { item: QuestionItemProps; index: number; uid: string }): JSX.Element => {
  const [open, setOpen] = useState(false);
  const panelId = `${uid}-a${index}`;
  return (
    <div className={`rr-faq__item${open ? ' is-open' : ''}`}>
      <button
        type="button"
        className="rr-faq__q"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
      >
        <span className="rr-faq__q-text">
          <Text field={item.fields?.Question} />
        </span>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false" className="rr-faq__chev">
          <path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="3" />
        </svg>
      </button>
      <div id={panelId} className="rr-faq__a" hidden={!open}>
        <RichText field={item.fields?.Answer} />
      </div>
    </div>
  );
};

/* RotoRooter: one column of lilac accordion bars; bold question left, navy chevron right. */
export const RotoRooter = (props: QuestionsProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const questions = props.fields?.items ?? [];
  const uid = id || 'rr-faq';
  return (
    <div className={`component questions rr-faq ${props.params?.styles || ''}`.trim()} id={id ? id : undefined}>
      <div className="container">
        {questions.map((item, i) => (
          <RRQuestion key={item.url || i} item={item} index={i} uid={uid} />
        ))}
      </div>
    </div>
  );
};
