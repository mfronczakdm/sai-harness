/**
 * General Link field values are XML: <link text="..." linktype="internal|external|mailto|anchor|media" url="..." id="{GUID}" target="_blank" />.
 * The editor reads them into a plain object and writes them back, keeping attributes it does not edit (title, class, querystring...).
 */
export type LinkType = 'internal' | 'external' | 'mailto' | 'tel' | 'none';

export type LinkValue = {
  type: LinkType;
  text: string;
  url: string; // external: https://...; mailto: the address; tel: the number
  id: string; // internal: the page id {GUID}
  newTab: boolean;
  extra: Record<string, string>; // other attributes, written back unchanged
};

const EDITED = new Set(['text', 'linktype', 'url', 'id', 'target']);

export const emptyLink = (): LinkValue => ({ type: 'none', text: '', url: '', id: '', newTab: false, extra: {} });

export function parseLink(xml: string): LinkValue {
  const v = emptyLink();
  if (!xml?.trim()) return v;
  try {
    const doc = new DOMParser().parseFromString(xml, 'text/xml');
    const el = doc.documentElement;
    if (!el || el.nodeName !== 'link') return v;
    const attr = (n: string) => el.getAttribute(n) || '';
    for (const a of Array.from(el.attributes)) if (!EDITED.has(a.name)) v.extra[a.name] = a.value;
    const lt = attr('linktype').toLowerCase();
    const url = attr('url');
    v.text = attr('text');
    v.newTab = attr('target') === '_blank';
    if (lt === 'internal') {
      v.type = 'internal';
      v.id = attr('id');
    } else if (lt === 'mailto' || url.startsWith('mailto:')) {
      v.type = 'mailto';
      v.url = url.replace(/^mailto:/i, '');
    } else if (url.startsWith('tel:')) {
      v.type = 'tel';
      v.url = url.replace(/^tel:/i, '');
    } else if (url || lt === 'external') {
      v.type = 'external';
      v.url = url;
    }
  } catch {
    /* unreadable value: treated as empty */
  }
  return v;
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function buildLink(v: LinkValue): string {
  if (v.type === 'none') return '';
  const a: [string, string][] = [];
  if (v.text) a.push(['text', v.text]);
  if (v.type === 'internal') {
    if (!v.id) return '';
    a.push(['linktype', 'internal'], ['id', v.id]);
  } else if (v.type === 'mailto') {
    if (!v.url) return '';
    a.push(['linktype', 'mailto'], ['url', `mailto:${v.url.trim()}`]);
  } else if (v.type === 'tel') {
    if (!v.url) return '';
    a.push(['linktype', 'external'], ['url', `tel:${v.url.replace(/[^0-9+]/g, '')}`]);
  } else {
    if (!v.url) return '';
    a.push(['linktype', 'external'], ['url', v.url.trim()]);
  }
  if (v.newTab && v.type !== 'mailto' && v.type !== 'tel') a.push(['target', '_blank']);
  for (const [k, val] of Object.entries(v.extra)) a.push([k, val]);
  return `<link ${a.map(([k, val]) => `${k}="${esc(val)}"`).join(' ')} />`;
}

/** An Image field value (<image src="..." alt="..." ... />): the attributes the preview needs. */
export function parseImage(xml: string): { src: string; alt: string } {
  if (!xml?.trim()) return { src: '', alt: '' };
  try {
    const el = new DOMParser().parseFromString(xml, 'text/xml').documentElement;
    if (el?.nodeName !== 'image') return { src: '', alt: '' };
    return { src: el.getAttribute('src') || '', alt: el.getAttribute('alt') || '' };
  } catch {
    return { src: '', alt: '' };
  }
}

export const isUrl =(s: string) => /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(s.trim());
export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
