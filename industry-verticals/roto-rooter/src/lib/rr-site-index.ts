import client from 'lib/sitecore-client';
import { siteRootPath } from 'lib/rr-locations-server';

/**
 * A small search index of the site, read from Sitecore (Experience Edge): the Tips & How-To articles under /Home/blog
 * (title, topic, type, excerpt and body text) and the pages directly under Home. FLO answers from it, so the
 * assistant only ever points at content authors published in Sitecore. Cached in memory for a few minutes.
 */

export type IndexEntry = {
  title: string;
  url: string;
  kind: 'article' | 'page';
  topic?: string;
  contentType?: string;
  readTime?: string;
  excerpt?: string;
  text: string;
};

export type SearchHit = Omit<IndexEntry, 'text'> & { snippet?: string };

const PAGES = /* GraphQL */ `
  query RRSitePages($path: String!, $language: String!) {
    item(path: $path, language: $language) {
      children(first: 20) {
        results {
          name
          url {
            path
          }
          title: field(name: "Title") {
            value
          }
        }
      }
    }
  }
`;

const ARTICLES = /* GraphQL */ `
  query RRArticles($path: String!, $language: String!, $after: String) {
    item(path: $path, language: $language) {
      children(first: 20, after: $after) {
        pageInfo {
          hasNext
          endCursor
        }
        results {
          url {
            path
          }
          fields(ownFields: false) {
            name
            jsonValue
          }
        }
      }
    }
  }
`;

const TTL = 5 * 60 * 1000;
const cache = new Map<string, { at: number; entries: IndexEntry[] }>();

const stripHtml = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export async function siteIndex(site: string, language: string): Promise<IndexEntry[]> {
  const key = `${site}|${language}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.entries;
  const root = await siteRootPath(site);
  if (!root) return [];

  type PageRow = { name?: string; url?: { path?: string }; title?: { value?: string } };
  type ArticleRow = { url?: { path?: string }; fields?: { name?: string; jsonValue?: { value?: unknown } }[] };
  type ArticlePage = {
    item?: { children?: { pageInfo?: { hasNext?: boolean; endCursor?: string }; results?: ArticleRow[] } };
  };
  // The blog holds more than one page of children (20 per page keeps the Edge query simple enough): follow the cursor.
  const allArticles = async (): Promise<ArticleRow[]> => {
    const out: ArticleRow[] = [];
    let after: string | undefined;
    for (let i = 0; i < 10; i++) {
      const page = await client.getData<ArticlePage>(ARTICLES, { path: `${root}/Home/blog`, language, after });
      out.push(...(page?.item?.children?.results ?? []));
      const info = page?.item?.children?.pageInfo;
      if (!info?.hasNext || !info.endCursor) break;
      after = info.endCursor;
    }
    return out;
  };
  const [pages, articleRows] = await Promise.all([
    client.getData<{ item?: { children?: { results?: PageRow[] } } }>(PAGES, { path: `${root}/Home`, language }),
    allArticles(),
  ]);

  const entries: IndexEntry[] = [];
  for (const p of pages?.item?.children?.results ?? []) {
    const url = p.url?.path;
    if (!url || p.name === 'Data') continue;
    entries.push({
      title: p.title?.value || p.name || url,
      url,
      kind: 'page',
      text: '',
    });
  }
  for (const a of articleRows) {
    const url = a.url?.path;
    if (!url) continue;
    const by = new Map((a.fields ?? []).map((f) => [f.name ?? '', f.jsonValue?.value]));
    const s = (n: string) => {
      const v = by.get(n);
      return typeof v === 'string' ? v : '';
    };
    if (!s('Title')) continue;
    entries.push({
      title: s('Title'),
      url,
      kind: 'article',
      topic: s('Topic') || undefined,
      contentType: s('ContentType') || undefined,
      readTime: s('ReadTime') || undefined,
      excerpt: s('Excerpt') || undefined,
      text: stripHtml(s('Content')),
    });
  }
  cache.set(key, { at: Date.now(), entries });
  return entries;
}

const STOP = new Set(
  'a an and are as at be but by can do does for from how i if in is it its my of on or so that the to what when where which who why will with you your me we our this there'.split(
    ' '
  )
);

const tokens = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .split(' ')
    .filter((t) => t.length > 2 && !STOP.has(t))
    .map((t) => t.replace(/(ing|ed|es|s)$/, ''));

/** The entries that best match a free-text question, best first. */
export function searchIndex(entries: IndexEntry[], query: string, limit = 4): SearchHit[] {
  const q = [...new Set(tokens(query))];
  if (!q.length) return [];
  const scored = entries.map((e) => {
    const title = tokens(e.title);
    const topic = tokens(`${e.topic || ''} ${e.contentType || ''}`);
    const excerpt = tokens(e.excerpt || '');
    const body = tokens(e.text);
    let score = 0;
    let snippet: string | undefined;
    for (const t of q) {
      if (title.includes(t)) score += 6;
      if (topic.includes(t)) score += 4;
      if (excerpt.includes(t)) score += 2;
      const n = body.filter((b) => b === t).length;
      if (n) score += Math.min(n, 5);
    }
    if (score) {
      const sentences = e.text.split(/(?<=[.!?])\s+/);
      snippet = sentences.find((s) => q.some((t) => s.toLowerCase().includes(t)))?.slice(0, 220);
    }
    return { e, score, snippet };
  });
  return scored
    .filter((x) => x.score >= 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ e, snippet }) => ({
      title: e.title,
      url: e.url,
      kind: e.kind,
      topic: e.topic,
      contentType: e.contentType,
      readTime: e.readTime,
      excerpt: e.excerpt,
      snippet,
    }));
}

/** The full text of one article (for the assistant to answer from), trimmed. */
export function entryText(entries: IndexEntry[], url: string, max = 6000): string | undefined {
  return entries.find((e) => e.url === url)?.text.slice(0, max);
}
