---
name: demo-profile-import
description: Create synthetic sample visitors (profiles) for a customer demo and load them into SitecoreAI with the Profile Import API (JSONL batch file, upload, status, results, clean-up). Use for "sample visitors", "import profiles", "seed profiles/guests" or "delete the demo profiles" for an existing demo.
---

# Sample visitors for a demo (Profile Import API)

> **Where this runs:** the repo root. Files of one demo live in `industry-verticals/<customer>/docs/ai/demos/<customer>/profiles/` (git-ignored).
> If the customer is not clear from the conversation, ask first. This skill runs on an existing demo, outside the `/new-demo` gates; it writes
> no Sitecore items, so R5/R21 item guards do not apply, but R18 (nothing prospect-specific in the harness), R20 (never invent facts about
> real people) and R23 (check every result) do.

Tool: `node harness/scripts/profile-import.mjs` (its header lists every command). API reference: `harness/reference/profile-import-api.md`.

## 0. Prerequisites (check, ask once for what is missing)
1. `node harness/scripts/profile-import.mjs check` must print `✔ … key accepted`. If a setting is missing, the SE adds to `harness/.env.local`
   (never paste the key into chat, never write it yourself):
   - `PROFILE_IMPORT_API_URL`: SitecoreAI → Performance → Settings → Profile import → Credentials → **API Endpoint**
   - `PROFILE_IMPORT_API_KEY`: same tab → **Create credential** (shown once). In production only Organization Owners/Admins can create one.
   - The feature is being rolled out in phases: a 401/403/404 on a key that is right means it is not enabled for the organization yet. Say so and stop.
2. **Identity rules.** A record's identifiers are used only when their `provider` matches an identity rule of this environment (Performance →
   Settings → Identity rules); otherwise every record creates a new, unmatchable profile. Ask the SE which providers exist (usually `email`; a
   CRM / customer-number rule is common). Use only those providers. Never guess a provider name.

## 1. Design the visitors (from the demo, not from imagination)
Read the demo's story and plan first (`demo-brief.md` / `demo-story.md`, `demo-plan.yaml` personalization, `demo-script.md`): the visitors exist
so the demo's personalization, audiences and click path have someone to show.
- **Personas → profiles.** For each persona or audience the story names, create a few visitors whose data makes them fall into it (location,
  services used, segment, lifecycle stage). Add a handful of "plain" visitors so audiences are visibly a subset. Default size: 25–60 records
  unless the SE asks for more; the API takes up to 100 MB per file.
- **Hero visitors.** One named visitor per demo moment the SE logs in as or talks about (`demo-script.md`), listed in the hand-over table below.
- **Synthetic only (R20).** Invented names; emails on reserved domains only (`firstname.lastname@example.com`, or `@<brand>-demo.example`);
  phones from the fictional ranges (US/CA `+1NPA55501xx`, UK `+447700900xxx`); real cities, states and postcodes are fine (a service area
  the demo shows). Never import a real person, a scraped contact or the prospect's customers. A list the SE supplies and owns is imported only
  with their explicit say-so and `--allow-real-emails`.
- **Contact fields** (`contact`): `firstName`, `lastName`, `email`, `dateOfBirth` (`YYYY-MM-DD`), `gender`, `title`, `language` (`EN`, upper
  case), `phoneNumbers` (`home`/`work`/`mobile`, E.164), `address` (`street`, `city`, `state`, `postCode`, `country` ISO alpha-2: required
  when `address` is present). Nothing else goes in `contact`.
- **Demo data** (`extensions`): free-form keys. When the SE gives an attribute schema, use its key names and values exactly as given (and
  keep it in `visitors.md`); otherwise camelCase keys named for what the demo shows (`segment`, `preferredLocation`, `lastServiceType`,
  `customerSince`, `membershipTier`, `consentMarketing` …). Values: string, number, boolean, object, or an array of up to 100 flat objects
  (`"serviceHistory": [{"date": "2026-09-14", "service": "Drain cleaning", "amount": 189}]`; no nested objects or arrays inside an array item).
  Always add `"demoDataset": "<customer>-sample-visitors-v1"` so the set can be found and removed later.
- Dates, amounts and counts are illustrative; keep them plausible for the prospect's business (prices from their own site when you show any).
- Each identifier (`provider` + `id`) appears once in the file: records are processed out of order.

## 2. Write the file
- Small set: write `profiles/visitors.jsonl` directly. Larger or repeatable set: a generator in `docs/ai/demos/<customer>/tmp/make-visitors.mjs`
  (R18: never under `harness/`), seeded so a re-run gives the same people, writing the same file.
- Format: JSON Lines, UTF-8 without BOM, one record per line, no blank lines:
  ```json
  {"recordType":"profile","identifiers":[{"provider":"email","id":"dana.whitfield@example.com"}],"contact":{"firstName":"Dana","lastName":"Whitfield","email":"dana.whitfield@example.com","language":"EN","phoneNumbers":{"mobile":"+15135550142"},"address":{"city":"Cincinnati","state":"OH","postCode":"45202","country":"US"}},"extensions":{"demoDataset":"<customer>-sample-visitors-v1","segment":"homeowner","preferredLocation":"cincinnati"}}
  ```
- Also write `profiles/visitors.md`: one table row per persona group (count, what puts them in the audience) and per hero visitor (name, email,
  what the SE shows with them). This is the hand-over.

## 3. Validate, then upload
```
node harness/scripts/profile-import.mjs validate industry-verticals/<customer>/docs/ai/demos/<customer>/profiles/visitors.jsonl
```
Fix every `✖` line; read the `⚠` lines. Show the SE the counts and the hero table, and ask ONCE before the first upload to an environment
(it writes real profiles into it). Then:
```
node harness/scripts/profile-import.mjs upload industry-verticals/<customer>/docs/ai/demos/<customer>/profiles/visitors.jsonl --customer <customer>
```
It validates again, sends the file with its MD5, waits while another batch of the environment is queued or running (only one at a time, HTTP 429),
polls to a final state, prints the stats (created / updated / failed by error code) and saves the per-record results to
`profiles/results-<batchId>.jsonl` (and a line in `profiles/batches.jsonl`). A cut session continues with `profile-import.mjs wait <batchId>`.

## 4. Check the outcome (R23)
- Exit 0 and `COMPLETED`: done. `COMPLETED_WITH_ERRORS` / `FAILED`: read the failed lines (`results` prints line numbers and error codes), fix
  the file, upload again. Re-uploading the same file is safe: matched records are updated (deep merge; arrays are replaced; `null` removes a key).
  - `NO_UPDATABLE_FIELDS`: the record has no `contact`/`extensions` data. `INCONSISTENT_IDENTIFIERS`: its identifiers match two different
    profiles. `INVALID_RECORD`: wrong shape or `recordType`.
- All records `CREATED` on a second upload of the same file means the providers match no identity rule: stop and fix the rule (step 0.2).
- Spot-check one hero visitor in SitecoreAI (search the profile by email) and say what you saw.

## 5. Clean-up (when the SE asks to remove the demo profiles)
```
node harness/scripts/profile-import.mjs deletes <visitors.jsonl> --out <profiles/delete-visitors.jsonl>
node harness/scripts/profile-import.mjs upload <profiles/delete-visitors.jsonl> --delete --customer <customer>
```
Confirm with the SE first (deletion cannot be undone). `NOT_FOUND` records are profiles that were never there; that is not a failure.

## Hand-over
One short paragraph: environment, batch id, records created/updated/failed, the hero-visitor table from `visitors.md`, the audiences they make
visible, and how to remove them (step 5).
