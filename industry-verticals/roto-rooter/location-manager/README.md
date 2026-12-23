# Location Manager

A SitecoreAI Marketplace app (**standalone** extension point, opened from the Cloud Portal home page). Franchise and branch
owners use it to keep their location page up to date without Page Builder or the Content Editor.

Every location is a page built on the **Location Page** template (`{4FDF4036-ED63-410D-B7C1-19210A52CCD2}`). The app reads
that template from Sitecore at start-up and shows its sections as tabs:

| Tab | Template section | Highlights |
|---|---|---|
| Business | Identification | business name, ownership (segmented choice), country, time zone; reference numbers folded away |
| Location | Location | ZIP codes as chips, address, map pin with a live map preview, rich-text counties / description / disclaimer, photo preview |
| Contact & hours | Contact | phone, email, website, "Book online" link builder, Open 24/7 switch, a week grid for office hours, Google rating with stars |
| Licensing | Licensing | licensed & insured switch, licence details |
| Services | Services | one tap-to-toggle tile per service, worded from the site's own Location Services catalogue |
| Programs & offers | Programs | program tiles (Location Programs catalogue) and the Special Offers as coupon cards (expired ones are marked) |
| Home page | Home Personalization | headline, promo button, plumbing mention, with a preview of the personalized home hero |

A field the template gains later still shows up, with an editor picked from its Sitecore type. Labels, hints and editors
for the known fields are in `src/lib/fieldSpec.ts`.

**Saving** writes only the changed fields, in one `updateItem` (master, `en`). Then it compares the values Sitecore returns
with what was sent, and says so if any differ. **Publish** sends the location page to Experience Edge (`publishItem`,
smart, this item only), so the live website shows the changes. Other behaviour: an Undo link on each changed field,
Discard, Ctrl/Cmd+S, a warning before you leave a location with unsaved changes, and a "profile complete" meter that
counts the important fields.

## How it talks to Sitecore

Inside Cloud Portal the app is loaded in an iframe and reads its environments from the Marketplace SDK
(@sitecore-marketplace-sdk/client + xmc). When the app is installed on several environments, an environment picker
appears in the top bar. Whose rights the Authoring GraphQL calls run with depends on the authorization mode:

| Mode | When | Calls run as | Item security |
|---|---|---|---|
| **Custom authorization** (Auth0) | NEXT_PUBLIC_AUTH0_CLIENT_ID and NEXT_PUBLIC_SITECORE_APP_ID are set | the **signed-in user** (their token, sent to /api/graphql, which calls Authoring through the SDK's experimental_createXMCClient) | applies: a user sees and saves only the locations their roles allow |
| Built-in authorization | those are not set | the app's own installation client, an **administrator** | does **not** apply: every location is listed |

The top bar shows the Sitecore account the calls run as (marked *Admin* for an administrator). The app never holds a
Sitecore secret: in custom mode /api/graphql only forwards the user's own token.

Locations are found by walking the site's Home item (up to three levels) for pages on the Location Page template, not by
search: the search index can lag behind pages that were moved.

## Run it locally

```bash
npm install
npm run dev            # http://localhost:3030
```

A plain browser tab outside Cloud Portal shows "Open Location Manager from SitecoreAI". You can develop either way:

- **Inside Cloud Portal (recommended):** register the app with deployment URL `http://localhost:3030` (below) and open it from
  the Cloud Portal.
- **Directly in the browser:** copy `.env.example` to `.env.local`, set `LM_DEV_DIRECT=true` and an automation client of the
  environment. The app then calls Authoring GraphQL through `/api/dev-graphql`, on the server and for localhost requests
  only. Never set `LM_DEV_DIRECT` on a deployment.

## Register and install in the Cloud Portal

1. Cloud Portal → **App studio** → **Create app** → name it *Location Manager*, type **Custom**.
2. **Extension points:** enable **Standalone**, route URL `/`.
3. **API access:** **SitecoreAI APIs** (Authoring and Management GraphQL).
4. **Permissions:** allow **pop-ups**, so "View page" can open the live page in a new tab.
5. **Deployment URL:** `http://localhost:3030` while developing (custom authorization: `https://locations.local:3030`, below), then the Vercel URL. **App logo:** `public/icon.svg`
   (export a 512×512 PNG if the portal asks for one).
6. **Activate**, then **My apps** → **Install**, and pick the environment that holds the Roto-Rooter site.
7. Open it from the Cloud Portal home page → **Apps** → *Location Manager*.

## Deploy (Vercel)

Root directory `industry-verticals/roto-rooter/location-manager`, framework Next.js. Optional environment variables are
listed in `.env.example`: `NEXT_PUBLIC_LM_SITE_ROOT`, `NEXT_PUBLIC_LM_TEMPLATE_ID`, `NEXT_PUBLIC_LM_PUBLIC_SITE_URL`
(for "View page"), `NEXT_PUBLIC_LM_PUBLISH_TARGET`. Then set the app's deployment URL in App studio to the Vercel URL.
`next.config.ts` allows only Sitecore's hosts (and localhost) to frame the app.

## Custom authorization: one owner, one location

Built-in authorization runs every call as the app's admin client (checked: currentUser answered with an
isAdministrator: true app client while a non-admin user was signed in), so Sitecore's item security is skipped. Custom
authorization signs the user in with Sitecore's Auth0 and runs every call as them.

1. **Custom DNS.** Add 127.0.0.1 locations.local to C:\Windows\System32\drivers\etc\hosts (an admin editor). Sitecore
   requires a custom DNS for custom auth on a developer machine (so the Auth0 consent screen is not skipped for real users).
2. **App studio → the app → Client credentials → Create → Single-page app (SPA).** Alias *Location Manager SPA*.
   Authorization URLs (add the Vercel URL to each later):
   - Allowed callback URLs: https://locations.local:3030, https://locations.local:3030/
   - Allowed logout, origin and web origin URLs: https://locations.local:3030
3. **Deployment URL:** https://locations.local:3030. Copy the **Marketplace app ID** and the SPA **client ID**.
4. .env.local: NEXT_PUBLIC_AUTH0_CLIENT_ID, NEXT_PUBLIC_SITECORE_APP_ID, NEXT_PUBLIC_APP_BASE_URL=https://locations.local:3030
   (the other Auth0 values in .env.example are the defaults).
5. 
pm run dev:auth (HTTPS on https://locations.local:3030, self-signed: open it once in the browser and accept the
   warning), then open the app from the Cloud Portal. The first time it redirects to the Sitecore sign-in.
6. Check the top bar: it shows your own account, not an *Admin* client, and only the locations you can read. Sitecore itself
   refuses saves where you lack write access (the app shows those locations as view-only).

Give each franchise owner a Sitecore role with read/write on their location item only (deny read on the others, as Pages
does).

## Not editable here (yet)

The **location photo** is shown, not changed: photos come from Content Hub, and choosing a new one needs a DAM picker.
