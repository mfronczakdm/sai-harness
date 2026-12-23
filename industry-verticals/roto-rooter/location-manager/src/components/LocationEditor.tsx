'use client';

import { useMemo, useState } from 'react';
import { Field, type FieldContext } from './Field';
import { Icon } from './Icons';
import { CONFIG, sameId } from '@/lib/config';
import { FIELDS, SECTIONS, controlFor, specFor } from '@/lib/fieldSpec';
import { parseLink } from '@/lib/link';
import type { LocationRecord, TemplateSection } from '@/lib/locations';
import { validate } from '@/lib/validate';

type Props = {
  record: LocationRecord;
  draft: Record<string, string>;
  setValue: (name: string, value: string) => void;
  sections: TemplateSection[];
  ctx: Omit<FieldContext, 'values'>;
  errors: Record<string, string>;
  dirty: string[];
  saving: boolean;
  publishing: boolean;
  onSave: () => void;
  onDiscard: () => void;
  onPublish: () => void;
};

export function LocationEditor({ record, draft, setValue, sections, ctx, errors, dirty, saving, publishing, onSave, onDiscard, onPublish }: Props) {
  const [tab, setTab] = useState(sections[0]?.name ?? '');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const active = sections.find((s) => s.name === tab) ?? sections[0];
  const values = draft;
  const fctx: FieldContext = { ...ctx, values };

  const v = (n: string) => values[n] ?? '';
  const city = v('City');
  const state = v('State');
  const title = city ? `${city}${state ? `, ${state}` : ''}` : record.displayName;
  const branchType = (ctx.options.BranchType ?? []).find((o) => sameId(o.id, v('BranchType')));
  const isFranchise = (branchType?.fields.Code || '').toLowerCase() === 'franchise';

  // "Profile complete": the fields marked important that hold a value.
  const allFields = sections.flatMap((s) => s.fields);
  const important = allFields.filter((f) => FIELDS[f.name]?.important);
  const filled = important.filter((f) => v(f.name).trim() !== '');
  const pct = important.length ? Math.round((filled.length / important.length) * 100) : 100;
  const missing = important.filter((f) => !v(f.name).trim()).map((f) => specFor(f.name).label);

  const sectionState = useMemo(() => {
    const out: Record<string, { dirty: number; errors: number }> = {};
    for (const s of sections) {
      out[s.name] = {
        dirty: s.fields.filter((f) => dirty.includes(f.name)).length,
        errors: s.fields.filter((f) => errors[f.name]).length,
      };
    }
    return out;
  }, [sections, dirty, errors]);

  const pageUrl = CONFIG.publicSiteUrl ? `${CONFIG.publicSiteUrl}${record.path.replace(/^.*?\/home(?=\/|$)/i, '') || '/'}` : '';
  const updated = formatUpdated(record.updated, record.updatedBy);
  const meta = SECTIONS[active?.name ?? ''];

  const fieldsOf = (s: TemplateSection, advanced: boolean) => s.fields.filter((f) => !!FIELDS[f.name]?.advanced === advanced);

  return (
    <div className="editor">
      <header className="editor__head">
        <div className="editor__title">
          <div className="editor__eyebrow">
            <span className={`badge ${isFranchise ? 'badge--franchise' : 'badge--company'}`}>{branchType?.label || 'Location'}</span>
            {v('BranchNumber') && <span className="editor__branch">Branch #{v('BranchNumber')}</span>}
          </div>
          <h1>{title}</h1>
          <p className="editor__sub">
            {v('FranchiseName') || record.displayName}
            {updated && <span className="editor__updated"> · {updated}</span>}
          </p>
        </div>
        <div className="editor__side">
          <div className="meter" title={missing.length ? `Still to fill in: ${missing.join(', ')}` : 'Everything important is filled in'}>
            <svg viewBox="0 0 36 36" className="meter__ring" aria-hidden="true">
              <circle cx="18" cy="18" r="15.5" className="meter__bg" />
              <circle cx="18" cy="18" r="15.5" className="meter__fg" strokeDasharray={`${(pct / 100) * 97.4} 97.4`} />
            </svg>
            <span className="meter__text">
              <strong>{pct}%</strong>
              <span>profile complete</span>
            </span>
          </div>
          <div className="editor__actions">
            {pageUrl && (
              <a className="btn btn--ghost" href={pageUrl} target="_blank" rel="noreferrer">
                <Icon name="external" size={16} /> View page
              </a>
            )}
            <button type="button" className="btn btn--secondary" onClick={onPublish} disabled={publishing || !record.canWrite || dirty.length > 0} title={dirty.length ? 'Save your changes first' : 'Send the saved changes to the live website'}>
              <Icon name="upload" size={16} /> {publishing ? 'Publishing…' : 'Publish'}
            </button>
          </div>
        </div>
      </header>

      {!record.canWrite && (
        <div className="notice notice--inline">
          <Icon name="shield" size={16} />
          <span>View only: your account can read this location but not change it. Ask your Sitecore administrator for write access.</span>
        </div>
      )}

      <nav className="tabs" role="tablist" aria-label="Sections">
        {sections.map((s) => {
          const m = SECTIONS[s.name];
          const st = sectionState[s.name];
          return (
            <button key={s.id} type="button" role="tab" aria-selected={active?.name === s.name} className={`tabs__tab${active?.name === s.name ? ' is-on' : ''}`} onClick={() => setTab(s.name)}>
              <Icon name={m?.icon || 'page'} size={17} />
              <span>{m?.title || s.name}</span>
              {st?.errors ? <span className="dot dot--error" title="Needs attention" /> : st?.dirty ? <span className="dot" title="Unsaved changes" /> : null}
            </button>
          );
        })}
      </nav>

      {active && (
        <section className="panel" role="tabpanel">
          <div className="panel__intro">
            <h2>{meta?.title || active.name}</h2>
            <p>{meta?.intro}</p>
          </div>

          {meta?.layout === 'tiles' ? (
            <>
              <div className="tiles">
                {active.fields
                  .filter((f) => controlFor(f.name, f.type) === 'tile' || f.type.toLowerCase() === 'checkbox')
                  .map((f) => (
                    <Field key={f.id} field={f} value={v(f.name)} original={record.values[f.name] ?? ''} error={errors[f.name]} onChange={(x) => setValue(f.name, x)} ctx={fctx} />
                  ))}
              </div>
              <div className="grid">
                {active.fields
                  .filter((f) => !(controlFor(f.name, f.type) === 'tile' || f.type.toLowerCase() === 'checkbox'))
                  .map((f) => (
                    <Field key={f.id} field={f} value={v(f.name)} original={record.values[f.name] ?? ''} error={errors[f.name]} onChange={(x) => setValue(f.name, x)} ctx={fctx} />
                  ))}
              </div>
            </>
          ) : (
            <div className="grid">
              {fieldsOf(active, false).map((f) => (
                <Field key={f.id} field={f} value={v(f.name)} original={record.values[f.name] ?? ''} error={errors[f.name]} onChange={(x) => setValue(f.name, x)} ctx={fctx} />
              ))}
              {active.name === 'Location' && <MapPreview values={values} />}
              {active.name === 'Home Personalization' && <HomePreview values={values} city={city} />}
            </div>
          )}

          {fieldsOf(active, true).length > 0 && meta?.layout !== 'tiles' && (
            <div className="advanced">
              <button type="button" className="advanced__toggle" onClick={() => setShowAdvanced((x) => !x)} aria-expanded={showAdvanced}>
                <Icon name="chevron" size={14} className={showAdvanced ? 'rot90' : ''} />
                {showAdvanced ? 'Hide reference numbers' : 'Show reference numbers'}
              </button>
              {showAdvanced && (
                <div className="grid">
                  {fieldsOf(active, true).map((f) => (
                    <Field key={f.id} field={f} value={v(f.name)} original={record.values[f.name] ?? ''} error={errors[f.name]} onChange={(x) => setValue(f.name, x)} ctx={fctx} />
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      <div className={`savebar${dirty.length ? ' is-visible' : ''}`} aria-live="polite">
        <span className="savebar__text">
          <span className="dot" />
          {dirty.length === 1 ? '1 unsaved change' : `${dirty.length} unsaved changes`}
          {Object.keys(errors).length > 0 && <span className="savebar__err"> · fix the highlighted fields to save</span>}
        </span>
        <span className="savebar__actions">
          <button type="button" className="btn btn--ghost btn--light" onClick={onDiscard} disabled={saving}>
            Discard
          </button>
          <button type="button" className="btn btn--primary" onClick={onSave} disabled={saving || !record.canWrite || Object.keys(errors).length > 0}>
            <Icon name="save" size={16} /> {saving ? 'Saving…' : 'Save changes'}
          </button>
        </span>
      </div>
    </div>
  );
}

/** The map pin from the coordinates (or the address), so owners can check it lands on their building. */
function MapPreview({ values }: { values: Record<string, string> }) {
  const lat = Number(values.Latitude);
  const lng = Number(values.Longitude);
  const hasPin = values.Latitude && values.Longitude && Number.isFinite(lat) && Number.isFinite(lng);
  const address = (values.Address || '').replace(/\s*\n\s*/g, ', ');
  const q = hasPin ? `${lat},${lng}` : address;
  return (
    <div className="field field--full">
      <div className="field__head">
        <span className="field__label">Map preview</span>
      </div>
      {q ? (
        <iframe className="map" title="Map preview" loading="lazy" src={`https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=13&output=embed`} />
      ) : (
        <p className="muted">Add the address or the map pin to see the map.</p>
      )}
      <p className="hint">{hasPin ? 'The pin uses the latitude and longitude above.' : 'Without a map pin the website places you by street address.'}</p>
    </div>
  );
}

/** What a visitor who chose this location sees in the home page hero. */
function HomePreview({ values, city }: { values: Record<string, string>; city: string }) {
  const promo = parseLink(values.HomePromoLink || '');
  return (
    <div className="field field--full">
      <div className="field__head">
        <span className="field__label">Preview</span>
      </div>
      <div className="hero-preview">
        <span className="hero-preview__loc">
          <Icon name="pin" size={14} /> {city || 'Your city'}
        </span>
        <span className="hero-preview__title">{values.HomeHeroTitle || 'The national headline shows until you add your own.'}</span>
        {promo.text && <span className="hero-preview__btn">{promo.text}</span>}
        {values.PrimaryPhone && <span className="hero-preview__phone">Call {values.PrimaryPhone}</span>}
      </div>
    </div>
  );
}

function formatUpdated(stamp: string, by: string): string {
  const m = stamp.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/);
  if (!m) return '';
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]));
  const who = by.replace(/^.*\\/, '');
  const when = d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  return `Last updated ${when}${who ? ` by ${who}` : ''}`;
}

export const validateAll = (sections: TemplateSection[], values: Record<string, string>): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const f of sections.flatMap((s) => s.fields)) {
    const err = validate(controlFor(f.name, f.type), values[f.name] ?? '', specFor(f.name));
    if (err) out[f.name] = err;
  }
  return out;
};
