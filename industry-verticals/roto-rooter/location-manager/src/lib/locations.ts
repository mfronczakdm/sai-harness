import type { Gql } from './connection';
import { CONFIG, guid, sameId, shortId } from './config';

/** A field of the Location Page template, read from Sitecore (so template changes show up without a code change). */
export type TemplateField = { id: string; name: string; type: string; source: string; title: string };
export type TemplateSection = { id: string; name: string; fields: TemplateField[] };

export type LocationSummary = {
  id: string;
  name: string;
  path: string;
  displayName: string;
  city: string;
  state: string;
  phone: string;
  branchTypeId: string;
  franchiseName: string;
  /** Every own field of the location (the list filters and facets on these). */
  values: Record<string, string>;
  /** __Updated: 20261223T101500Z */
  updated: string;
};

export type LocationRecord = {
  id: string;
  name: string;
  path: string;
  displayName: string;
  version: number;
  /** The caller's write right on this item (Sitecore item security). */
  canWrite: boolean;
  values: Record<string, string>;
  updated: string; // __Updated: 20261223T101500Z
  updatedBy: string;
};

export type OptionItem = { id: string; name: string; label: string; fields: Record<string, string> };
export type SitePage = { id: string; name: string; label: string; path: string; depth: number };

type Node = {
  itemId: string;
  name: string;
  path: string;
  template?: { templateId: string; name: string };
  displayName?: { value: string } | null;
  fields?: { nodes: { name: string; value: string }[] };
  children?: { nodes: Node[] };
};

const fieldMap = (n?: Node): Record<string, string> =>
  Object.fromEntries((n?.fields?.nodes ?? []).map((f) => [f.name, f.value ?? '']));

// ---------------------------------------------------------------------------------------------------------------
// Who Sitecore thinks the caller is. Item security applies to this account; administrators bypass it entirely.

export type Identity = { name: string; isAdministrator: boolean; roles: string[] };

export async function loadIdentity(gql: Gql): Promise<Identity | null> {
  try {
    const { currentUser } = await gql<{ currentUser: { name: string; isAdministrator: boolean; roles?: { name: string }[] } | null }>(
      `{ currentUser { name isAdministrator roles { name } } }`,
    );
    return currentUser ? { name: currentUser.name, isAdministrator: !!currentUser.isAdministrator, roles: (currentUser.roles ?? []).map((r) => r.name) } : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Template

const TEMPLATE_Q = `query($id: ID!) {
  item(where: { database: "master", itemId: $id }) {
    itemId name
    children(first: 50) { nodes { itemId name template { name }
      children(first: 100) { nodes { itemId name template { name }
        type: field(name: "Type") { value } source: field(name: "Source") { value } title: field(name: "Title") { value } } } } }
  }
}`;

type Val = { value: string } | null | undefined;
type TemplateFieldNode = { itemId: string; name: string; template?: { name: string }; type?: Val; source?: Val; title?: Val };
type TemplateSectionNode = { itemId: string; name: string; template?: { name: string }; children: { nodes: TemplateFieldNode[] } };
type TemplateNode = { itemId: string; name: string; children: { nodes: TemplateSectionNode[] } };

export async function loadTemplate(gql: Gql): Promise<TemplateSection[]> {
  const { item } = await gql<{ item: TemplateNode | null }>(TEMPLATE_Q, { id: CONFIG.templateId });
  if (!item) throw new Error(`The Location Page template ${CONFIG.templateId} was not found.`);
  return item.children.nodes
    .filter((s) => s.template?.name === 'Template section')
    .map((s) => ({
      id: s.itemId,
      name: s.name,
      fields: s.children.nodes
        .filter((f) => f.template?.name === 'Template field')
        .map((f) => ({ id: f.itemId, name: f.name, type: f.type?.value || 'Single-Line Text', source: f.source?.value || '', title: f.title?.value || '' })),
    }))
    .filter((s) => s.fields.length);
}

// ---------------------------------------------------------------------------------------------------------------
// The site's pages (locations are found by walking Home: the search index can lag behind moved pages)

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
  await Promise.all(
    deeper.map(async (n) => {
      const sub = await loadTree(gql, n.path);
      if (sub?.children) n.children = sub.children;
    }),
  );
  return item;
}

export async function loadSitePages(gql: Gql): Promise<{ pages: SitePage[]; locationIds: string[] }> {
  const item = await loadTree(gql, `${CONFIG.siteRoot}/Home`);
  if (!item) throw new Error(`The site's Home item was not found under ${CONFIG.siteRoot}.`);
  const pages: SitePage[] = [];
  const locationIds: string[] = [];
  const walk = (n: Node, depth: number) => {
    const label = n.displayName?.value || n.name;
    pages.push({ id: n.itemId, name: n.name, label, path: n.path, depth });
    if (sameId(n.template?.templateId, CONFIG.templateId)) locationIds.push(n.itemId);
    for (const c of n.children?.nodes ?? []) walk(c, depth + 1);
  };
  walk(item, 0);
  return { pages, locationIds };
}

const SUMMARY_FIELDS = `access { canRead canWrite } displayName: field(name: "__Display name") { value }
  updated: field(name: "__Updated") { value }
  fields(ownFields: true, excludeStandardFields: true, first: 500) { nodes { name value } }`;
// Items per request: 20 locations with all their fields read in ~0.1 s; bigger single queries risk the server's complexity limit.
const SUMMARY_BATCH = 20;

type SummaryNode = Node & { access?: { canRead?: boolean } | null; updated?: { value: string } | null };

/** A summary from a location's field values (also used to refresh the list after a save). */
export const toSummary = (n: { itemId: string; name: string; path: string; displayName: string; values: Record<string, string>; updated: string }): LocationSummary => ({
  id: n.itemId,
  name: n.name,
  path: n.path,
  displayName: n.displayName || n.name,
  city: n.values.City || '',
  state: n.values.State || '',
  phone: n.values.PrimaryPhone || '',
  branchTypeId: n.values.BranchType || '',
  franchiseName: n.values.FranchiseName || '',
  values: n.values,
  updated: n.updated,
});

export async function loadSummaries(gql: Gql, ids: string[]): Promise<LocationSummary[]> {
  if (!ids.length) return [];
  const batches: string[][] = [];
  for (let i = 0; i < ids.length; i += SUMMARY_BATCH) batches.push(ids.slice(i, i + SUMMARY_BATCH));
  const results = await Promise.all(
    batches.map((batch) =>
      gql<Record<string, SummaryNode | null>>(
        `query { ${batch
          .map((id, i) => `l${i}: item(where: { database: "master", itemId: "${guid(id)}", language: "en" }) { itemId name path ${SUMMARY_FIELDS} }`)
          .join('\n')} }`,
      ),
    ),
  );
  return results
    .flatMap((data) => Object.values(data))
    .filter((n): n is SummaryNode => !!n)
    // Sitecore normally hides items the caller cannot read; drop any it returns anyway.
    .filter((n) => n.access?.canRead !== false)
    .map((n) => toSummary({ itemId: n.itemId, name: n.name, path: n.path, displayName: n.displayName?.value || '', values: fieldMap(n), updated: n.updated?.value || '' }))
    .sort((a, b) => (a.state + a.city).localeCompare(b.state + b.city));
}

// ---------------------------------------------------------------------------------------------------------------
// One location

const RECORD = `itemId name path version access { canRead canWrite }
  displayName: field(name: "__Display name") { value }
  updated: field(name: "__Updated") { value } updatedBy: field(name: "__Updated by") { value }
  fields(ownFields: true, excludeStandardFields: true, first: 500) { nodes { name value } }`;

type RecordNode = Node & {
  version: number;
  access?: { canRead?: boolean; canWrite?: boolean } | null;
  updated?: { value: string } | null;
  updatedBy?: { value: string } | null;
};

const toRecord = (n: RecordNode): LocationRecord => ({
  id: n.itemId,
  canWrite: n.access?.canWrite !== false,
  name: n.name,
  path: n.path,
  displayName: n.displayName?.value || n.name,
  version: n.version,
  values: fieldMap(n),
  updated: n.updated?.value || '',
  updatedBy: n.updatedBy?.value || '',
});

export async function loadLocation(gql: Gql, id: string): Promise<LocationRecord> {
  const { item } = await gql<{ item: RecordNode | null }>(
    `query($id: ID!) { item(where: { database: "master", itemId: $id, language: "en" }) { ${RECORD} } }`,
    { id: guid(id) },
  );
  if (!item) throw new Error('This location could not be loaded. It may have been moved or deleted.');
  return toRecord(item);
}

/**
 * Saves the changed fields in ONE updateItem, then checks the values Sitecore returns: a field that did not take the new
 * value is reported, never silently dropped.
 */
export async function saveLocation(gql: Gql, id: string, changes: Record<string, string>): Promise<LocationRecord> {
  const fields = Object.entries(changes).map(([name, value]) => ({ name, value }));
  const { updateItem } = await gql<{ updateItem: { item: RecordNode | null } | null }>(
    `mutation($input: UpdateItemInput!) { updateItem(input: $input) { item { ${RECORD} } } }`,
    { input: { itemId: guid(id), database: CONFIG.database, language: CONFIG.language, fields } },
  );
  const item = updateItem?.item;
  if (!item) throw new Error('Sitecore did not confirm the update.');
  const saved = toRecord(item);
  const mismatched = fields.filter((f) => (saved.values[f.name] ?? '') !== f.value).map((f) => f.name);
  if (mismatched.length) throw new Error(`Sitecore did not keep: ${mismatched.join(', ')}.`);
  return saved;
}

/** Publishes the location page (this item only, smart publish) to Experience Edge, so the live website shows the changes. */
export async function publishLocation(gql: Gql, id: string): Promise<string> {
  const { publishItem } = await gql<{ publishItem: { operationId?: string } | null }>(
    `mutation($input: PublishItemInput!) { publishItem(input: $input) { operationId } }`,
    {
      input: {
        rootItemId: guid(id),
        languages: [CONFIG.language],
        targetDatabases: [CONFIG.publishTarget],
        publishItemMode: 'SMART',
        publishSubItems: false,
        publishRelatedItems: true,
      },
    },
  );
  return publishItem?.operationId || '';
}

// ---------------------------------------------------------------------------------------------------------------
// Droplink / Multilist options: the children of the field's Source

const OPTIONS_Q = `query($path: String!) {
  item(where: { database: "master", path: $path, language: "en" }) {
    children(first: 200) { nodes { itemId name displayName: field(name: "__Display name") { value }
      fields(ownFields: true, excludeStandardFields: true, first: 500) { nodes { name value } } } }
  }
}`;

/** The Source path of a Droplink/Multilist field ("/sitecore/..." or "datasource=/sitecore/...&..."); '' for queries. */
export function sourcePath(source: string): string {
  const s = source.trim();
  if (s.startsWith('/sitecore')) return s.split('&')[0];
  const m = s.match(/(?:^|&)(?:datasource|dataSource|DataSource)=([^&]+)/);
  return m && m[1].startsWith('/sitecore') ? decodeURIComponent(m[1]) : '';
}

export async function loadOptions(gql: Gql, source: string): Promise<OptionItem[]> {
  const path = sourcePath(source);
  if (!path) return [];
  const { item } = await gql<{ item: Node | null }>(OPTIONS_Q, { path });
  return (item?.children?.nodes ?? []).map((n) => {
    const fields = fieldMap(n);
    return {
      id: n.itemId,
      name: n.name,
      label: fields.Value || fields.Title || n.displayName?.value || n.name,
      fields,
    };
  });
}

/**
 * The site's Location Services and Location Programs catalogues (Data/Location Services, Data/Location Programs: one
 * item per service with Key, Title, Text). The tiles use their wording so the app says what the website says.
 */
export async function loadCatalogue(gql: Gql): Promise<Record<string, { title: string; text: string }>> {
  const out: Record<string, { title: string; text: string }> = {};
  for (const folder of ['Location Services', 'Location Programs']) {
    try {
      for (const o of await loadOptions(gql, `${CONFIG.siteRoot}/Data/${folder}`)) {
        const key = o.fields.Key || o.name;
        if (key) out[key] = { title: o.fields.Title || '', text: (o.fields.Text || '').replace(/<[^>]+>/g, '').trim() };
      }
    } catch {
      /* no catalogue: the app's own labels are used */
    }
  }
  return out;
}

export const idsOf =(multilist: string): string[] => multilist.split('|').map((s) => s.trim()).filter(Boolean);

export const hasId = (list: string[], id: string) => list.some((x) => shortId(x) === shortId(id));
