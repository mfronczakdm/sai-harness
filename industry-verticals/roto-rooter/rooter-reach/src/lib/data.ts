import type { Gql } from './connection';
import { CONFIG, guid, sameId, shortId } from './config';

// ---------------------------------------------------------------------------------------------------------------
// Types

export type LocationRow = {
  id: string; // short id (Authoring GraphQL form)
  name: string;
  path: string;
  label: string; // "Cincinnati, OH"
  city: string;
  state: string;
  franchiseName: string;
  branchTypeId: string;
  canWrite: boolean;
  /** The location page's own fields (the Location Page template's), by name. */
  values: Record<string, string>;
};

export type Choice = { id: string; label: string };
export type SitePage = { id: string; name: string; label: string; path: string; depth: number };

type Val = { value: string } | null | undefined;
type Node = {
  itemId: string;
  name: string;
  path: string;
  template?: { templateId: string; name: string };
  displayName?: Val;
  access?: { canRead?: boolean; canWrite?: boolean } | null;
  fields?: { nodes: { name: string; value: string }[] };
  children?: { nodes: Node[] };
};

export const fieldMap = (n?: { fields?: { nodes: { name: string; value: string }[] } }): Record<string, string> =>
  Object.fromEntries((n?.fields?.nodes ?? []).map((f) => [f.name, f.value ?? '']));
export const chunks = <T,>(list: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));

/** A Multilist / Treelist value ("{A}|{B}") as short ids; and back. */
export const idsOf = (list: string): string[] => (list || '').split('|').map((s) => shortId(s.trim())).filter(Boolean);
export const listOf = (ids: string[]): string => ids.map(guid).join('|');

/**
 * An item's own fields. `first: 500` matters: without it Authoring GraphQL returns 50 fields, and a location page has
 * exactly 50 today, so the first field added later would silently go missing.
 */
export const OWN_FIELDS = `fields(ownFields: true, excludeStandardFields: true, first: 500) { nodes { name value } }`;

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '');

// ---------------------------------------------------------------------------------------------------------------
// The site's pages: link targets, and the location pages (found by walking Home, not by search, which can lag)

const PAGE = `itemId name path hasChildren template { templateId name } displayName: field(name: "__Display name") { value }`;
// Three levels per request; a branch deeper than that (Home/locations/us/midwest/chicago) is read with a further request.
const LEVELS = 3;
const levels = (n: number): string => (n === 0 ? PAGE : `${PAGE} children(first: 200) { nodes { ${levels(n - 1)} } }`);
const TREE_Q = `query($path: String!) { item(where: { database: "master", path: $path, language: "en" }) { ${levels(LEVELS)} } }`;

type TreeNode = Node & { hasChildren?: boolean };

async function loadTree(gql: Gql, path: string): Promise<TreeNode | null> {
  const { item } = await gql<{ item: TreeNode | null }>(TREE_Q, { path });
  if (!item) return null;
  // Nodes at the last level read that have children of their own: read their subtrees too.
  const deeper: TreeNode[] = [];
  const find = (n: TreeNode, level: number) => {
    if (level === LEVELS) {
      if (n.hasChildren) deeper.push(n);
      return;
    }
    for (const c of (n.children?.nodes ?? []) as TreeNode[]) find(c, level + 1);
  };
  find(item, 0);
  for (const n of deeper) {
    const sub = await loadTree(gql, n.path);
    if (sub?.children) n.children = sub.children;
  }
  return item;
}

export async function loadSitePages(gql: Gql): Promise<{ pages: SitePage[]; locationIds: string[] }> {
  const item = await loadTree(gql, `${CONFIG.siteRoot}/Home`);
  if (!item) throw new Error(`The site's Home item was not found under ${CONFIG.siteRoot}.`);
  const pages: SitePage[] = [];
  const locationIds: string[] = [];
  const walk = (n: Node, depth: number) => {
    pages.push({ id: n.itemId, name: n.name, label: n.displayName?.value || n.name, path: n.path, depth });
    if (sameId(n.template?.templateId, CONFIG.locationTemplateId)) locationIds.push(n.itemId);
    for (const c of n.children?.nodes ?? []) walk(c, depth + 1);
  };
  walk(item, 0);
  return { pages, locationIds };
}

// ---------------------------------------------------------------------------------------------------------------
// Reading and writing items in bulk

export type ItemValues = { id: string; name: string; path: string; canWrite: boolean; values: Record<string, string> };

const ITEM = `itemId name path access { canRead canWrite } displayName: field(name: "__Display name") { value } ${OWN_FIELDS}`;

/** Reads many items, 25 per request by alias. Items the caller cannot read come back null and are left out. */
export async function readItems(gql: Gql, ids: string[]): Promise<ItemValues[]> {
  const out: ItemValues[] = [];
  for (const part of chunks(ids, 25)) {
    const q = `query { ${part.map((id, i) => `i${i}: item(where: { database: "master", itemId: "${guid(id)}", language: "en" }) { ${ITEM} }`).join('\n')} }`;
    const data = await gql<Record<string, Node | null>>(q);
    for (const n of Object.values(data)) {
      if (!n || n.access?.canRead === false) continue;
      out.push({ id: shortId(n.itemId), name: n.name, path: n.path, canWrite: n.access?.canWrite !== false, values: fieldMap(n) });
    }
  }
  return out;
}

export type Write = { id: string; fields: Record<string, string> };
export type WriteResult = { id: string; ok: boolean; values?: Record<string, string>; error?: string };

const UPDATE = (alias: string, w: Write) =>
  `${alias}: updateItem(input: { itemId: "${guid(w.id)}", database: "${CONFIG.database}", language: "${CONFIG.language}", fields: [${Object.entries(w.fields)
    .map(([name, value]) => `{ name: "${esc(name)}", value: "${esc(value)}" }`)
    .join(', ')}] }) { item { itemId ${OWN_FIELDS} } }`;

/**
 * Writes fields on many items, 10 per request. When a request fails, its items are retried one by one so the error
 * names the item it belongs to. Every value Sitecore returns is compared with what was sent.
 */
export async function writeItems(gql: Gql, writes: Write[]): Promise<WriteResult[]> {
  const results: WriteResult[] = [];
  const check = (w: Write, node: { fields?: { nodes: { name: string; value: string }[] } } | null | undefined): WriteResult => {
    const values = fieldMap(node ?? undefined);
    const lost = Object.entries(w.fields).filter(([k, v]) => (values[k] ?? '') !== v).map(([k]) => k);
    return lost.length ? { id: w.id, ok: false, values, error: `Sitecore did not keep: ${lost.join(', ')}.` } : { id: w.id, ok: true, values };
  };
  type Res = Record<string, { item: { fields?: { nodes: { name: string; value: string }[] } } | null } | null>;
  for (const part of chunks(writes, 10)) {
    try {
      const data = await gql<Res>(`mutation { ${part.map((w, i) => UPDATE(`u${i}`, w)).join('\n')} }`);
      part.forEach((w, i) => results.push(check(w, data[`u${i}`]?.item)));
    } catch {
      for (const w of part) {
        try {
          const data = await gql<Res>(`mutation { ${UPDATE('u0', w)} }`);
          results.push(check(w, data.u0?.item));
        } catch (e) {
          results.push({ id: w.id, ok: false, error: (e as Error).message });
        }
      }
    }
  }
  return results;
}

/** Creates an item (createItem) and checks Sitecore kept every field value. Returns its short id and values. */
export async function createItem(
  gql: Gql,
  { name, templateId, parentId, values }: { name: string; templateId: string; parentId: string; values: Record<string, string> },
): Promise<ItemValues> {
  const fields = Object.entries(values).filter(([, v]) => v !== '').map(([name, value]) => ({ name, value }));
  const { createItem } = await gql<{ createItem: { item: Node | null } | null }>(
    `mutation($input: CreateItemInput!) { createItem(input: $input) { item { ${ITEM} } } }`,
    { input: { name, templateId: guid(templateId), parent: guid(parentId), database: CONFIG.database, language: CONFIG.language, fields } },
  );
  const n = createItem?.item;
  if (!n) throw new Error('Sitecore did not confirm the new item.');
  const created: ItemValues = { id: shortId(n.itemId), name: n.name, path: n.path, canWrite: n.access?.canWrite !== false, values: fieldMap(n) };
  const lost = fields.filter((f) => (created.values[f.name] ?? '') !== f.value).map((f) => f.name);
  if (lost.length) throw new Error(`The item was created, but Sitecore did not keep: ${lost.join(', ')}.`);
  return created;
}

/** Moves an item to the recycle bin (used to undo half of a two-step create). */
export async function recycleItem(gql: Gql, id: string): Promise<void> {
  await gql(`mutation($input: DeleteItemInput!) { deleteItem(input: $input) { successful } }`, {
    input: { itemId: guid(id), database: CONFIG.database, permanently: false },
  });
}

/** One folder: its id, whether the caller can create in it, and its children (optionally only one template's). */
export async function readFolder(gql: Gql, path: string, templateId?: string) {
  const { item } = await gql<{ item: (Node & { children: { nodes: (Node & { updated?: Val; updatedBy?: Val })[] } }) | null }>(
    `query($path: String!) { item(where: { database: "master", path: $path, language: "en" }) {
      itemId access { canWrite } children(first: 500) { nodes { itemId name path template { templateId name } access { canRead canWrite }
        updated: field(name: "__Updated") { value } updatedBy: field(name: "__Updated by") { value } ${OWN_FIELDS} } } } }`,
    { path },
  );
  if (!item) throw new Error(`The folder ${path} was not found.`);
  return {
    folderId: shortId(item.itemId),
    canCreate: item.access?.canWrite !== false,
    children: (item.children.nodes as (Node & { updated?: Val; updatedBy?: Val })[])
      .filter((n) => !templateId || sameId(n.template?.templateId, templateId))
      .map((n) => ({
        id: shortId(n.itemId),
        name: n.name,
        path: n.path,
        canWrite: n.access?.canWrite !== false,
        values: fieldMap(n),
        updated: n.updated?.value || '',
        updatedBy: n.updatedBy?.value || '',
      })),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Locations

const toLocation = (i: ItemValues): LocationRow => {
  const v = i.values;
  const city = v.City || '';
  const state = v.State || '';
  return {
    id: i.id,
    name: i.name,
    path: i.path,
    label: city ? `${city}${state ? `, ${state}` : ''}` : i.name,
    city,
    state,
    franchiseName: v.FranchiseName || '',
    branchTypeId: shortId(v.BranchType || ''),
    canWrite: i.canWrite,
    values: v,
  };
};

export async function loadLocations(gql: Gql, ids: string[]): Promise<LocationRow[]> {
  return (await readItems(gql, ids)).map(toLocation).sort((a, b) => (a.state + a.city + a.label).localeCompare(b.state + b.city + b.label));
}

/** The Location Page template's sections and their fields (names, ids), so a new Checkbox field can be added to one. */
export type TemplateSection = { id: string; name: string; fields: { id: string; name: string; type: string; source: string }[] };

export async function loadLocationTemplate(gql: Gql): Promise<TemplateSection[]> {
  const { item } = await gql<{
    item: { children: { nodes: { itemId: string; name: string; template?: { name: string }; children: { nodes: { itemId: string; name: string; type?: Val; source?: Val }[] } }[] } } | null;
  }>(
    `query($id: ID!) { item(where: { database: "master", itemId: $id }) {
      children(first: 50) { nodes { itemId name template { name }
        children(first: 200) { nodes { itemId name type: field(name: "Type") { value } source: field(name: "Source") { value } } } } } } }`,
    { id: CONFIG.locationTemplateId },
  );
  if (!item) throw new Error(`The Location Page template ${CONFIG.locationTemplateId} was not found.`);
  return item.children.nodes
    .filter((s) => s.template?.name === 'Template section')
    .map((s) => ({
      id: shortId(s.itemId),
      name: s.name,
      fields: s.children.nodes.map((f) => ({ id: shortId(f.itemId), name: f.name, type: f.type?.value || '', source: f.source?.value || '' })),
    }));
}

/** The Ownership choices (the template's BranchType droplink: Company-owned / Franchise), for the filters. */
export async function loadBranchTypes(gql: Gql, template: TemplateSection[]): Promise<Choice[]> {
  try {
    const source = template.flatMap((s) => s.fields).find((f) => f.name === 'BranchType')?.source.trim() || '';
    const path = source.startsWith('/sitecore') ? source.split('&')[0] : decodeURIComponent(source.match(/(?:^|&)datasource=([^&]+)/i)?.[1] ?? '');
    if (!path) return [];
    const { children } = await readFolder(gql, path);
    return children.map((c) => ({ id: c.id, label: c.values.Value || c.values.Title || c.name }));
  } catch {
    return [];
  }
}

/** Template field (the item that defines a field on a template). */
export const TEMPLATE_FIELD_TEMPLATE = '{455A3E98-A627-4B40-8035-E683A0331AC7}';

// ---------------------------------------------------------------------------------------------------------------
// Publishing

/** Publishes each item (smart, the item only, related items included) to Experience Edge. Returns the ids that failed. */
export async function publishItems(gql: Gql, ids: string[]): Promise<{ failed: { id: string; error: string }[] }> {
  const failed: { id: string; error: string }[] = [];
  for (const id of ids) {
    try {
      await gql(`mutation($input: PublishItemInput!) { publishItem(input: $input) { operationId } }`, {
        input: {
          rootItemId: guid(id),
          languages: [CONFIG.language],
          targetDatabases: [CONFIG.publishTarget],
          publishItemMode: 'SMART',
          publishSubItems: false,
          publishRelatedItems: true,
        },
      });
    } catch (e) {
      failed.push({ id, error: (e as Error).message });
    }
  }
  return { failed };
}

// ---------------------------------------------------------------------------------------------------------------
// Names, dates

/** A valid Sitecore item name from free text ("$55 OFF any drain cleaning" -> "55 OFF any drain cleaning"). */
export function itemNameFrom(text: string): string {
  return text.replace(/[^\w\s-]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^[-\s]+/, '').slice(0, 60).trim();
}

/** A valid field name / catalogue Key from a title ("Leak Detection" -> "LeakDetection"). */
export function keyFrom(text: string): string {
  const k = text
    .replace(/[^A-Za-z0-9 ]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join('');
  return /^[A-Za-z]/.test(k) ? k.slice(0, 50) : '';
}

/** Sitecore Date / Datetime fields hold "20270331T000000Z". */
export const toInputDate = (sc: string): string => {
  const m = (sc || '').match(/^(\d{4})(\d{2})(\d{2})/);
  return m && m[1] !== '0001' ? `${m[1]}-${m[2]}-${m[3]}` : '';
};
export const fromInputDate = (d: string): string => (d ? `${d.replace(/-/g, '')}T000000Z` : '');

const today = () => {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
};
/** True when the date has passed (an empty date never expires). */
export const isPast = (sc: string): boolean => !!toInputDate(sc) && toInputDate(sc) < today();
/** True when the date is still ahead (an empty date has already started). */
export const isFuture = (sc: string): boolean => !!toInputDate(sc) && toInputDate(sc) > today();

export function formatDate(sc: string): string {
  const d = toInputDate(sc);
  if (!d) return '';
  const [y, m, day] = d.split('-').map(Number);
  return new Date(y, m - 1, day).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
