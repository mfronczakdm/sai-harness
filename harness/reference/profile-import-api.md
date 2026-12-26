# SitecoreAI Profile Import API: notes

Source: doc.sitecore.com/sai/en/developers/sitecoreai/profile-import/ — `profile-import-api.html`, `import-a-batch-file.html`,
`batch-file-format.html`, errors: `profile-import-errors-and-troubleshooting.html`. Tool: `harness/scripts/profile-import.mjs`.
Rolled out in phases: may not be enabled for every organization yet.

## Access
- Base URL: per environment, shown in SitecoreAI → Performance → Settings → Profile import → Credentials → **API Endpoint**
  (`PROFILE_IMPORT_API_URL`). No regional host list is documented.
- Auth: a static API key, header `Authorization: ApiKey <key>` on every call (no OAuth). Created on the same Credentials tab
  ("Create credential", optional 1-year expiry, shown once). Production: only Organization Owners/Admins can create keys.
- Non-production environments also have an upload UI (Profile import → Uploads → Upload batch); production is API only.

## Endpoints
| Method | Path | Notes |
|---|---|---|
| POST | `/v1/batches` | multipart: `file` (JSONL, ≤ 100 MB), `md5` (32 hex of the exact bytes; mismatch → 400), `operationType` `UPSERT` (default) / `DELETE` (case-sensitive). **202** → `batchId`, `status` (QUEUED), `checksumMd5`, `fileSizeBytes`, `createdAt` |
| GET | `/v1/batches/{id}/status` | `status`, `totalRecords`, `succeededRecords`, `failedRecords`, `processingTimeSeconds`, `startedProcessingAt`, `finishedProcessingAt` |
| GET | `/v1/batches/{id}/stats` | final states only: plus `createdRecords`, `updatedRecords` (UPSERT), `deletedRecords`, `notFoundRecords` (DELETE), `failedByCode` {code: {count, firstRecordIndex, firstDescription}} |
| GET | `/v1/batches/{id}/results` | JSONL: `recordIndex` (0-based input line), `recordType`, `outcome`, `profileId`, `errorCode`, `errorDescription`; not in input order |
| GET | `/v1/batches?page=&pageSize=` | page 1-based, pageSize ≤ 100: `items`, `page`, `pageSize`, `totalItems` |

- States: `QUEUED`, `RUNNING`, `COMPLETED`, `COMPLETED_WITH_ERRORS`, `FAILED`. Outcomes: UPSERT `CREATED`/`UPDATED`/`FAILED`; DELETE
  `DELETED`/`NOT_FOUND`/`FAILED` (`NOT_FOUND` is neither success nor failure).
- **One batch QUEUED or RUNNING per environment**: another upload gets 429. Larger sets: split into ≤ 100 MB files, upload one after the other.
- Errors: 400 (md5 format/mismatch, empty file, bad operationType), 401 (key), 403 (key not allowed), 404 (batch unknown or not final).
- Not documented (do not assume): gzip, presigned URLs, polling interval.

## Batch file (JSONL, UTF-8, one object per line)
- `recordType`: `profile` (case-insensitive); in a DELETE batch exactly `PROFILE_DELETION` (else `INVALID_RECORD`).
- `identifiers` (required): `[{ "provider": "email", "id": "…" }, …]`. Only providers that match an **identity rule** of the environment count;
  0 matches → new profile, 1 → update, > 1 → `INCONSISTENT_IDENTIFIERS`. New identifiers on a matched record are appended.
- `contact` (optional): `firstName`, `lastName` (1–500), `email`, `dateOfBirth` (`YYYY-MM-DD`), `gender` (1–100), `title` (1–100), `language`
  (ISO 639-1, upper case), `phoneNumbers` {`home`, `work`, `mobile`: E.164 or empty}, `address` {`street`, `city`, `state`, `postCode` (1–500),
  `country` ISO 3166-1 alpha-2, required with an address}.
- `extensions` (optional): free-form; arrays hold only flat objects (scalar values), ≤ 100 per array.
- At least one of `contact` / `extensions` with data, else `NO_UPDATABLE_FIELDS`. Deletion records hold identifiers only.
- Updates deep-merge objects, replace arrays whole, and a `null` removes a key (`contact: null` removes the whole object; never both).
