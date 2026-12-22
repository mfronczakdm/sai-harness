'use client';

import { JSX, KeyboardEvent, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import NextLink from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Field, Text, useSitecore } from '@sitecore-content-sdk/nextjs';
import { useInfiniteSearch, useSuggest } from '@sitecore-content-sdk/nextjs/search';
import type { FacetField, FacetResult, SearchDocument } from '@sitecore-content-sdk/search';
import { ComponentProps } from 'lib/component-props';
import { TopicArt } from 'components/non-sitecore/TopicArt';
import { RR_SEARCH_INDEX_ID } from 'lib/rr-search';

/**
 * SiteSearch: the /search page, powered by SitecoreAI Search (a content source over the Article template).
 * Datasource fields hold every visible text plus SearchIndexId (the search source id; falls back to
 * NEXT_PUBLIC_SEARCH_INDEX_ID). Results, facet counts and type-ahead suggestions all come from SitecoreAI Search
 * through the Content SDK hooks; state lives in the URL (?q=, ?topic=, ?type=, ?sort=) so a search can be shared.
 */

interface Fields {
  Eyebrow?: Field<string>;
  Heading?: Field<string>;
  Subheading?: Field<string>;
  Placeholder?: Field<string>;
  PopularSearches?: Field<string>;
  EmptyHeading?: Field<string>;
  EmptyText?: Field<string>;
  SearchIndexId?: Field<string>;
}

type SiteSearchProps = ComponentProps & { fields: Fields };

type Doc = SearchDocument & {
  Title?: string;
  Excerpt?: string;
  Topic?: string;
  ContentType?: string;
  ReadTime?: string;
  sc_path?: string;
  sc_item_id?: string;
};

const PAGE_SIZE = 9;
const RECENT_KEY = 'rr-recent-searches';
const SORTS = [
  { id: 'relevance', label: 'Most relevant' },
  { id: 'az', label: 'Title A–Z' },
] as const;

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Wraps the query's words in <mark> (plain text in, React nodes out; no HTML parsing). */
function Highlight({ text, query }: { text: string; query: string }): JSX.Element {
  const words = query
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 2);
  if (!words.length) return <>{text}</>;
  const re = new RegExp(`(${words.map(esc).join('|')})`, 'gi');
  return (
    <>
      {text.split(re).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : <span key={i}>{part}</span>))}
    </>
  );
}

const facetValues = (facets: FacetResult[] | undefined, name: string) =>
  facets?.find((f) => f.name.toLowerCase() === name.toLowerCase())?.value ?? [];

function useRecent(): [string[], (q: string) => void, () => void] {
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    try {
      setRecent(JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'));
    } catch {
      /* ignore */
    }
  }, []);
  const add = useCallback((q: string) => {
    setRecent((prev) => {
      const next = [q, ...prev.filter((p) => p.toLowerCase() !== q.toLowerCase())].slice(0, 5);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);
  const clear = useCallback(() => {
    setRecent([]);
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {
      /* ignore */
    }
  }, []);
  return [recent, add, clear];
}

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
    <circle cx="11" cy="11" r="7" />
    <path d="m16.5 16.5 4 4" />
  </svg>
);

const SiteSearchInner = ({ fields: f, searchIndexId }: { fields: Fields; searchIndexId: string }): JSX.Element => {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const q = params.get('q') || '';
  const topics = params.getAll('topic');
  const type = params.get('type') || '';
  const sort = params.get('sort') || 'relevance';

  const [input, setInput] = useState(q);
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(-1);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [recent, addRecent, clearRecent] = useRecent();
  const inputRef = useRef<HTMLInputElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => setInput(q), [q]);

  const setParams = useCallback(
    (patch: Record<string, string | string[] | null>) => {
      const next = new URLSearchParams(params.toString());
      for (const [k, v] of Object.entries(patch)) {
        next.delete(k);
        if (Array.isArray(v)) v.forEach((x) => next.append(k, x));
        else if (v) next.set(k, v);
      }
      router.replace(`${pathname}${next.toString() ? `?${next}` : ''}`, { scroll: false });
    },
    [params, pathname, router]
  );

  const runSearch = useCallback(
    (text: string) => {
      const t = text.trim();
      setFocused(false);
      setActive(-1);
      inputRef.current?.blur();
      if (t) addRecent(t);
      setParams({ q: t || null });
    },
    [addRecent, setParams]
  );

  // "/" focuses the search box from anywhere on the page.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.key === '/' && !/input|textarea|select/i.test(el?.tagName || '') && !el?.isContentEditable) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* ---------------- results (SitecoreAI Search) ---------------- */
  const filters: FacetField[] = useMemo(
    () => [
      ...(topics.length ? [{ name: 'Topic', filters: [{ operator: 'eq' as const, value: topics }] }] : []),
      ...(type ? [{ name: 'ContentType', filters: [{ operator: 'eq' as const, value: type }] }] : []),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [topics.join('|'), type]
  );
  // Stable objects: the search hooks compare their options by reference.
  const mainFacet = useMemo(() => ({ all: true, fields: filters }), [filters]);
  const tabFacet = useMemo(() => ({ all: true, fields: filters.filter((x) => x.name !== 'ContentType') }), [filters]);
  const sortSetting = useMemo(
    () => (sort === 'az' ? { name: 'Title', order: 'asc' as const } : undefined),
    [sort]
  );
  const { results, total, facets, isLoading, isLoadingMore, isError, hasNextPage, loadMore } = useInfiniteSearch<Doc>({
    searchIndexId,
    query: q,
    pageSize: PAGE_SIZE,
    enabled: !!searchIndexId,
    facet: mainFacet,
    sort: sortSetting,
  });
  // Facet counts for the tabs ignore the type filter, so every tab shows its own count.
  const { facets: typeFacets } = useInfiniteSearch<Doc>({
    searchIndexId,
    query: q,
    pageSize: 1,
    enabled: !!searchIndexId,
    facet: tabFacet,
  });

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting && hasNextPage && !isLoading && !isLoadingMore) loadMore();
    });
    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isLoading, isLoadingMore, loadMore]);

  /* ---------------- type-ahead ---------------- */
  const typed = input.trim();
  const { querySuggestions, previewResults } = useSuggest<Doc>({
    searchIndexId,
    query: typed,
    enabled: !!searchIndexId && focused && typed.length >= 2,
    keepPreviousData: true,
  });
  const suggestions = typed.length >= 2 ? querySuggestions.slice(0, 5) : [];
  const previews = typed.length >= 2 ? (previewResults as Doc[]).filter((d) => d.sc_path).slice(0, 3) : [];
  const popular = (f?.PopularSearches?.value || '')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const dropdown: { kind: 'suggest' | 'preview' | 'recent'; label: string; href?: string; doc?: Doc }[] = typed
    ? [
        ...suggestions.map((s) => ({ kind: 'suggest' as const, label: s.text })),
        ...previews.map((d) => ({ kind: 'preview' as const, label: d.Title || '', href: d.sc_path, doc: d })),
      ]
    : recent.map((r) => ({ kind: 'recent' as const, label: r }));
  const open = focused && dropdown.length > 0;

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && open) {
      e.preventDefault();
      setActive((a) => (a + 1) % dropdown.length);
    } else if (e.key === 'ArrowUp' && open) {
      e.preventDefault();
      setActive((a) => (a <= 0 ? dropdown.length - 1 : a - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const pick = open && active >= 0 ? dropdown[active] : undefined;
      if (pick?.href) router.push(pick.href);
      else runSearch(pick?.label ?? input);
    } else if (e.key === 'Escape') {
      setFocused(false);
      inputRef.current?.blur();
    }
  };

  const topicFacet = facetValues(facets, 'Topic');
  const typeFacet = facetValues(typeFacets ?? facets, 'ContentType');
  const allCount = typeFacet.reduce((n, v) => n + v.count, 0);
  const hasFilters = topics.length > 0 || !!type;
  const askFlo = (question: string) => window.dispatchEvent(new CustomEvent('flo-open', { detail: { question } }));

  return (
    <div className="rr-search">
      {/* ---------- hero + search box ---------- */}
      <section className="rr-search__hero">
        <div className="rr-search__hero-inner">
          {f?.Eyebrow?.value && <p className="rr-search__eyebrow">{f.Eyebrow.value}</p>}
          {f?.Heading?.value && <h1 className="rr-search__title">{f.Heading.value}</h1>}
          {f?.Subheading?.value && <p className="rr-search__lead">{f.Subheading.value}</p>}

          <div className={`rr-search__box ${open ? 'is-open' : ''}`} role="search">
            <span className="rr-search__box-icon">
              <SearchIcon />
            </span>
            <input
              ref={inputRef}
              type="search"
              value={input}
              placeholder={f?.Placeholder?.value || 'Search'}
              aria-label={f?.Placeholder?.value || 'Search'}
              aria-expanded={open}
              aria-controls="rr-search-suggest"
              aria-autocomplete="list"
              role="combobox"
              onChange={(e) => {
                setInput(e.target.value);
                setActive(-1);
              }}
              onFocus={() => setFocused(true)}
              onBlur={() => setTimeout(() => setFocused(false), 150)}
              onKeyDown={onKeyDown}
            />
            {input && (
              <button
                type="button"
                className="rr-search__clear"
                aria-label="Clear search"
                onClick={() => {
                  setInput('');
                  inputRef.current?.focus();
                }}
              >
                ×
              </button>
            )}
            <kbd className="rr-search__kbd" aria-hidden="true">
              /
            </kbd>
            <button type="button" className="rr-search__go" onClick={() => runSearch(input)}>
              Search
            </button>

            {open && (
              <ul className="rr-search__suggest" id="rr-search-suggest" role="listbox">
                {!typed && (
                  <li className="rr-search__suggest-head">
                    Recent searches
                    <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={clearRecent}>
                      Clear
                    </button>
                  </li>
                )}
                {dropdown.map((d, i) => (
                  <li
                    key={`${d.kind}-${d.label}-${i}`}
                    role="option"
                    aria-selected={i === active}
                    className={`rr-search__suggest-item rr-search__suggest-item--${d.kind} ${i === active ? 'is-active' : ''}`}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => (d.href ? router.push(d.href) : runSearch(d.label))}
                  >
                    {d.kind === 'preview' ? (
                      <>
                        <TopicArt topic={d.doc?.Topic} className="rr-search__suggest-art" />
                        <span>
                          <strong>
                            <Highlight text={d.label} query={typed} />
                          </strong>
                          <em>{[d.doc?.Topic, d.doc?.ContentType].filter(Boolean).join(' · ')}</em>
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="rr-search__suggest-ico">{d.kind === 'recent' ? '↺' : <SearchIcon />}</span>
                        <span>
                          <Highlight text={d.label} query={typed} />
                        </span>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {popular.length > 0 && (
            <div className="rr-search__popular">
              <span>Popular:</span>
              {popular.map((p) => (
                <button key={p} type="button" className="rr-search__chip" onClick={() => runSearch(p)}>
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ---------- results ---------- */}
      <section className="rr-search__body">
        {!searchIndexId ? (
          <p className="rr-search__note">Search is not configured: set the SearchIndexId field on this component.</p>
        ) : (
          <>
            <div className="rr-search__tabs" role="tablist">
              {[{ text: '', count: allCount, label: 'All' }, ...typeFacet.map((t) => ({ ...t, label: String(t.text) }))].map(
                (t) => (
                  <button
                    key={t.label}
                    type="button"
                    role="tab"
                    aria-selected={type === String(t.text)}
                    className={type === String(t.text) ? 'is-active' : ''}
                    onClick={() => setParams({ type: String(t.text) || null })}
                  >
                    {t.label === 'How-To Guide' ? 'How-To Guides' : t.label === 'Article' ? 'Articles' : t.label}
                    <span>{t.count}</span>
                  </button>
                )
              )}
            </div>

            <div className="rr-search__layout">
              <aside className="rr-search__facets" aria-label="Filter results">
                <div className="rr-search__facet">
                  <h2>Topic</h2>
                  {topicFacet.map((v) => {
                    const val = String(v.text);
                    const on = topics.includes(val);
                    return (
                      <label key={val} className={`rr-search__check ${on ? 'is-on' : ''}`}>
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => setParams({ topic: on ? topics.filter((t) => t !== val) : [...topics, val] })}
                        />
                        <TopicArt topic={val} className="rr-search__check-art" />
                        <span>{val}</span>
                        <em>{v.count}</em>
                      </label>
                    );
                  })}
                </div>
                {hasFilters && (
                  <button type="button" className="rr-search__reset" onClick={() => setParams({ topic: null, type: null })}>
                    Clear all filters
                  </button>
                )}
              </aside>

              <div className="rr-search__main">
                <div className="rr-search__bar">
                  <p className="rr-search__count" aria-live="polite">
                    {isLoading ? (
                      'Searching…'
                    ) : (
                      <>
                        <strong>{total}</strong> {total === 1 ? 'result' : 'results'}
                        {q && (
                          <>
                            {' '}
                            for <q>{q}</q>
                          </>
                        )}
                      </>
                    )}
                  </p>
                  <div className="rr-search__tools">
                    <select value={sort} onChange={(e) => setParams({ sort: e.target.value === 'relevance' ? null : e.target.value })} aria-label="Sort results">
                      {SORTS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                    <div className="rr-search__view" role="group" aria-label="Layout">
                      <button type="button" aria-pressed={view === 'grid'} onClick={() => setView('grid')} aria-label="Grid view">
                        <svg viewBox="0 0 16 16" aria-hidden="true">
                          <path d="M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z" fill="currentColor" />
                        </svg>
                      </button>
                      <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')} aria-label="List view">
                        <svg viewBox="0 0 16 16" aria-hidden="true">
                          <path d="M1 2h14v3H1zM1 7h14v3H1zM1 12h14v3H1z" fill="currentColor" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>

                {hasFilters && (
                  <div className="rr-search__active">
                    {topics.map((t) => (
                      <button key={t} type="button" onClick={() => setParams({ topic: topics.filter((x) => x !== t) })}>
                        {t} <span aria-hidden="true">×</span>
                      </button>
                    ))}
                    {type && (
                      <button type="button" onClick={() => setParams({ type: null })}>
                        {type} <span aria-hidden="true">×</span>
                      </button>
                    )}
                  </div>
                )}

                {q && (
                  <button type="button" className="rr-search__flo" onClick={() => askFlo(q)}>
                    <span className="rr-search__flo-mark" aria-hidden="true">
                      <svg viewBox="0 0 48 48">
                        <circle cx="24" cy="24" r="24" fill="#da291c" />
                        <path d="M24 9c5 7 11 13 11 20a11 11 0 01-22 0c0-7 6-13 11-20z" fill="#fff" />
                      </svg>
                    </span>
                    <span>
                      <strong>
                        Ask FLO about <q>{q}</q>
                      </strong>
                      <em>Get the steps that fit your situation, your local branch and a booking, in one answer.</em>
                    </span>
                    <span className="rr-search__flo-go" aria-hidden="true">
                      →
                    </span>
                  </button>
                )}

                {isError && <p className="rr-search__note">Search is unavailable right now. Please try again in a moment.</p>}

                {!isLoading && !isError && total === 0 ? (
                  <div className="rr-search__empty">
                    <svg viewBox="0 0 120 90" aria-hidden="true">
                      <circle cx="52" cy="42" r="26" fill="none" stroke="#2a1768" strokeWidth="6" />
                      <path d="m71 61 18 18" stroke="#da291c" strokeWidth="8" strokeLinecap="round" />
                      <path d="M42 36q10-8 20 0" fill="none" stroke="#4a90d9" strokeWidth="4" strokeLinecap="round" />
                    </svg>
                    {f?.EmptyHeading?.value && <h2>{f.EmptyHeading.value}</h2>}
                    {f?.EmptyText?.value && <p>{f.EmptyText.value}</p>}
                    <div className="rr-search__popular rr-search__popular--center">
                      {popular.slice(0, 4).map((p) => (
                        <button key={p} type="button" className="rr-search__chip" onClick={() => runSearch(p)}>
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <ul className={`rr-search__results rr-search__results--${view}`}>
                    {results.map((d, i) => (
                      <li key={d.sc_item_id || d.sc_path || i} style={{ animationDelay: `${(i % PAGE_SIZE) * 40}ms` }}>
                        <NextLink href={d.sc_path || '#'} className="rr-search__card">
                          <div className="rr-search__card-art">
                            <TopicArt topic={d.Topic} />
                            {d.ContentType && (
                              <span className={`rr-search__pill ${/how-to/i.test(d.ContentType) ? 'is-guide' : ''}`}>{d.ContentType}</span>
                            )}
                          </div>
                          <div className="rr-search__card-body">
                            {d.Topic && <span className="rr-search__card-topic">{d.Topic}</span>}
                            <h3>
                              <Highlight text={d.Title || ''} query={q} />
                            </h3>
                            {d.Excerpt && (
                              <p>
                                <Highlight text={d.Excerpt} query={q} />
                              </p>
                            )}
                            <span className="rr-search__card-meta">
                              {d.ReadTime && <span>{d.ReadTime}</span>}
                              <span className="rr-search__card-path">{d.sc_path}</span>
                            </span>
                          </div>
                        </NextLink>
                      </li>
                    ))}
                    {(isLoading || isLoadingMore) &&
                      Array.from({ length: isLoading ? 6 : 3 }).map((_, i) => (
                        <li key={`sk-${i}`} className="rr-search__skeleton" aria-hidden="true">
                          <div />
                          <span />
                          <span />
                        </li>
                      ))}
                  </ul>
                )}
                <div ref={sentinel} className="rr-search__sentinel" />
                {hasNextPage && !isLoadingMore && (
                  <button type="button" className="rr-search__more" onClick={loadMore}>
                    Show more results
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
};

export const Default = (props: SiteSearchProps): JSX.Element => {
  const { page } = useSitecore();
  const f = props.fields;
  const searchIndexId = f?.SearchIndexId?.value?.trim() || RR_SEARCH_INDEX_ID;

  // In Pages: show every authorable text as an editable field.
  if (page?.mode?.isEditing) {
    return (
      <div className="component rr-search rr-search--editing">
        <section className="rr-search__hero">
          <div className="rr-search__hero-inner">
            <Text field={f?.Eyebrow} tag="p" className="rr-search__eyebrow" />
            <Text field={f?.Heading} tag="h1" className="rr-search__title" />
            <Text field={f?.Subheading} tag="p" className="rr-search__lead" />
            <div className="rr-search__box">
              <Text field={f?.Placeholder} tag="span" />
            </div>
            <p className="rr-search__edit-label">Popular searches (one per line)</p>
            <Text field={f?.PopularSearches} tag="p" />
            <p className="rr-search__edit-label">No results</p>
            <Text field={f?.EmptyHeading} tag="h2" />
            <Text field={f?.EmptyText} tag="p" />
            <p className="rr-search__edit-label">Search source id</p>
            <Text field={f?.SearchIndexId} tag="p" />
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className={`component site-search ${props.params?.styles?.trimEnd() ?? ''}`} id={props.params?.RenderingIdentifier || undefined}>
      <Suspense fallback={null}>
        <SiteSearchInner fields={f} searchIndexId={searchIndexId} />
      </Suspense>
    </div>
  );
};
