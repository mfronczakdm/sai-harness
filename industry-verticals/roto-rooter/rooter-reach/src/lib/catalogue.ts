import type { Gql } from './connection';
import { CONFIG } from './config';
import {
  createItem,
  idsOf,
  isFuture,
  isPast,
  listOf,
  readItems,
  recycleItem,
  TEMPLATE_FIELD_TEMPLATE,
  writeItems,
  type ItemValues,
  type LocationRow,
  type TemplateSection,
  type Write,
} from './data';

/**
 * A catalogue: shared content items in one Data folder that each location either has or not. The hub shows every
 * catalogue the same way (list, editor, by-item view, grid); what differs is configuration, and above all WHERE the
 * "this location has it" fact is stored (Assignment).
 */

export type FieldKind = 'text' | 'textarea' | 'code' | 'date' | 'link' | 'keywords' | 'icon' | 'key';

export type FieldDef = {
  name: string;
  label: string;
  kind: FieldKind;
  hint?: string;
  placeholder?: string;
  half?: boolean;
  required?: boolean;
};

export type Assignment =
  /** On each location page, a Multilist field listing the items it has (Special Offers). */
  | { kind: 'multilist'; field: string }
  /** On each location page, a Checkbox field named by the item's Key, in this template section (services, programs). */
  | { kind: 'checkbox'; section: string }
  /** On each item, a Treelist field listing the locations it applies to (Local Advisories). */
  | { kind: 'itemList'; field: string };

export type CatalogueConfig = {
  id: string;
  label: string; // tab: "Offers"
  icon: string;
  singular: string; // "offer"
  folder: string;
  templateId: string;
  fields: FieldDef[];
  titleField: string;
  textField: string;
  /** Date fields that limit when the item applies (Active / Expired / Scheduled). */
  dates?: { from?: string; to?: string };
  preview: 'coupon' | 'tile' | 'advisory';
  assignment: Assignment;
  /** The Sitecore item name a new item gets from its wording. */
  nameFrom: (v: Record<string, string>) => string;
  words: { intro: string; has: string; missing: string; column: string; gridIntro: string };
};

export type CatalogueItem = ItemValues & { updated: string; updatedBy: string };

const data = (folder: string) => `${CONFIG.siteRoot}/Data/${folder}`;
const LINK_HINT = 'Where the button takes the customer.';

export const CATALOGUES: CatalogueConfig[] = [
  {
    id: 'offers',
    label: 'Offers',
    icon: 'ticket',
    singular: 'offer',
    folder: CONFIG.offersFolder,
    templateId: CONFIG.offerTemplateId,
    fields: [
      { name: 'Title', label: 'Headline', kind: 'text', hint: 'Big and short: "$55 OFF", "FREE".', placeholder: '$55 OFF', half: true, required: true },
      { name: 'Code', label: 'Coupon code', kind: 'code', hint: 'Optional. Customers quote it when they book.', placeholder: 'DRAIN55', half: true },
      { name: 'Text', label: 'What it is for', kind: 'text', placeholder: 'Any drain cleaning service' },
      { name: 'Terms', label: 'Terms', kind: 'textarea', hint: 'The small print shown under the coupon.', placeholder: 'One coupon per visit. Not valid with other offers.' },
      { name: 'ExpiresOn', label: 'Expires on', kind: 'date', hint: 'Leave empty for an offer that does not expire.', half: true },
      { name: 'Link', label: 'Button', kind: 'link', hint: LINK_HINT },
    ],
    titleField: 'Title',
    textField: 'Text',
    dates: { to: 'ExpiresOn' },
    preview: 'coupon',
    assignment: { kind: 'multilist', field: CONFIG.offersField },
    nameFrom: (v) => `${v.Text || ''} ${v.Title || ''}`,
    words: {
      intro: 'Tick locations, then add or remove the offer in one go.',
      has: 'Has offer',
      missing: 'Missing offer',
      column: 'This offer',
      gridIntro: 'Tick a box to give a location an offer.',
    },
  },
  {
    id: 'services',
    label: 'Services',
    icon: 'wrench',
    singular: 'service',
    folder: data('Location Services'),
    templateId: CONFIG.offeringTemplateId,
    fields: [
      { name: 'Title', label: 'Service name', kind: 'text', placeholder: 'Leak Detection', required: true },
      { name: 'Text', label: 'Description', kind: 'textarea', hint: 'One or two sentences on the location page.', placeholder: 'Hidden leaks found fast with cameras and acoustic tools.' },
      { name: 'Icon', label: 'Icon', kind: 'icon', hint: 'Reuse an icon another service already has.', half: true },
      { name: 'Key', label: 'Field name', kind: 'key', hint: 'The location checkbox this service is tied to. Set once, at creation.', half: true },
      { name: 'Link', label: 'Link', kind: 'link', hint: 'The service page this card links to.' },
    ],
    titleField: 'Title',
    textField: 'Text',
    preview: 'tile',
    assignment: { kind: 'checkbox', section: 'Services' },
    nameFrom: (v) => v.Title || '',
    words: {
      intro: 'Tick locations, then switch the service on or off for all of them.',
      has: 'Offers it',
      missing: 'Does not',
      column: 'Offered here',
      gridIntro: 'Tick a box when a location offers the service.',
    },
  },
  {
    id: 'programs',
    label: 'Programs',
    icon: 'dollar',
    singular: 'program',
    folder: data('Location Programs'),
    templateId: CONFIG.offeringTemplateId,
    fields: [
      { name: 'Title', label: 'Program name', kind: 'text', placeholder: 'First Responder Discount', required: true },
      { name: 'Text', label: 'Description', kind: 'textarea', placeholder: 'Savings for police, fire and EMS. Mention it when you book.' },
      { name: 'Icon', label: 'Icon', kind: 'icon', hint: 'Optional: reuse an icon another program has.', half: true },
      { name: 'Key', label: 'Field name', kind: 'key', hint: 'The location checkbox this program is tied to. Set once, at creation.', half: true },
      { name: 'Link', label: 'Button', kind: 'link', hint: LINK_HINT },
    ],
    titleField: 'Title',
    textField: 'Text',
    preview: 'tile',
    assignment: { kind: 'checkbox', section: 'Programs' },
    nameFrom: (v) => v.Title || '',
    words: {
      intro: 'Tick locations, then switch the program on or off for all of them.',
      has: 'Runs it',
      missing: 'Does not',
      column: 'Runs here',
      gridIntro: 'Tick a box when a location runs the program.',
    },
  },
  {
    id: 'advisories',
    label: 'Local advisories',
    icon: 'alert',
    singular: 'advisory',
    folder: data('Local Advisories'),
    templateId: CONFIG.advisoryTemplateId,
    fields: [
      { name: 'Headline', label: 'Headline', kind: 'text', placeholder: 'Freeze watch in Greater Cincinnati', required: true },
      { name: 'Message', label: 'Message', kind: 'textarea', hint: 'What FLO tells the visitor. Two or three sentences.' },
      { name: 'Keywords', label: 'Keywords', kind: 'keywords', hint: 'FLO shows the advisory when a question uses one of these words. Type a word and press Enter.' },
      { name: 'Effective From', label: 'Shows from', kind: 'date', hint: 'Optional.', half: true },
      { name: 'Effective To', label: 'Shows until', kind: 'date', hint: 'Optional.', half: true },
      { name: 'Link', label: 'Link', kind: 'link', hint: 'An article or page for more detail.' },
    ],
    titleField: 'Headline',
    textField: 'Message',
    dates: { from: 'Effective From', to: 'Effective To' },
    preview: 'advisory',
    assignment: { kind: 'itemList', field: CONFIG.advisoryLocationsField },
    nameFrom: (v) => v.Headline || '',
    words: {
      intro: 'FLO shows the advisory to visitors of the ticked locations. Tick locations, then add or remove them in one go.',
      has: 'Shown',
      missing: 'Not shown',
      column: 'Shown here',
      gridIntro: 'Tick a box to show an advisory to a location’s visitors.',
    },
  },
];

// ---------------------------------------------------------------------------------------------------------------
// Status from the dates

export type Status = 'active' | 'expired' | 'scheduled';
export function statusOf(cfg: CatalogueConfig, values: Record<string, string>): Status {
  if (cfg.dates?.to && isPast(values[cfg.dates.to] || '')) return 'expired';
  if (cfg.dates?.from && isFuture(values[cfg.dates.from] || '')) return 'scheduled';
  return 'active';
}

// ---------------------------------------------------------------------------------------------------------------
// Assignment

/** Whether a location has the item, by what Sitecore holds (location values, or the item's own list). */
export function isAssigned(cfg: CatalogueConfig, item: CatalogueItem, loc: LocationRow): boolean {
  const a = cfg.assignment;
  if (a.kind === 'multilist') return idsOf(loc.values[a.field] || '').includes(item.id);
  if (a.kind === 'checkbox') return isChecked(loc.values[item.values.Key || ''] || '');
  return idsOf(item.values[a.field] || '').includes(loc.id);
}

export const isChecked = (v: string) => v === '1' || v.toLowerCase() === 'true';

/** For a checkbox catalogue: whether the item's Key has its Checkbox field on the Location Page template. */
export function isWired(cfg: CatalogueConfig, item: CatalogueItem, template: TemplateSection[]): boolean {
  if (cfg.assignment.kind !== 'checkbox') return true;
  const key = item.values.Key || '';
  return !!key && template.some((s) => s.fields.some((f) => f.name === key && /checkbox/i.test(f.type)));
}

export type Cell = { itemId: string; locationId: string; on: boolean };
export type ApplyResult = {
  ok: Cell[];
  failed: { cell: Cell; error: string }[];
  /** Fresh values of the items that were written (locations or catalogue items). */
  written: { id: string; values: Record<string, string> }[];
};

const merge = (current: string[], add: string[], remove: string[]) => {
  const drop = new Set(remove);
  const next = current.filter((x) => !drop.has(x));
  for (const a of add) if (!next.includes(a)) next.push(a);
  return next;
};

/**
 * Writes the staged cells. For a list (offers on a location, locations on an advisory) the current value is READ
 * AGAIN first and the change is applied to it, so something added elsewhere meanwhile is kept and the order of the
 * rest stays. Checkbox fields are set directly. Every write is read back (writeItems).
 */
export async function applyCells(gql: Gql, cfg: CatalogueConfig, cells: Cell[], items: CatalogueItem[]): Promise<ApplyResult> {
  const a = cfg.assignment;
  const byTarget = new Map<string, Cell[]>();
  const targetOf = (c: Cell) => (a.kind === 'itemList' ? c.itemId : c.locationId);
  for (const c of cells) byTarget.set(targetOf(c), [...(byTarget.get(targetOf(c)) ?? []), c]);

  const failed: ApplyResult['failed'] = [];
  const writes: Write[] = [];

  if (a.kind === 'checkbox') {
    const fresh = new Map((await readItems(gql, [...byTarget.keys()])).map((i) => [i.id, i]));
    for (const [locId, cs] of byTarget) {
      const loc = fresh.get(locId);
      if (!loc?.canWrite) {
        cs.forEach((cell) => failed.push({ cell, error: loc ? 'You do not have write access to this location.' : 'This location could not be read.' }));
        continue;
      }
      const fields: Record<string, string> = {};
      for (const c of cs) {
        const key = items.find((i) => i.id === c.itemId)?.values.Key || '';
        if (!key || !(key in loc.values)) failed.push({ cell: c, error: `The location page has no "${key}" field yet.` });
        else fields[key] = c.on ? '1' : '';
      }
      if (Object.keys(fields).length) writes.push({ id: locId, fields });
    }
  } else {
    const field = a.field;
    const fresh = new Map((await readItems(gql, [...byTarget.keys()])).map((i) => [i.id, i]));
    for (const [target, cs] of byTarget) {
      const cur = fresh.get(target);
      if (!cur?.canWrite) {
        const what = a.kind === 'itemList' ? `this ${cfg.singular}` : 'this location';
        cs.forEach((cell) => failed.push({ cell, error: cur ? `You do not have write access to ${what}.` : `${what} could not be read.` }));
        continue;
      }
      const other = (c: Cell) => (a.kind === 'itemList' ? c.locationId : c.itemId);
      const next = merge(idsOf(cur.values[field] || ''), cs.filter((c) => c.on).map(other), cs.filter((c) => !c.on).map(other));
      writes.push({ id: target, fields: { [field]: listOf(next) } });
    }
  }

  const results = await writeItems(gql, writes);
  const ok: Cell[] = [];
  for (const r of results) {
    const cs = byTarget.get(r.id) ?? [];
    if (r.ok) ok.push(...cs.filter((c) => !failed.some((f) => f.cell === c)));
    else cs.forEach((cell) => failed.push({ cell, error: r.error || 'Not saved.' }));
  }
  return { ok, failed, written: results.filter((r) => r.values).map((r) => ({ id: r.id, values: r.values! })) };
}

// ---------------------------------------------------------------------------------------------------------------
// Creating

export type CreateResult = { item: CatalogueItem; alsoPublish: string[]; addedField?: { sectionId: string; id: string; name: string } };

/**
 * Creates a catalogue item. For a checkbox catalogue (services, programs) it first adds the Checkbox field the item's
 * Key names to the Location Page template, then creates the item; if the item fails, the new field is moved to the
 * recycle bin again, so there is never a field without a catalogue item.
 */
export async function createCatalogueItem(
  gql: Gql,
  cfg: CatalogueConfig,
  { folderId, name, values, template }: { folderId: string; name: string; values: Record<string, string>; template: TemplateSection[] },
): Promise<CreateResult> {
  const known = cfg.fields.map((f) => f.name);
  const own = Object.fromEntries(Object.entries(values).filter(([k]) => known.includes(k)));
  let addedField: CreateResult['addedField'];
  const a = cfg.assignment;
  if (a.kind === 'checkbox') {
    const section = template.find((s) => s.name === a.section);
    if (!section) throw new Error(`The Location Page template has no "${a.section}" section.`);
    const key = own.Key || '';
    if (template.some((s) => s.fields.some((f) => f.name.toLowerCase() === key.toLowerCase())))
      throw new Error(`The Location Page template already has a field called "${key}".`);
    const field = await createItem(gql, {
      name: key,
      templateId: TEMPLATE_FIELD_TEMPLATE,
      parentId: section.id,
      values: { Type: 'Checkbox', Title: own.Title || key },
    });
    addedField = { sectionId: section.id, id: field.id, name: key };
  }
  try {
    const created = await createItem(gql, { name, templateId: cfg.templateId, parentId: folderId, values: own });
    return {
      item: { ...created, updated: '', updatedBy: '' },
      alsoPublish: addedField ? [addedField.id] : [],
      addedField,
    };
  } catch (e) {
    if (addedField) await recycleItem(gql, addedField.id).catch(() => undefined);
    throw e;
  }
}
