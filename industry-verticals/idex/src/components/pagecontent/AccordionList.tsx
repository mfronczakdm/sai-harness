'use client';

import { JSX } from 'react';
import {
  Default as AccordionDefault,
  Idex as AccordionIdex,
  AccordionProps,
} from 'components/pagecontent/Accordion';

/*
 * AccordionList: the demo's own rendering for expandable panels. It reuses the shared Accordion datasource template,
 * its contents resolver (datasource children → fields.items) and the Accordion presentation; only the Sitecore
 * rendering is new, because the shared one cannot be placed in this environment.
 */
export type AccordionListProps = AccordionProps;

export const Default = (props: AccordionListProps): JSX.Element => <AccordionDefault {...props} />;

/* Idex variant: white rows on a light grey band, blue titles, plus/minus toggle */
export const Idex = (props: AccordionListProps): JSX.Element => <AccordionIdex {...props} />;
