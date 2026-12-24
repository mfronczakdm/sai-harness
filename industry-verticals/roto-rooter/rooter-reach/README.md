# Rooter Reach Marketing Hub

A SitecoreAI Marketplace app (**standalone** extension point, opened from the Cloud Portal home page). It is for the
marketing team: they work across the whole location network, while [Location Manager](../location-manager/README.md)
lets one franchise or branch owner edit one location page.

The hub has one tab per tool. Today there are four, and all of them are **catalogues**: shared content in one Data
folder, where each location either has each item or not. The four tabs are configuration in `src/lib/catalogue.ts`
and share one module (`src/modules/catalogue/`).

| Tab | Items (folder, template) | How a location "has" an item |
|---|---|---|
| **Offers** | `Data/Special Offers`, Special Offer `{BFD23C08-…}`: Title, Text, Terms, Code, ExpiresOn, Link | the offer is picked in the location page's **SpecialOffers** multilist |
| **Services** | `Data/Location Services`, Location Offering `{0B66AAAD-…}`: Title, Text, Icon, Link, Key | the location page's Checkbox field named by the item's **Key** is ticked (Services section) |
| **Programs** | `Data/Location Programs`, Location Offering: same fields | the same, in the Programs section |
| **Local advisories** | `Data/Local Advisories`, Local Advisory `{CB28D900-…}`: Headline, Message, Keywords, Effective From / To, Link | the location page is in the advisory's own **Location** Treelist; FLO shows it to that location's visitors |

Every tab works the same way:

| Area | What the marketer does |
|---|---|
| List (left) | every item with a small preview, how many locations have it, its dates; search; All / Active / Scheduled / Expired where the items have dates; **New** |
| Details | write or edit the item with a live preview: a coupon, a service card or a FLO advisory. There is a chip editor for advisory keywords, and an icon picker that reuses an icon another service already has (images come from Content Hub). |
| **By item** view | every location with a check box: filter (search, state, ownership, has / missing it), tick, **Add to n** or **Remove from n**; a switch per row for one location |
| **All … × locations** view | a grid with one check box per item and location; a column's **All** / **None** applies to the locations shown (filter to "Independently Owned Franchise", then All) |

Location changes are **staged**: they are kept across items and both views, and nothing is written until **Review &
apply**. That shows every change grouped by item and writes them together:

- A list (the offers on a location, the locations on an advisory) is **read again** first and the change is applied to
  that fresh value. Something added elsewhere in the meantime (an owner in Location Manager, an editor in Pages) is
  kept, and the order of the rest stays. Service and program checkboxes are set directly.
- Writes go 10 items per request (`updateItem`, master, `en`). When a request fails, its items are retried one at a
  time, so an error names the item it belongs to. Every value Sitecore returns is compared with what was sent.
- What the user cannot write (item security) shows a lock and cannot be ticked: a location page for offers, services
  and programs, and the advisory itself for advisories.

**Creating** makes the item in its folder (`createItem`). Its Sitecore item name comes from the wording and can be
edited. **A new service or program also changes the schema.** The app first adds a Checkbox field, named by the
item's Key, to the Location Page template's Services or Programs section, and then creates the catalogue item. If
the item fails, the field goes to the recycle bin, so there is never a checkbox without a catalogue item. The Key is
suggested from the name (`Leak Detection` → `LeakDetection`), checked against every field the template already has,
and fixed once created. The website reads the catalogue (`catalogueKeys` in its `src/lib/rr-location-page.ts`). The
original services and programs keep their order, and newer ones follow in catalogue order, so a new one appears on
the location pages with no code change. Location Manager shows the new checkbox as well, because it reads the template.

**Publish** (top bar) sends what was saved in this session, on every tab, to Experience Edge (`publishItem`: smart,
the item only, related items included). That covers the changed location pages and catalogue items, the offers just
assigned, and the template field a new service or program added. Localhost reads master, so it shows changes
without publishing.

**Advisories and the deployed website.** The Local Advisory **Location** field is now a Treelist (it was a Droptree;
existing single values stay valid). The website reads both forms (`src/lib/rr-local-advisories.ts`). Deploy that
website code before you publish the changed template field, or an advisory with several locations, to Edge.

## How it talks to Sitecore

The connection and authorization code is the same as Location Manager's (`src/lib/connection.ts`, `src/lib/userAuth.ts`):

| Mode | When | Calls run as | Item security |
|---|---|---|---|
| **Custom authorization** (Auth0) | NEXT_PUBLIC_AUTH0_CLIENT_ID and NEXT_PUBLIC_SITECORE_APP_ID are set | the **signed-in marketer** (their token goes to /api/graphql, which calls Authoring through the SDK's experimental_createXMCClient) | applies, and `__Updated by` records the marketer |
| Built-in authorization | those are not set | the app's own installation client, an **administrator** | does **not** apply |

The top bar shows only the signed-in Cloud Portal user. It deliberately shows neither the Sitecore account the calls
run as nor a warning about built-in authorization, because the app is shown in demos. Location pages are
found by walking the site's Home item (up to three levels) for pages on the Location Page template, not by search.

## Run it locally

```bash
npm install
npm run dev            # http://localhost:3031 (Location Manager uses 3030, so both can run)
```

- **Inside Cloud Portal (recommended):** register the app with deployment URL `http://localhost:3031` (below).
- **Directly in the browser:** copy `.env.example` to `.env.local`, set `RR_DEV_DIRECT=true` and an automation client of
  the environment. The app then calls Authoring GraphQL through `/api/dev-graphql`, on the server and for localhost
  requests only. Never set `RR_DEV_DIRECT` on a deployment.

## Register and install in the Cloud Portal

1. Cloud Portal → **App studio** → **Create app** → name it *Rooter Reach Marketing Hub*, type **Custom**.
2. **Extension points:** enable **Standalone**, route URL `/`.
3. **API access:** **SitecoreAI APIs** (Authoring and Management GraphQL).
4. **Permissions:** allow **pop-ups**, so the location links can open the live page in a new tab.
5. **Deployment URL:** `http://localhost:3031` while developing (custom authorization: `https://reach.local:3031`), then
   the Vercel URL. **App logo:** `public/icon.svg` (export a 512×512 PNG if the portal asks for one).
6. **Activate**, then **My apps** → **Install** on the environment that holds the Roto-Rooter site.
7. Open it from the Cloud Portal home page → **Apps** → *Rooter Reach Marketing Hub*.

## Deploy (Vercel)

Create a separate Vercel project with root directory `industry-verticals/roto-rooter/rooter-reach` and framework
Next.js. The optional environment variables are in `.env.example` (`NEXT_PUBLIC_RR_*`). `NEXT_PUBLIC_*` values are
built in at build time, so redeploy after you change one. Cloud Portal frames the app, so use the project's production
domain (Standard Deployment Protection leaves it public) or turn Deployment Protection off. Then set the app's
deployment URL in App studio to the Vercel URL. `next.config.ts` allows only Sitecore's hosts (and localhost) to frame the app.

## Custom authorization

Follow the same steps as Location Manager's README, with this app's values:

1. Add `127.0.0.1 reach.local` to `C:\Windows\System32\drivers\etc\hosts`.
2. App studio → this app → **Client credentials** → **Create** → **Single-page app (SPA)**. For the allowed callback
   URLs use `https://reach.local:3031` and `https://reach.local:3031/`. For the logout, origin and web origin URLs use
   `https://reach.local:3031`. Add the Vercel URL to each later.
3. Set `.env.local` (and Vercel): `NEXT_PUBLIC_AUTH0_CLIENT_ID`, `NEXT_PUBLIC_SITECORE_APP_ID`, and `NEXT_PUBLIC_APP_BASE_URL`
   (the deployment URL).
4. `npm run dev:auth` (HTTPS on `https://reach.local:3031`; accept the self-signed certificate once), and open the app from the Cloud Portal.

Give the marketing team a Sitecore role with write access to the location pages and to the four Data folders. To
create services or programs they also need write access to the Location Page template's Services and Programs sections.

## Adding a tool

- **Another catalogue** (shared items that locations have or not) is one more entry in `CATALOGUES` in
  `src/lib/catalogue.ts`. It needs its folder, template, fields (text, textarea, code, date, link, keywords, icon,
  key), a preview, and where the "has it" fact lives (`multilist`, `checkbox` or `itemList`).
- **A different kind of tool** is a folder under `src/modules/<tool>/` with one component that takes
  `{ gql, toast, setDirty, markUnpublished }`, plus one entry in `MODULES` in `src/components/App.tsx`.

The shell supplies the connection, the environment picker, toasts, the unsaved-work guard
(`setDirty`) and one Publish for every tab (`markUnpublished`). Shared Sitecore helpers (bulk reads and writes,
locations, the template, publishing, ids, dates) are in `src/lib/data.ts`.

## Not here (yet)

- Deleting an item. To retire one, remove it from every location in the grid (column **None**), or let it expire.
  Delete the item in Sitecore when it is no longer needed. For a service or program, delete its checkbox field on the
  Location Page template too.
- Ordering. New offers are added at the end of a location's list, and new services and programs at the end of the
  catalogue. Location Manager, Pages or the Content Editor can reorder them.
- Uploading a new icon. The picker reuses icons already in the catalogue; a new image goes into Content Hub and is
  then set in Pages.
