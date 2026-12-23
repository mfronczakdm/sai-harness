'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Icon } from '../Icons';

/**
 * A small rich-text editor for Rich Text fields: bold, italic, heading, bullet list, link, clear formatting.
 * Pasted text arrives as plain text, so nothing from Word or other websites leaks into the page.
 */
export function RichText({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef<string>('');

  // Only write the DOM when the value changed from outside (load, discard), never while the user types.
  useEffect(() => {
    if (ref.current && value !== last.current) {
      ref.current.innerHTML = value || '';
      last.current = value;
    }
  }, [value]);

  const emit = () => {
    const el = ref.current;
    if (!el) return;
    const html = el.innerText.trim() === '' && !el.querySelector('img') ? '' : el.innerHTML;
    last.current = html;
    onChange(html);
  };

  const cmd = (e: MouseEvent, command: string, arg?: string) => {
    e.preventDefault(); // keep the selection in the editor
    ref.current?.focus();
    document.execCommand(command, false, arg);
    emit();
  };

  // Links: remember the selection, ask for the address inline (prompts are blocked inside the Cloud Portal iframe).
  const saved = useRef<Range | null>(null);
  const [linking, setLinking] = useState(false);
  const [url, setUrl] = useState('https://');
  const link = (e: MouseEvent) => {
    e.preventDefault();
    const sel = window.getSelection();
    saved.current = sel && sel.rangeCount && ref.current?.contains(sel.anchorNode) ? sel.getRangeAt(0).cloneRange() : null;
    setLinking(true);
  };
  const applyLink = () => {
    if (/^https?:\/\/\S+\.\S+/i.test(url) && saved.current) {
      ref.current?.focus();
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(saved.current);
      document.execCommand('createLink', false, url);
      emit();
    }
    setLinking(false);
    setUrl('https://');
  };

  return (
    <div className="rte">
      <div className="rte__bar" role="toolbar" aria-label="Formatting">
        <button type="button" title="Bold" onMouseDown={(e) => cmd(e, 'bold')}>
          <Icon name="bold" size={16} />
        </button>
        <button type="button" title="Italic" onMouseDown={(e) => cmd(e, 'italic')}>
          <Icon name="italic" size={16} />
        </button>
        <button type="button" title="Heading" onMouseDown={(e) => cmd(e, 'formatBlock', '<h3>')}>
          <Icon name="heading" size={16} />
        </button>
        <button type="button" title="Paragraph" className="rte__p" onMouseDown={(e) => cmd(e, 'formatBlock', '<p>')}>
          ¶
        </button>
        <button type="button" title="Bulleted list" onMouseDown={(e) => cmd(e, 'insertUnorderedList')}>
          <Icon name="list" size={16} />
        </button>
        <button type="button" title="Link" onMouseDown={link}>
          <Icon name="link" size={16} />
        </button>
        <span className="rte__sep" />
        <button type="button" title="Clear formatting" onMouseDown={(e) => cmd(e, 'removeFormat')}>
          <Icon name="eraser" size={16} />
        </button>
      </div>
      {linking && (
        <div className="rte__link">
          <input
            className="input"
            autoFocus
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                applyLink();
              } else if (e.key === 'Escape') setLinking(false);
            }}
            aria-label="Link address"
          />
          <button type="button" className="btn btn--small btn--primary" onClick={applyLink}>
            Add link
          </button>
          <button type="button" className="btn btn--small btn--ghost" onClick={() => setLinking(false)}>
            Cancel
          </button>
          {!saved.current && <span className="hint">Select some text first.</span>}
        </div>
      )}
      <div
        ref={ref}
        className="rte__area"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        data-placeholder={placeholder || 'Start typing…'}
        onInput={emit}
        onBlur={emit}
        onPaste={(e) => {
          e.preventDefault();
          document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
          emit();
        }}
      />
    </div>
  );
}
