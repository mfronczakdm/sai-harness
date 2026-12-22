/** SitecoreAI Search source for the Roto-Rooter guides (blog articles). Not a secret; NEXT_PUBLIC_SEARCH_INDEX_ID wins when set. */
export const RR_SEARCH_INDEX_ID =
  process.env.NEXT_PUBLIC_SEARCH_INDEX_ID?.trim() || '35a656fe-95a6-49e6-a968-79a54e82fe81';
