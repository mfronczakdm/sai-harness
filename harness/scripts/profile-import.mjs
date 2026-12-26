#!/usr/bin/env node
/**
 * SitecoreAI Profile Import API: validate, upload and follow a batch file of visitor profiles (JSONL).
 * Docs: doc.sitecore.com/sai/en/developers/sitecoreai/profile-import/ (profile-import-api, import-a-batch-file, batch-file-format).
 *
 * Settings (harness/.env.local, never printed): PROFILE_IMPORT_API_URL (Performance > Settings > Profile import > Credentials, "API Endpoint")
 *                                              PROFILE_IMPORT_API_KEY (same page, "Create credential"; shown once)
 *
 *   node harness/scripts/profile-import.mjs check                                  settings present + the key is accepted (GET /v1/batches)
 *   node harness/scripts/profile-import.mjs validate <file.jsonl> [--delete] [--allow-real-emails]
 *   node harness/scripts/profile-import.mjs upload <file.jsonl> [--delete] [--customer <c>] [--no-wait] [--timeout <s>] [--allow-real-emails]
 *   node harness/scripts/profile-import.mjs status|stats <batchId>
 *   node harness/scripts/profile-import.mjs wait <batchId> [--timeout <s>]
 *   node harness/scripts/profile-import.mjs results <batchId> (--customer <c> | --out <file>)
 *   node harness/scripts/profile-import.mjs list [--page <n>] [--pageSize <n>]
 *   node harness/scripts/profile-import.mjs deletes <file.jsonl> --out <file>   PROFILE_DELETION file for every record of an upsert file (clean-up)
 *
 * upload: validates first (nothing is sent when the file has an error), sends file + MD5 (multipart), waits while another batch is QUEUED/RUNNING
 * (429), then polls until a final state and prints the stats; with --customer it logs the batch in docs/ai/demos/<c>/profiles/batches.jsonl and
 * saves the per-record results next to it.
 * Sample visitors are synthetic: every email must be on a reserved domain (example.com/.net/.org, *.example, *.test, *.invalid) unless
 * --allow-real-emails (only for a list the SE supplied and owns).
 * Exit 0 = valid / COMPLETED · 1 = invalid file, COMPLETED_WITH_ERRORS or FAILED · 2 = usage, settings or HTTP error.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync, appendFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { ENV, die, parseArgs, demoDir, rootRel, tlsHint } from "./_lib.mjs";

const { flags, pos } = parseArgs(process.argv.slice(2));
const [cmd, arg] = pos;
const MAX_BYTES = 100 * 1024 * 1024;
const FINAL = new Set(["COMPLETED", "COMPLETED_WITH_ERRORS", "FAILED"]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const setting = (k) => ENV[k] || process.env[k] || "";
function api() {
  const url = setting("PROFILE_IMPORT_API_URL").replace(/\/+$/, "").replace(/\/v1$/i, "");
  const key = setting("PROFILE_IMPORT_API_KEY");
  if (!url || !key) die(`✖ ${!url ? "PROFILE_IMPORT_API_URL" : "PROFILE_IMPORT_API_KEY"} is not set in harness/.env.local (SitecoreAI: Performance > Settings > Profile import > Credentials)`);
  if (!/^https:\/\//i.test(url)) die("✖ PROFILE_IMPORT_API_URL must start with https://");
  return { url, key };
}
async function call(method, path, body) {
  const { url, key } = api();
  let res;
  try { res = await fetch(`${url}${path}`, { method, headers: { Authorization: `ApiKey ${key}`, Accept: "application/json" }, body }); }
  catch (e) { die(`✖ ${method} ${path}: ${e.cause?.code || e.message}${tlsHint(e.cause || e) ? `\n  ${tlsHint(e.cause || e)}` : ""}`); }
  const text = await res.text();
  let json = null; try { json = JSON.parse(text); } catch { /* JSONL or empty */ }
  return { status: res.status, ok: res.ok, json, text };
}
const httpFail = (what, r) => die(`✖ ${what}: HTTP ${r.status}${{ 401: " (API key missing or invalid)", 403: " (key not allowed to import)", 404: " (batch not found, or not final yet)" }[r.status] ?? ""} ${(r.text || "").slice(0, 400)}`);

/* ---------- validation (rules of the batch-file-format page) ---------- */
const RESERVED = /@(?:[^@\s]+\.)?(?:example\.(?:com|net|org)|[^@\s]+\.(?:example|test|invalid|localhost))$/i;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const E164 = /^\+[1-9]\d{1,14}$/;
const str = (v, min, max) => typeof v === "string" && v.length >= min && v.length <= max;
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const scalar = (v) => v === null || ["string", "number", "boolean"].includes(typeof v);

function checkRecord(rec, del, allowReal) {
  const e = [], w = [];
  if (!isObj(rec)) return { e: ["not a JSON object"], w };
  if (del) { if (rec.recordType !== "PROFILE_DELETION") e.push(`recordType must be exactly "PROFILE_DELETION" in a DELETE batch`); }
  else if (String(rec.recordType ?? "").toLowerCase() !== "profile") e.push(`recordType must be "profile"`);
  if (!Array.isArray(rec.identifiers) || !rec.identifiers.length) e.push("identifiers: a non-empty array is required");
  else rec.identifiers.forEach((id, i) => {
    if (!isObj(id) || !str(id.provider, 1, 1e4) || !str(String(id.id ?? ""), 1, 1e4) || id.id === "") e.push(`identifiers[${i}]: needs a non-empty provider and id`);
    else if (id.provider.toLowerCase() === "email" && !allowReal && !RESERVED.test(id.id)) e.push(`identifiers[${i}]: ${id.id} is not on a reserved domain (example.com, *.test …): sample visitors are synthetic`);
  });
  const keys = Object.keys(rec).filter((k) => !["recordType", "identifiers", "contact", "extensions"].includes(k));
  if (keys.length) w.push(`unknown top-level key(s) ${keys.join(", ")} (not in the documented format)`);
  if (del) { if ("contact" in rec || "extensions" in rec) e.push("a PROFILE_DELETION record holds identifiers only"); return { e, w }; }

  const c = rec.contact, x = rec.extensions;
  const hasC = isObj(c) && Object.keys(c).length, hasX = isObj(x) && Object.keys(x).length;
  if (!hasC && !hasX) e.push("needs contact or extensions with data (else NO_UPDATABLE_FIELDS)");
  if (c !== undefined && c !== null && !isObj(c)) e.push("contact must be an object");
  if (isObj(c)) for (const [k, v] of Object.entries(c)) {
    if (v === null) continue;                                         // null removes the field: allowed
    const bad = (m) => e.push(`contact.${k}: ${m}`);
    switch (k) {
      case "firstName": case "lastName": if (!str(v, 1, 500)) bad("1–500 characters"); break;
      case "email": if (typeof v !== "string" || !EMAIL.test(v)) bad("not an email"); else if (!allowReal && !RESERVED.test(v)) bad(`${v} is not on a reserved domain (sample visitors are synthetic)`); break;
      case "dateOfBirth": if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(Date.parse(`${v}T00:00:00Z`)) || new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) !== v) bad("YYYY-MM-DD"); break;
      case "gender": if (!str(v, 1, 100)) bad("1–100 characters"); break;
      case "title": if (!str(v, 1, 100)) bad("1–100 characters"); break;
      case "language": if (typeof v !== "string" || !/^[A-Z]{2}$/.test(v)) bad(`ISO 639-1, two UPPER-case letters ("EN")`); break;
      case "phoneNumbers":
        if (!isObj(v)) { bad("an object with home / work / mobile"); break; }
        for (const [pk, pv] of Object.entries(v)) {
          if (!["home", "work", "mobile"].includes(pk)) bad(`key ${pk}: only home, work, mobile`);
          else if (pv !== "" && pv !== null && !(typeof pv === "string" && E164.test(pv))) bad(`${pk}: E.164 (+15555550123) or empty`);
        }
        break;
      case "address":
        if (!isObj(v)) { bad("an object"); break; }
        if (typeof v.country !== "string" || !/^[A-Z]{2}$/.test(v.country)) bad("country is required: ISO 3166-1 alpha-2 (US)");
        for (const [ak, av] of Object.entries(v)) {
          if (ak === "country" || av === null) continue;
          if (!["street", "city", "state", "postCode"].includes(ak)) bad(`key ${ak}: only street, city, state, postCode, country`);
          else if (!str(av, 1, 500)) bad(`${ak}: 1–500 characters`);
        }
        break;
      default: w.push(`contact.${k} is not a documented contact field (put custom data in extensions)`);
    }
  }
  if (x !== undefined && x !== null && !isObj(x)) e.push("extensions must be an object");
  if (isObj(x)) for (const [k, v] of Object.entries(x)) {
    if (!Array.isArray(v)) continue;
    if (v.length > 100) e.push(`extensions.${k}: at most 100 objects in an array`);
    v.forEach((it, i) => {
      if (!isObj(it)) e.push(`extensions.${k}[${i}]: arrays hold objects only`);
      else for (const [ik, iv] of Object.entries(it)) if (!scalar(iv)) e.push(`extensions.${k}[${i}].${ik}: array items hold scalar values only`);
    });
  }
  return { e, w };
}

function validate(file, del) {
  if (!file || !existsSync(file)) die(`✖ file not found: ${file ?? "(none)"}`);
  const size = statSync(file).size;
  const buf = readFileSync(file);
  const errors = [], warnings = [], providers = new Map(), seen = new Map();
  if (size === 0) errors.push("the file is empty");
  if (size > MAX_BYTES) errors.push(`${(size / 1048576).toFixed(1)} MB: the API takes at most 100 MB per file (split it, upload one at a time)`);
  if (buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) errors.push("the file starts with a UTF-8 BOM: write it without one");
  const text = buf.toString("utf8");
  if (text.includes("\uFFFD")) errors.push("the file is not valid UTF-8");
  const lines = text.split(/\r?\n/);
  if (lines.at(-1) === "") lines.pop();                               // one trailing newline is fine
  let n = 0;
  lines.forEach((line, i) => {
    const at = `line ${i + 1}`;
    if (!line.trim()) { errors.push(`${at}: empty line (one JSON object per line)`); return; }
    let rec; try { rec = JSON.parse(line); } catch (err) { errors.push(`${at}: not JSON (${err.message})`); return; }
    n++;
    const { e, w } = checkRecord(rec, del, !!flags["allow-real-emails"]);
    e.forEach((m) => errors.push(`${at}: ${m}`)); w.forEach((m) => warnings.push(`${at}: ${m}`));
    for (const id of Array.isArray(rec?.identifiers) ? rec.identifiers : []) {
      if (!id?.provider) continue;
      const p = String(id.provider).toLowerCase(); providers.set(p, (providers.get(p) ?? 0) + 1);
      const k = `${p}|${String(id.id).toLowerCase()}`;
      if (seen.has(k)) warnings.push(`${at}: identifier ${id.provider}:${id.id} also on line ${seen.get(k)} (records are not processed in order: the result is unpredictable)`);
      else seen.set(k, i + 1);
    }
  });
  return { n, size, buf, errors, warnings, providers };
}
function report(file, v, del) {
  const cap = (a) => a.slice(0, 40).map((m) => `  - ${m}`).join("\n") + (a.length > 40 ? `\n  … ${a.length - 40} more` : "");
  if (v.warnings.length) console.log(`⚠ ${v.warnings.length} warning(s)\n${cap(v.warnings)}`);
  if (v.errors.length) { console.log(`✖ ${basename(file)}: ${v.errors.length} error(s) in ${v.n} record(s)\n${cap(v.errors)}`); return false; }
  console.log(`✔ ${basename(file)}: ${v.n} ${del ? "PROFILE_DELETION" : "profile"} record(s), ${(v.size / 1024).toFixed(1)} KB, identifier providers: ${[...v.providers].map(([p, c]) => `${p} (${c})`).join(", ")}`);
  console.log("  (each provider must match an identity rule in this environment, or it is ignored: Performance > Settings > Identity rules)");
  return true;
}

/* ---------- API calls ---------- */
const printStatus = (s) => console.log(`${s.status.padEnd(22)} total ${s.totalRecords ?? "-"} · ok ${s.succeededRecords ?? "-"} · failed ${s.failedRecords ?? "-"}${s.processingTimeSeconds != null ? ` · ${s.processingTimeSeconds}s` : ""}`);
async function getStatus(id) { const r = await call("GET", `/v1/batches/${encodeURIComponent(id)}/status`); if (!r.ok) httpFail("status", r); return r.json; }
async function waitFor(id, timeoutS) {
  const end = Date.now() + timeoutS * 1000; let last = "";
  for (let delay = 3000; ; delay = Math.min(delay * 1.5, 20000)) {
    const s = await getStatus(id);
    if (s.status !== last) { printStatus(s); last = s.status; }
    if (FINAL.has(s.status)) return s;
    if (Date.now() > end) die(`✖ batch ${id} still ${s.status} after ${timeoutS}s: re-check later with "profile-import.mjs wait ${id}"`);
    await sleep(delay);
  }
}
async function stats(id) {
  const r = await call("GET", `/v1/batches/${encodeURIComponent(id)}/stats`); if (!r.ok) httpFail("stats", r);
  const s = r.json;
  const parts = ["created", "updated", "deleted", "notFound", "failed"].map((k) => s[`${k}Records`] != null ? `${k} ${s[`${k}Records`]}` : null).filter(Boolean);
  console.log(`${s.status}: ${s.totalRecords} record(s): ${parts.join(" · ")}`);
  for (const [code, f] of Object.entries(s.failedByCode ?? {})) console.log(`  - ${code} × ${f.count} (first: line ${f.firstRecordIndex + 1}: ${f.firstDescription})`);
  return s;
}
const profilesDir = (customer) => { const d = join(demoDir(customer), "profiles"); mkdirSync(d, { recursive: true }); return d; };
async function results(id, out) {
  const r = await call("GET", `/v1/batches/${encodeURIComponent(id)}/results`); if (!r.ok) httpFail("results", r);
  mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, r.text);
  const rows = r.text.split(/\r?\n/).filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  const by = rows.reduce((m, x) => ((m[x.outcome] = (m[x.outcome] ?? 0) + 1), m), {});
  console.log(`results → ${out.startsWith(process.cwd()) ? rootRel(out) : out}: ${Object.entries(by).map(([k, v]) => `${k} ${v}`).join(" · ")}`);
  for (const x of rows.filter((x) => x.outcome === "FAILED").sort((a, b) => a.recordIndex - b.recordIndex).slice(0, 15)) console.log(`  - line ${x.recordIndex + 1}: ${x.errorCode} ${x.errorDescription ?? ""}`);
}

async function upload(file) {
  const del = !!flags.delete;
  const v = validate(file, del);
  if (!report(file, v, del)) process.exit(1);
  const md5 = createHash("md5").update(v.buf).digest("hex");
  const queueEnd = Date.now() + Number(flags["queue-timeout"] ?? 900) * 1000;
  let r;
  for (;;) {
    const form = new FormData();
    form.append("file", new Blob([v.buf], { type: "application/x-ndjson" }), basename(file));
    form.append("md5", md5);
    if (del) form.append("operationType", "DELETE");
    r = await call("POST", "/v1/batches", form);
    if (r.status !== 429) break;
    if (Date.now() > queueEnd) die("✖ another batch is still QUEUED or RUNNING in this environment (429): try again later");
    console.log("… another batch is queued or running in this environment (429): waiting 15s");
    await sleep(15000);
  }
  if (r.status !== 202 && !r.ok) httpFail("upload", r);
  const b = r.json ?? {};
  if (b.checksumMd5 && b.checksumMd5.toLowerCase() !== md5) die(`✖ the server's checksum ${b.checksumMd5} differs from ${md5}`);
  console.log(`✔ uploaded: batch ${b.batchId} (${b.status}, ${b.fileSizeBytes} bytes, md5 ${md5})`);
  const customer = flags.customer;
  const log = (o) => customer && appendFileSync(join(profilesDir(customer), "batches.jsonl"), JSON.stringify(o) + "\n");
  log({ at: new Date().toISOString(), batchId: b.batchId, file: basename(file), operationType: del ? "DELETE" : "UPSERT", records: v.n, md5, status: b.status });
  if (flags["no-wait"]) return console.log(`  follow with: node harness/scripts/profile-import.mjs wait ${b.batchId}`);
  const s = await waitFor(b.batchId, Number(flags.timeout ?? 1800));
  await stats(b.batchId);
  if (customer) {
    await results(b.batchId, join(profilesDir(customer), `results-${b.batchId}.jsonl`));
    log({ at: new Date().toISOString(), batchId: b.batchId, status: s.status, succeeded: s.succeededRecords, failed: s.failedRecords });
  }
  process.exit(s.status === "COMPLETED" ? 0 : 1);
}

/* ---------- commands ---------- */
const need = (what) => { if (!arg) die(`usage: profile-import.mjs ${cmd} <${what}>`); return arg; };
switch (cmd) {
  case "check": {
    const r = await call("GET", "/v1/batches?page=1&pageSize=1");
    if (!r.ok) httpFail("GET /v1/batches", r);
    const last = r.json?.items?.[0];
    console.log(`✔ Profile Import API reachable, key accepted: ${r.json?.totalItems ?? 0} batch(es) so far${last ? `; latest ${last.batchId} ${last.status} (${last.createdAt})` : ""}`);
    break;
  }
  case "validate": { const del = !!flags.delete; process.exit(report(need("file.jsonl"), validate(arg, del), del) ? 0 : 1); }
  case "upload": await upload(need("file.jsonl")); break;
  case "status": printStatus(await getStatus(need("batchId"))); break;
  case "wait": { const s = await waitFor(need("batchId"), Number(flags.timeout ?? 1800)); await stats(arg); process.exit(s.status === "COMPLETED" ? 0 : 1); }
  case "stats": await stats(need("batchId")); break;
  case "results": {
    need("batchId");
    const out = flags.out ? String(flags.out) : flags.customer ? join(profilesDir(flags.customer), `results-${arg}.jsonl`) : die("✖ give --customer <c> or --out <file>");
    await results(arg, out); break;
  }
  case "list": {
    const r = await call("GET", `/v1/batches?page=${Number(flags.page ?? 1)}&pageSize=${Math.min(Number(flags.pageSize ?? 20), 100)}`);
    if (!r.ok) httpFail("list", r);
    console.log(`${r.json.totalItems} batch(es), page ${r.json.page}`);
    for (const b of r.json.items ?? []) console.log(`  ${b.batchId}  ${b.status.padEnd(22)} ${b.createdAt}  total ${b.totalRecords ?? "-"} ok ${b.succeededRecords ?? "-"} failed ${b.failedRecords ?? "-"}`);
    break;
  }
  case "deletes": {
    need("file.jsonl");
    if (!flags.out) die("✖ give --out <file> for the PROFILE_DELETION file");
    const v = validate(arg, false);
    if (v.errors.length) { report(arg, v, false); die("✖ fix the upsert file first"); }
    const lines = v.buf.toString("utf8").split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.stringify({ recordType: "PROFILE_DELETION", identifiers: JSON.parse(l).identifiers }));
    writeFileSync(String(flags.out), lines.join("\n") + "\n");
    console.log(`✔ ${lines.length} PROFILE_DELETION record(s) → ${flags.out}  (upload with --delete)`);
    break;
  }
  default: die("usage: profile-import.mjs check | validate <file> [--delete] | upload <file> [--delete] [--customer <c>] | status|wait|stats <batchId> | results <batchId> --customer <c> | list | deletes <file> --out <file>");
}
