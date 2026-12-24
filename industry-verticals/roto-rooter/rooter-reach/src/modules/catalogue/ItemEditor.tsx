'use client';

import { useEffect, useMemo, useState } from 'react';
import { Icon } from '@/components/Icons';
import { LinkEditor } from '@/components/controls/LinkEditor';
import type { Gql } from '@/lib/connection';
import { formatDate, fromInputDate, itemNameFrom, keyFrom, toInputDate, writeItems, type SitePage, type TemplateSection } from '@/lib/data';
import { createCatalogueItem, statusOf, type CatalogueConfig, type CatalogueItem, type FieldDef } from '@/lib/catalogue';
import { isUrl, parseImage, parseLink } from '@/lib/link';
import { Preview } from './Preview';

type Props = {
  cfg: CatalogueConfig;
  gql: Gql;
  /** null: a new item. */
  item: CatalogueItem | null;
  folderId: string;
  canCreate: boolean;
  pages: SitePage[];
  template: TemplateSection[];
  /** Icon values already used in this catalogue (to reuse). */
  icons: string[];
  /** Keys already used in this catalogue. */
  keys: string[];
  /** Shown above the form (e.g. "not wired to a location checkbox"). */
  notice?: React.ReactNode;
  onSaved: (item: CatalogueItem, created: boolean, alsoPublish: string[]) => void;
  onCancelNew: () => void;
  onDirty: (dirty: boolean) => void;
  onError: (message: string) => void;
};

export function ItemEditor({ cfg, gql, item, folderId, canCreate, pages, template, icons, keys, notice, onSaved, onCancelNew, onDirty, onError }: Props) {
  const isNew = !item;
  const base = useMemo(() => item?.values ?? {}, [item]);
  const [draft, setDraft] = useState<Record<string, string>>({ ...base });
  const [name, setName] = useState<string | null>(null);
  const [key, setKey] = useState<string | null>(null);
  const [open, setOpen] = useState(isNew);
  const [saving, setSaving] = useState(false);

  const set = (k: string, v: string) => setDraft((d) => ({ ...d, [k]: v }));
  const assignField = cfg.assignment.kind === 'itemList' ? cfg.assignment.field : '';
  const known = cfg.fields.map((f) => f.name);
  // A field the template gains later still shows, as plain text; the location list of an advisory is edited below.
  const extra: FieldDef[] = Object.keys(base)
    .filter((k) => !known.includes(k) && k !== assignField)
    .map((k) => ({ name: k, label: k, kind: 'text' }));
  const fields = [...cfg.fields, ...extra].filter((f) => f.kind !== 'key' || cfg.assignment.kind === 'checkbox');
  const editable = fields.filter((f) => f.kind !== 'key').map((f) => f.name);

  const changed = editable.filter((k) => (draft[k] ?? '') !== (base[k] ?? ''));
  const dirty = changed.length > 0;
  useEffect(() => onDirty(dirty), [dirty, onDirty]);
  const mark = (k: string) => !isNew && changed.includes(k);

  // A new item's Sitecore name and Key follow its wording until the marketer edits them.
  const itemName = name ?? itemNameFrom(cfg.nameFrom(draft));
  const itemKey = key ?? keyFrom(draft[cfg.titleField] || '');

  const problems: Record<string, string> = {};
  for (const f of fields) {
    const v = (draft[f.name] || '').trim();
    if (f.required && !v) problems[f.name] = `Give the ${cfg.singular} a ${f.label.toLowerCase()}.`;
    if (f.kind === 'link') {
      const l = parseLink(v);
      if (l.type === 'external' && !isUrl(l.url)) problems[f.name] = 'Web addresses start with https://';
    }
  }
  if (cfg.dates?.from && cfg.dates.to) {
    const from = toInputDate(draft[cfg.dates.from] || '');
    const to = toInputDate(draft[cfg.dates.to] || '');
    if (from && to && from > to) problems[cfg.dates.to] = 'This is before the start date.';
  }
  if (isNew && !itemNameFrom(itemName)) problems.__name = `Give the ${cfg.singular} a name.`;
  if (isNew && cfg.assignment.kind === 'checkbox') {
    const taken = new Set([...keys, ...template.flatMap((s) => s.fields.map((f) => f.name))].map((k) => k.toLowerCase()));
    if (!/^[A-Za-z][A-Za-z0-9]*$/.test(itemKey)) problems.Key = 'Letters and digits only, starting with a letter, e.g. LeakDetection.';
    else if (taken.has(itemKey.toLowerCase())) problems.Key = `"${itemKey}" is already used. Choose another name.`;
  }

  const readOnly = !isNew && !item!.canWrite;
  const canSave = dirty && !Object.keys(problems).length && !saving && (isNew ? canCreate : !readOnly);

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      if (isNew) {
        const values = { ...Object.fromEntries(editable.map((k) => [k, draft[k] ?? ''])), ...(cfg.assignment.kind === 'checkbox' ? { Key: itemKey } : {}) };
        const res = await createCatalogueItem(gql, cfg, { folderId, name: itemNameFrom(itemName), values, template });
        onDirty(false);
        onSaved(res.item, true, res.alsoPublish);
      } else {
        const [r] = await writeItems(gql, [{ id: item!.id, fields: Object.fromEntries(changed.map((k) => [k, draft[k] ?? ''])) }]);
        if (!r.ok) throw new Error(r.error);
        const saved = { ...item!, values: { ...item!.values, ...r.values } };
        setDraft({ ...saved.values });
        onSaved(saved, false, []);
      }
    } catch (e) {
      onError(`${isNew ? `The ${cfg.singular} was not created` : `The ${cfg.singular} was not saved`}: ${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  const status = statusOf(cfg, draft);

  return (
    <section className={`card offer-card${open ? ' is-open' : ''}`}>
      <button type="button" className="offer-card__toggle" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <Preview cfg={cfg} values={draft} />
        <span className="offer-card__summary">
          <span className="offer-card__eyebrow">
            {isNew ? `New ${cfg.singular}` : `${cfg.singular[0].toUpperCase()}${cfg.singular.slice(1)} details`}
            {status === 'scheduled' && <span className="pillbadge">Scheduled</span>}
            {status === 'expired' && <span className="pillbadge pillbadge--red">Expired</span>}
          </span>
          <span className="muted">
            {isNew
              ? `Write the ${cfg.singular}, create it, then choose its locations.`
              : `${item!.name}${item!.updated ? ` · updated ${formatDate(item!.updated)}${item!.updatedBy ? ` by ${item!.updatedBy.replace(/^sitecore\\/i, '')}` : ''}` : ''}`}
          </span>
          {readOnly && (
            <span className="hint warn">
              <Icon name="lock" size={13} /> You can assign this {cfg.singular} but not change its wording.
            </span>
          )}
        </span>
        <Icon name="chevron" size={18} className={open ? 'rot90' : ''} />
      </button>

      {open && (
        <div className="offer-form">
          {notice}
          <fieldset disabled={readOnly || saving}>
            <div className="form-grid">
              {fields.map((f) => (
                <Field key={f.name} label={f.label} hint={f.hint} error={problems[f.name]} changed={mark(f.name)} half={f.half}>
                  <Control
                    f={f}
                    value={f.kind === 'key' ? (isNew ? itemKey : base.Key || '') : draft[f.name] || ''}
                    onChange={(v) => (f.kind === 'key' ? setKey(v) : set(f.name, v))}
                    keyLocked={!isNew}
                    pages={pages}
                    icons={icons}
                    invalid={!!problems[f.name]}
                  />
                </Field>
              ))}
              {isNew && (
                <Field label="Name in Sitecore" hint="How editors find the item in the content tree." error={problems.__name} half>
                  <input className="input" value={itemName} onChange={(e) => setName(e.target.value)} />
                </Field>
              )}
            </div>
            {isNew && cfg.assignment.kind === 'checkbox' && (
              <p className="hint form-note">
                <Icon name="spark" size={13} /> Creating it also adds a &quot;{itemKey || '…'}&quot; checkbox to every location page (Location Page template,{' '}
                {cfg.assignment.section} section), so locations can offer it and Location Manager shows it too.
              </p>
            )}
          </fieldset>
          <div className="offer-form__actions">
            {isNew ? (
              <button type="button" className="btn btn--ghost" onClick={onCancelNew} disabled={saving}>
                Cancel
              </button>
            ) : (
              dirty && (
                <button type="button" className="btn btn--ghost" onClick={() => setDraft({ ...base })} disabled={saving}>
                  Discard
                </button>
              )
            )}
            {!readOnly && (
              <button type="button" className="btn btn--primary" onClick={save} disabled={!canSave}>
                <Icon name={isNew ? 'plus' : 'save'} size={16} />
                {saving ? (isNew ? 'Creating…' : 'Saving…') : isNew ? `Create ${cfg.singular}` : `Save ${cfg.singular}`}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function Control({
  f,
  value,
  onChange,
  keyLocked,
  pages,
  icons,
  invalid,
}: {
  f: FieldDef;
  value: string;
  onChange: (v: string) => void;
  keyLocked: boolean;
  pages: SitePage[];
  icons: string[];
  invalid: boolean;
}) {
  const cls = `input${invalid ? ' is-invalid' : ''}`;
  switch (f.kind) {
    case 'textarea':
      return <textarea className={`${cls} textarea`} rows={3} value={value} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />;
    case 'code':
      return <input className={`${cls} input--code`} value={value} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value.toUpperCase())} />;
    case 'date':
      return <input className={cls} type="date" value={toInputDate(value)} onChange={(e) => onChange(fromInputDate(e.target.value))} />;
    case 'link':
      return <LinkEditor value={value} onChange={onChange} pages={pages} invalid={invalid} linkDefault="internal" />;
    case 'keywords':
      return <Keywords value={value} onChange={onChange} />;
    case 'icon':
      return <IconPicker value={value} onChange={onChange} icons={icons} />;
    case 'key':
      return keyLocked ? (
        <span className="keyval">
          <span className="code">{value || '(none)'}</span>
        </span>
      ) : (
        <input className={`${cls} input--code`} value={value} onChange={(e) => onChange(e.target.value.replace(/[^A-Za-z0-9]/g, ''))} />
      );
    default:
      return <input className={cls} value={value} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />;
  }
}

/** Keywords as chips, stored as "freeze, frozen, burst". */
function Keywords({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState('');
  const words = value.split(/[,;]+/).map((w) => w.trim()).filter(Boolean);
  const write = (list: string[]) => onChange([...new Set(list)].join(', '));
  const add = () => {
    const more = text.split(/[,;]+/).map((w) => w.trim().toLowerCase()).filter(Boolean);
    if (more.length) write([...words, ...more]);
    setText('');
  };
  return (
    <div className="zipbox">
      {words.map((w) => (
        <span key={w} className="zip">
          {w}
          <button type="button" aria-label={`Remove ${w}`} onClick={() => write(words.filter((x) => x !== w))}>
            <Icon name="x" size={12} />
          </button>
        </span>
      ))}
      <input
        className="zipbox__input"
        value={text}
        placeholder={words.length ? 'Add a word' : 'e.g. frozen'}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            add();
          } else if (e.key === 'Backspace' && !text && words.length) write(words.slice(0, -1));
        }}
        onBlur={add}
      />
    </div>
  );
}

/** An Image field: reuse an icon another item of this catalogue already has (images come from Content Hub). */
function IconPicker({ value, onChange, icons }: { value: string; onChange: (v: string) => void; icons: string[] }) {
  const current = parseImage(value).src;
  const options = [...new Map(icons.map((x) => [parseImage(x).src, x])).entries()].filter(([src]) => src);
  return (
    <div className="iconpick" role="radiogroup" aria-label="Icon">
      <button type="button" role="radio" aria-checked={!current} className={`iconpick__opt${!current ? ' is-on' : ''}`} onClick={() => onChange('')} title="No image (the website draws a default icon)">
        <Icon name="x" size={16} />
      </button>
      {options.map(([src, xml]) => (
        <button key={src} type="button" role="radio" aria-checked={src === current} className={`iconpick__opt${src === current ? ' is-on' : ''}`} onClick={() => onChange(xml)} title={parseImage(xml).alt}>
          <img src={src} alt="" />
        </button>
      ))}
    </div>
  );
}

function Field({ label, hint, error, changed, half, children }: { label: string; hint?: string; error?: string; changed?: boolean; half?: boolean; children: React.ReactNode }) {
  return (
    <div className={`ffield${half ? ' ffield--half' : ''}${error ? ' has-error' : ''}`}>
      <span className="ffield__label">
        {label}
        {changed && <span className="ffield__changed">changed</span>}
      </span>
      {children}
      {error ? <span className="ffield__error">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </div>
  );
}
