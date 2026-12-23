'use client';

import { Icon, TILE_ICONS } from './Icons';
import { Choice, ImagePreview, MultiChips, OfferCards, Rating, TextArea, TextInput, Tile, Toggle, ZipChips, useFieldId } from './controls/Basic';
import { EmailLink, LinkEditor, WebsiteLink } from './controls/LinkEditor';
import { RichText } from './controls/RichText';
import { HoursEditor } from './controls/HoursEditor';
import { controlFor, specFor } from '@/lib/fieldSpec';
import type { OptionItem, SitePage, TemplateField } from '@/lib/locations';

export type FieldContext = {
  options: Record<string, OptionItem[]>;
  pages: SitePage[];
  catalogue: Record<string, { title: string; text: string }>;
  values: Record<string, string>;
};

type Props = {
  field: TemplateField;
  value: string;
  original: string;
  error?: string;
  onChange: (v: string) => void;
  ctx: FieldContext;
};

export function Field({ field, value, original, error, onChange, ctx }: Props) {
  const spec = specFor(field.name, field.title);
  const control = controlFor(field.name, field.type);
  const id = useFieldId(field.name);
  const changed = value !== original;
  const options = ctx.options[field.name] ?? [];

  if (control === 'tile') {
    const cat = ctx.catalogue[field.name];
    return (
      <Tile
        value={value}
        onChange={onChange}
        label={cat?.title || spec.label}
        hint={cat?.text || spec.hint}
        icon={TILE_ICONS[field.name] || 'spark'}
      />
    );
  }

  if (control === 'toggle') {
    return (
      <div className={`field field--full${changed ? ' is-changed' : ''}`}>
        <Toggle id={id} value={value} onChange={onChange} label={spec.label} hint={spec.hint} />
      </div>
    );
  }

  const input = (() => {
    const common = { id, value, onChange, placeholder: spec.placeholder, invalid: !!error };
    switch (control) {
      case 'textarea':
        return <TextArea {...common} rows={field.name === 'Address' ? 2 : 3} />;
      case 'integer':
        return <TextInput {...common} inputMode="numeric" />;
      case 'number':
        return <TextInput {...common} inputMode="decimal" />;
      case 'phone':
        return (
          <div className="input-icon">
            <Icon name="phone" size={16} />
            <TextInput {...common} type="tel" inputMode="tel" />
          </div>
        );
      case 'state':
        return <TextInput {...common} />;
      case 'rating':
        return <Rating {...common} />;
      case 'select':
        return <Choice {...common} options={options} />;
      case 'multi':
        return <MultiChips {...common} options={options} />;
      case 'offers':
        return <OfferCards {...common} options={options} />;
      case 'zips':
        return <ZipChips {...common} />;
      case 'rich':
        return <RichText value={value} onChange={onChange} placeholder={spec.placeholder} />;
      case 'image':
        return <ImagePreview value={value} />;
      case 'hours':
        return <HoursEditor value={value} onChange={onChange} open247={ctx.values.Open247 === '1'} />;
      case 'email':
        return <EmailLink value={value} onChange={onChange} pages={ctx.pages} invalid={!!error} placeholder={spec.placeholder} />;
      case 'website':
        return <WebsiteLink value={value} onChange={onChange} pages={ctx.pages} invalid={!!error} placeholder={spec.placeholder} />;
      case 'link':
        return <LinkEditor value={value} onChange={onChange} pages={ctx.pages} invalid={!!error} linkDefault={spec.linkDefault} />;
      default:
        return <TextInput {...common} />;
    }
  })();

  return (
    <div className={`field field--${spec.width || 'half'}${changed ? ' is-changed' : ''}${error ? ' has-error' : ''}`}>
      <div className="field__head">
        <label className="field__label" htmlFor={id}>
          {spec.label}
        </label>
        {changed && (
          <button type="button" className="field__undo" onClick={() => onChange(original)} title="Undo this change">
            <Icon name="undo" size={13} /> Undo
          </button>
        )}
      </div>
      {input}
      {error ? (
        <p className="field__error">
          <Icon name="alert" size={13} /> {error}
        </p>
      ) : (
        spec.hint && control !== 'image' && <p className="hint">{spec.hint}</p>
      )}
    </div>
  );
}
