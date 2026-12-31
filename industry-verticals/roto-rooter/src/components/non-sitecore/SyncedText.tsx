'use client';

import { JSX, useEffect, useRef } from 'react';
import { Field, Text, useSitecore } from '@sitecore-content-sdk/nextjs';

/**
 * SyncedText: a page text field that is shown in several places on the same page. In Pages edit mode the canvas only
 * redraws the copy being edited, so the other copies would keep the old value until a refresh. Here every copy watches
 * its own text and passes a change on to the other copies with the same syncKey, as it is typed (or changed in the
 * right-hand panel). Outside edit mode it is a plain Text field.
 *
 * Pages skips a save when a copy's text equals the value that copy last reported. Once typing stops, each updated copy
 * therefore reports its new value (an input event), so a later edit there, even back to the old value, is saved.
 */

const ATTR = 'data-synced-field';
const SETTLE_MS = 1500;

/** The element Pages makes editable: the one between the field's two <code> markers. */
const editable = (wrapper: Element | null): HTMLElement | null =>
  wrapper?.querySelector<HTMLElement>(':scope > :not(code)') ?? null;

type SyncedTextProps = { field?: Field<string>; syncKey: string };

export const SyncedText = ({ field, syncKey }: SyncedTextProps): JSX.Element => {
  const { page } = useSitecore();
  const isEditing = !!page?.mode?.isEditing;
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const wrapper = ref.current;
    if (!isEditing || !wrapper) return;
    const changed = new Set<HTMLElement>();
    let timer: number | undefined;
    let last = editable(wrapper)?.textContent ?? '';

    const observer = new MutationObserver(() => {
      const own = editable(wrapper);
      const text = own?.textContent ?? '';
      if (!own || text === last) return;
      last = text;
      document.querySelectorAll(`[${ATTR}="${syncKey}"]`).forEach((other) => {
        const copy = other === wrapper ? null : editable(other);
        // Never rewrite the copy the author is typing in: the caret would jump.
        if (!copy || copy === document.activeElement || copy.textContent === text) return;
        copy.textContent = text;
        changed.add(copy);
      });
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        changed.forEach((copy) => copy.isConnected && copy.dispatchEvent(new Event('input')));
        changed.clear();
      }, SETTLE_MS);
    });
    observer.observe(wrapper, { childList: true, characterData: true, subtree: true });
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [isEditing, syncKey]);

  if (!isEditing) return <Text field={field} />;
  return (
    <span ref={ref} {...{ [ATTR]: syncKey }}>
      <Text field={field} />
    </span>
  );
};
