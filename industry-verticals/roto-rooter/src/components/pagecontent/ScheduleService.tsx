'use client';

/**
 * Schedule Service: the online booking form (ZIP, Contact Info, Location Details, Date & Time, Service Details, Thank You).
 *
 * Every label the visitor reads is a datasource field (template Project/RotoRooter/Components/ScheduleService), edited in
 * Pages. The steps, the date strip, the two-hour time windows and the submit are app logic: this is the demo stand-in for
 * the live site's eSchedule form (disclosed in demo-script.md). A SitecoreAI Form can collect the contact and address
 * steps in production; the date and time picker needs a custom step or a scheduling integration.
 *
 * The ZIP finds the branch through /api/locations (the Location Pages in Sitecore): its phone shows in the emergency banner,
 * its city and state prefill the address. On submit the visitor is identified in SitecoreAI by email and the custom event
 * "scheduled_service" is sent (trackScheduledService); the request is also posted as a "booking" to the field service app
 * when the demo identity is on (lib/rr-demo-activity).
 */

import { JSX, useEffect, useMemo, useRef, useState } from 'react';
import { Field, RichText, Text, useSitecore } from '@sitecore-content-sdk/nextjs';
import { event, identity } from '@sitecore-content-sdk/events';
import { ComponentProps } from 'lib/component-props';
import { RRLocation, saveLocation, telHref, useChosenLocation, useDictionary } from 'lib/rr-location';
import { rrTrack } from 'lib/rr-demo-activity';

type F = Field<string>;
interface Fields {
  Title?: F;
  Text?: F;
  StartLabel?: F;
  EmergencyText?: F;
  ContactTitle?: F;
  ContactText?: F;
  NameLabel?: F;
  EmailLabel?: F;
  PhoneLabel?: F;
  TextMeLabel?: F;
  MarketingLabel?: F;
  LocationTitle?: F;
  LocationText?: F;
  Address1Label?: F;
  Address2Label?: F;
  CityLabel?: F;
  StateLabel?: F;
  ZipLabel?: F;
  AddressTypeLabel?: F;
  ResidentialLabel?: F;
  CommercialLabel?: F;
  BusinessNameLabel?: F;
  DateTitle?: F;
  DateText?: F;
  AdditionalDatesLabel?: F;
  TimeLabel?: F;
  DetailsTitle?: F;
  IssueLabel?: F;
  FloodLabel?: F;
  NextLabel?: F;
  PreviousLabel?: F;
  SubmitLabel?: F;
  ConfirmationTitle?: F;
  ConfirmationText?: F;
}

export type ScheduleServiceProps = ComponentProps & { fields: Fields };

type Form = {
  zip: string;
  fullName: string;
  email: string;
  phone: string;
  textMe: boolean;
  marketing: boolean;
  address1: string;
  address2: string;
  city: string;
  state: string;
  addressType: '' | 'residential' | 'commercial';
  businessName: string;
  date: string;
  slot: string;
  issue: string;
  flood: boolean;
};

const EMPTY: Form = {
  zip: '', fullName: '', email: '', phone: '', textMe: false, marketing: false, address1: '', address2: '', city: '', state: '',
  addressType: '', businessName: '', date: '', slot: '', issue: '', flood: false,
};

/** Service windows as on the live form's defaults: 08:00 to 20:00, two hours each, starting at least 30 minutes from now. */
const WINDOW_START = 8, WINDOW_END = 20, WINDOW_HOURS = 2, BUFFER_MIN = 30, DAYS_AHEAD = 60, STRIP = 7;

const pad = (n: number) => String(n).padStart(2, '0');
const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromIso = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const hourLabel = (h: number) => `${pad(((h + 11) % 12) + 1)}:00 ${h < 12 ? 'AM' : 'PM'}`;
const SLOTS = Array.from({ length: (WINDOW_END - WINDOW_START) / WINDOW_HOURS }, (_, i) => WINDOW_START + i * WINDOW_HOURS)
  .map((h) => ({ start: h, label: `${hourLabel(h)} - ${hourLabel(h + WINDOW_HOURS)}` }));

function slotsFor(day: string, now: Date) {
  if (day !== isoDay(now)) return SLOTS;
  const earliest = now.getHours() * 60 + now.getMinutes() + BUFFER_MIN;
  return SLOTS.filter((s) => s.start * 60 >= earliest);
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?1?[\s.-]?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/;

/** The Events API only takes phone numbers in E.164 (+15135550100); PHONE has already checked it is a US/Canadian number. */
const e164 = (phone: string) => `+1${phone.replace(/\D/g, '').slice(-10)}`;

/**
 * Makes the visitor a known profile (identity rule: provider "email"), then records the booking on it. The identity goes
 * first and is awaited so the event lands on the known profile; if it fails the event is still sent. Both calls reject when
 * the Events SDK is not initialized (local development, see Bootstrap.tsx), which must never disturb the booking.
 *
 * Sitecore refuses the WHOLE identity when one contact field is invalid, and the SDK reports that only as a null result:
 * then the identity is sent again with the email alone. The street is left out on purpose: the SDK types it as a list and
 * the Events API answers a list with a 500.
 */
async function trackScheduledService(form: Form) {
  const base = { channel: 'WEB', currency: 'USD' };
  const email = form.email.trim().toLowerCase();
  const who = { ...base, identifiers: [{ provider: 'email', id: email }], email };
  const [firstName, ...rest] = form.fullName.trim().split(/\s+/);
  try {
    const accepted = await identity({
      ...who,
      firstName,
      lastName: rest.join(' ') || undefined,
      phone: e164(form.phone),
      city: form.city.trim(),
      state: form.state.trim(),
      postalCode: form.zip.trim(),
    });
    if (!accepted && !(await identity(who))) console.warn('scheduled_service: Sitecore did not accept the identity event');
  } catch (e) {
    console.debug(e);
  }
  await event({ ...base, type: 'scheduled_service' }).catch((e) => console.debug(e));
}

const Icon = {
  phone: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z" /></svg>
  ),
  user: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-3.3 0-8 1.7-8 5v1h16v-1c0-3.3-4.7-5-8-5Z" /></svg>
  ),
  mail: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 5h18v14H3V5Zm2 2v.5l7 4.5 7-4.5V7H5Zm14 2.9-7 4.5-7-4.5V17h14V9.9Z" /></svg>
  ),
  pin: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5Z" /></svg>
  ),
  calendar: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="1.8" d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5" /></svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" d="m6 12.5 4 4 8-9" /></svg>
  ),
  close: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" d="M6 6l12 12M18 6 6 18" /></svg>
  ),
  chevron: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" d="m9 5 7 7-7 7" /></svg>
  ),
};

const Req = () => <span className="rr-sched__req" aria-hidden="true">*</span>;

export const Default = ({ fields, params }: ScheduleServiceProps): JSX.Element => {
  const { page } = useSitecore();
  const editing = !!page?.mode?.isEditing;
  const t = useDictionary();
  const chosen = useChosenLocation();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [loc, setLoc] = useState<RRLocation | null>(null);
  const [zipStatus, setZipStatus] = useState<'idle' | 'searching' | 'notfound'>('idle');
  const [banner, setBanner] = useState(true);
  const [now, setNow] = useState<Date | null>(null);
  const [stripStart, setStripStart] = useState<Date | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const datePicker = useRef<HTMLInputElement>(null);

  // Dates depend on the visitor's clock: set after mount so server and client render the same markup.
  useEffect(() => {
    const n = new Date();
    setNow(n);
    const firstDay = slotsFor(isoDay(n), n).length ? n : addDays(n, 1);
    setStripStart(new Date(firstDay.getFullYear(), firstDay.getMonth(), firstDay.getDate()));
    setForm((f) => ({ ...f, date: f.date || isoDay(firstDay) }));
    const zip = new URLSearchParams(window.location.search).get('zip');
    if (zip) setForm((f) => ({ ...f, zip: zip.slice(0, 10) }));
  }, []);

  const phone = loc?.phone || chosen?.phone || t('LocationBarNationalPhone', '800-768-6911');
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const go = (n: number) => {
    setStep(n);
    setErrors({});
    requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const required = t('ScheduleRequired', 'Required');
  const validate = (keys: (keyof Form)[]) => {
    const e: Partial<Record<keyof Form, string>> = {};
    for (const k of keys) if (!String(form[k] ?? '').trim()) e[k] = required;
    if (keys.includes('email') && form.email && !EMAIL.test(form.email.trim())) e.email = t('ScheduleInvalidEmail', 'Invalid email format');
    if (keys.includes('phone') && form.phone && !PHONE.test(form.phone.trim()))
      e.phone = t('ScheduleInvalidPhone', 'Please enter a valid US or Canadian phone number, e.g. 416-555-1234');
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const start = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const q = form.zip.trim();
    if (!q) return setErrors({ zip: required });
    setZipStatus('searching');
    try {
      const qs = new URLSearchParams({ q, site: page?.siteName || '', locale: page?.locale || 'en' });
      const res = await fetch(`/api/locations?${qs.toString()}`, { cache: 'no-store' });
      if (!res.ok) return setZipStatus('notfound');
      const found = (await res.json()) as RRLocation;
      setLoc(found);
      saveLocation(found);
      setForm((f) => ({ ...f, city: f.city || found.city, state: f.state || found.state }));
      setZipStatus('idle');
      go(1);
    } catch {
      setZipStatus('notfound');
    }
  };

  const next = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (step === 1 && validate(['fullName', 'email', 'phone'])) go(2);
    else if (step === 2) {
      const keys: (keyof Form)[] = ['address1', 'city', 'state', 'zip', 'addressType'];
      if (form.addressType === 'commercial') keys.push('businessName');
      if (validate(keys)) go(3);
    } else if (step === 3 && validate(['date', 'slot'])) go(4);
    else if (step === 4 && validate(['issue'])) {
      const slot = SLOTS.find((s) => String(s.start) === form.slot);
      const when = `${fromIso(form.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}, ${slot?.label ?? ''}`;
      rrTrack('booking', {
        title: `Scheduled online: ${form.issue.trim().slice(0, 70)}`,
        text: `${when} · ${form.address1}, ${form.city} ${form.state} ${form.zip}${form.flood ? ' · flooding / water cleanup' : ''}`,
      });
      if (page?.mode?.isNormal) void trackScheduledService(form);
      go(5);
    }
  };

  const strip = useMemo(() => (stripStart ? Array.from({ length: STRIP }, (_, i) => addDays(stripStart, i)) : []), [stripStart]);
  const today = now ? new Date(now.getFullYear(), now.getMonth(), now.getDate()) : null;
  const lastDay = today ? addDays(today, DAYS_AHEAD) : null;
  const firstBookable = now && today ? (slotsFor(isoDay(now), now).length ? today : addDays(today, 1)) : null;
  const canBack = !!(stripStart && firstBookable && stripStart > firstBookable);
  const canFwd = !!(stripStart && lastDay && addDays(stripStart, STRIP) <= lastDay);
  const slots = now && form.date ? slotsFor(form.date, now) : SLOTS;

  const pickDate = (d: string) => {
    set('date', d);
    if (form.slot && now && !slotsFor(d, now).some((s) => String(s.start) === form.slot)) set('slot', '');
  };
  const jumpTo = (d: string) => {
    if (!d || !firstBookable || !lastDay) return;
    const day = fromIso(d);
    if (day < firstBookable || day > lastDay) return;
    pickDate(d);
    setStripStart(day);
  };
  const openPicker = () => {
    const el = datePicker.current;
    if (!el) return;
    try { el.showPicker(); } catch { el.focus(); el.click(); }
  };

  const steps = [fields?.ContactTitle, fields?.LocationTitle, fields?.DateTitle, fields?.DetailsTitle];
  const err = (k: keyof Form) => errors[k] && <div className="rr-sched__error" role="alert">{errors[k]}</div>;
  const id = params?.RenderingIdentifier;
  const cls = `component rr-sched ${params?.styles || ''}`.trim();

  const progress = () => (
    <ol className="rr-sched__progress" aria-label="Progress">
      {steps.map((s, i) => {
        const n = i + 1;
        const state = step > n || step === 5 ? 'done' : step === n ? 'current' : 'todo';
        return (
          <li key={n} className={`rr-sched__pstep is-${state}`} aria-current={state === 'current' ? 'step' : undefined}>
            <span className="rr-sched__plabel"><Text field={s} /></span>
            <span className="rr-sched__pdot">{state === 'done' && Icon.check}</span>
          </li>
        );
      })}
    </ol>
  );

  const bannerEl = () =>
    banner && phone ? (
      <div className="rr-sched__banner">
        <span className="rr-sched__banner-icon">{Icon.phone}</span>
        <span>
          <Text field={fields?.EmergencyText} /> <a href={telHref(phone)}>{phone}</a>
        </span>
        <button type="button" className="rr-sched__banner-close" aria-label="Close" onClick={() => setBanner(false)}>{Icon.close}</button>
      </div>
    ) : null;

  const nav = ({ submit = false, back = true }: { submit?: boolean; back?: boolean }) => (
    <div className="rr-sched__nav">
      {back && (
        <button type="button" className="rr-sched__btn rr-sched__btn--prev" onClick={() => go(step - 1)}>
          <Text field={fields?.PreviousLabel} />
        </button>
      )}
      <button type="submit" className="rr-sched__btn rr-sched__btn--next">
        <Text field={submit ? fields?.SubmitLabel : fields?.NextLabel} />
      </button>
    </div>
  );

  const input = ({ k, label, icon, type = 'text', auto, req = true, half }: { k: keyof Form; label?: F; icon?: JSX.Element; type?: string; auto?: string; req?: boolean; half?: string }) => (
    <div className={`rr-sched__field ${half || ''}`}>
      <label htmlFor={`rr-sched-${k}`}><Text field={label} />{req && <> <Req /></>}</label>
      <div className={`rr-sched__control${icon ? ' has-icon' : ''}${errors[k] ? ' is-invalid' : ''}`}>
        {icon && <span className="rr-sched__icon">{icon}</span>}
        <input id={`rr-sched-${k}`} type={type} autoComplete={auto} value={String(form[k] ?? '')} onChange={(e) => set(k, e.target.value as never)} aria-invalid={!!errors[k]} />
      </div>
      {err(k)}
    </div>
  );

  // Pages edit mode: every step at once, so each label can be edited inline.
  if (editing) {
    return (
      <div className={`${cls} rr-sched--editing`} id={id || undefined}>
        <div className="rr-sched__inner">
          <Text tag="h1" className="rr-sched__title" field={fields?.Title} />
          <p className="rr-sched__lead"><Text field={fields?.Text} /> {phone}</p>
          <p><Text field={fields?.StartLabel} /></p>
          {bannerEl()}
          {[
            [fields?.ContactTitle, fields?.ContactText, [fields?.NameLabel, fields?.EmailLabel, fields?.PhoneLabel, fields?.TextMeLabel, fields?.MarketingLabel]],
            [fields?.LocationTitle, fields?.LocationText, [fields?.Address1Label, fields?.Address2Label, fields?.CityLabel, fields?.StateLabel, fields?.ZipLabel, fields?.AddressTypeLabel, fields?.ResidentialLabel, fields?.CommercialLabel, fields?.BusinessNameLabel]],
            [fields?.DateTitle, fields?.DateText, [fields?.AdditionalDatesLabel, fields?.TimeLabel]],
            [fields?.DetailsTitle, undefined, [fields?.IssueLabel, fields?.FloodLabel]],
          ].map(([title, text, labels], i) => (
            <section key={i} className="rr-sched__edit-step">
              <Text tag="h2" className="rr-sched__heading" field={title as F} />
              {text && <Text tag="p" className="rr-sched__sub" field={text as F} />}
              <div className="rr-sched__card">
                {(labels as (F | undefined)[]).map((l, j) => <div key={j} className="rr-sched__edit-label"><Text field={l} /></div>)}
              </div>
            </section>
          ))}
          <div className="rr-sched__nav">
            <span className="rr-sched__btn rr-sched__btn--prev"><Text field={fields?.PreviousLabel} /></span>
            <span className="rr-sched__btn rr-sched__btn--next"><Text field={fields?.NextLabel} /></span>
            <span className="rr-sched__btn rr-sched__btn--next"><Text field={fields?.SubmitLabel} /></span>
          </div>
          <section className="rr-sched__edit-step">
            <Text tag="h2" className="rr-sched__heading" field={fields?.ConfirmationTitle} />
            <RichText className="rr-sched__confirm-text" field={fields?.ConfirmationText} />
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className={cls} id={id || undefined} ref={top}>
      <div className="rr-sched__inner">
        {step === 0 && (
          <form className="rr-sched__zip" onSubmit={start} noValidate>
            <Text tag="h1" className="rr-sched__title" field={fields?.Title} />
            <p className="rr-sched__lead">
              <Text field={fields?.Text} /> <a href={telHref(phone)}>{phone}</a>.
            </p>
            <div className="rr-sched__zip-row">
              <div className={`rr-sched__control has-icon${errors.zip ? ' is-invalid' : ''}`}>
                <span className="rr-sched__icon">{Icon.pin}</span>
                <input aria-label={fields?.ZipLabel?.value || 'Zip/Postal Code'} value={form.zip} inputMode="text" autoComplete="postal-code" maxLength={10} onChange={(e) => { set('zip', e.target.value); setZipStatus('idle'); }} />
              </div>
              <button type="submit" className="rr-sched__btn rr-sched__btn--next" disabled={zipStatus === 'searching'}>
                <Text field={fields?.StartLabel} />
              </button>
            </div>
            {err('zip')}
            {zipStatus === 'notfound' && (
              <p className="rr-sched__error" role="alert">
                {t('LocationFinderNotFound', 'No location found.')} <a href={telHref(phone)}>{phone}</a>
              </p>
            )}
          </form>
        )}

        {step >= 1 && step <= 4 && (
          <>
            {bannerEl()}
            {progress()}
            <form onSubmit={next} noValidate>
              {step === 1 && (
                <>
                  <Text tag="h2" className="rr-sched__heading" field={fields?.ContactTitle} />
                  <Text tag="p" className="rr-sched__sub" field={fields?.ContactText} />
                  <div className="rr-sched__card">
                    {input({ k: 'fullName', label: fields?.NameLabel, icon: Icon.user, auto: 'name' })}
                    {input({ k: 'email', label: fields?.EmailLabel, icon: Icon.mail, type: 'email', auto: 'email' })}
                    {input({ k: 'phone', label: fields?.PhoneLabel, icon: Icon.phone, type: 'tel', auto: 'tel' })}
                    <label className="rr-sched__check"><input type="checkbox" checked={form.textMe} onChange={(e) => set('textMe', e.target.checked)} /><span><Text field={fields?.TextMeLabel} /></span></label>
                    <label className="rr-sched__check"><input type="checkbox" checked={form.marketing} onChange={(e) => set('marketing', e.target.checked)} /><span><Text field={fields?.MarketingLabel} /></span></label>
                    {nav({ back: false })}
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <Text tag="h2" className="rr-sched__heading" field={fields?.LocationTitle} />
                  <Text tag="p" className="rr-sched__sub" field={fields?.LocationText} />
                  <div className="rr-sched__card">
                    {input({ k: 'address1', label: fields?.Address1Label, auto: 'address-line1' })}
                    {input({ k: 'address2', label: fields?.Address2Label, auto: 'address-line2', req: false })}
                    <div className="rr-sched__row">
                      {input({ k: 'city', label: fields?.CityLabel, auto: 'address-level2', half: 'rr-sched__field--wide' })}
                      {input({ k: 'state', label: fields?.StateLabel, auto: 'address-level1', half: 'rr-sched__field--narrow' })}
                    </div>
                    {input({ k: 'zip', label: fields?.ZipLabel, auto: 'postal-code' })}
                    <fieldset className="rr-sched__field">
                      <legend><Text field={fields?.AddressTypeLabel} /> <Req /></legend>
                      <div className="rr-sched__radios">
                        {(['residential', 'commercial'] as const).map((v) => (
                          <label key={v} className="rr-sched__radio">
                            <input type="radio" name="rr-sched-type" value={v} checked={form.addressType === v} onChange={() => set('addressType', v)} />
                            <span><Text field={v === 'residential' ? fields?.ResidentialLabel : fields?.CommercialLabel} /></span>
                          </label>
                        ))}
                      </div>
                      {err('addressType')}
                    </fieldset>
                    {form.addressType === 'commercial' && input({ k: 'businessName', label: fields?.BusinessNameLabel, auto: 'organization' })}
                    {nav({})}
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <Text tag="h2" className="rr-sched__heading" field={fields?.DateTitle} />
                  <Text tag="p" className="rr-sched__sub" field={fields?.DateText} />
                  <div className="rr-sched__card">
                    <div className="rr-sched__dates">
                      <button type="button" className="rr-sched__arrow rr-sched__arrow--prev" aria-label="Earlier dates" disabled={!canBack} onClick={() => stripStart && firstBookable && setStripStart(addDays(stripStart, -STRIP) < firstBookable ? firstBookable : addDays(stripStart, -STRIP))}>{Icon.chevron}</button>
                      <div className="rr-sched__days" role="radiogroup">
                        {strip.map((d) => {
                          const iso = isoDay(d);
                          const disabled = !!(now && slotsFor(iso, now).length === 0);
                          return (
                            <button key={iso} type="button" role="radio" aria-checked={form.date === iso} disabled={disabled} className={`rr-sched__day${form.date === iso ? ' is-selected' : ''}`} onClick={() => pickDate(iso)}>
                              <span className="rr-sched__day-m">{d.toLocaleDateString('en-US', { month: 'short' })}</span>
                              <span className="rr-sched__day-d">{d.getDate()}</span>
                              <span className="rr-sched__day-w">{d.toLocaleDateString('en-US', { weekday: 'short' })}</span>
                            </button>
                          );
                        })}
                      </div>
                      <button type="button" className="rr-sched__arrow" aria-label="Later dates" disabled={!canFwd} onClick={() => stripStart && setStripStart(addDays(stripStart, STRIP))}>{Icon.chevron}</button>
                    </div>
                    <div className="rr-sched__more">
                      <button type="button" className="rr-sched__more-btn" onClick={openPicker}>{Icon.calendar}<Text field={fields?.AdditionalDatesLabel} /></button>
                      <input ref={datePicker} type="date" className="rr-sched__picker" tabIndex={-1} aria-hidden="true" min={firstBookable ? isoDay(firstBookable) : undefined} max={lastDay ? isoDay(lastDay) : undefined} value={form.date} onChange={(e) => jumpTo(e.target.value)} />
                    </div>
                    {err('date')}
                    <div className="rr-sched__field">
                      <span className="rr-sched__label"><Text field={fields?.TimeLabel} /> <Req /></span>
                      <div className="rr-sched__slots" role="radiogroup">
                        {slots.map((s) => (
                          <button key={s.start} type="button" role="radio" aria-checked={form.slot === String(s.start)} className={`rr-sched__slot${form.slot === String(s.start) ? ' is-selected' : ''}`} onClick={() => set('slot', String(s.start))}>
                            {s.label}
                          </button>
                        ))}
                      </div>
                      {err('slot')}
                    </div>
                    {nav({})}
                  </div>
                </>
              )}

              {step === 4 && (
                <>
                  <Text tag="h2" className="rr-sched__heading" field={fields?.DetailsTitle} />
                  <div className="rr-sched__card">
                    <div className="rr-sched__field">
                      <label htmlFor="rr-sched-issue"><Text field={fields?.IssueLabel} /> <Req /></label>
                      <textarea id="rr-sched-issue" rows={4} className={errors.issue ? 'is-invalid' : ''} value={form.issue} onChange={(e) => set('issue', e.target.value)} aria-invalid={!!errors.issue} />
                      {err('issue')}
                    </div>
                    <label className="rr-sched__check"><input type="checkbox" checked={form.flood} onChange={(e) => set('flood', e.target.checked)} /><span><Text field={fields?.FloodLabel} /></span></label>
                    {nav({ submit: true })}
                  </div>
                </>
              )}
            </form>
          </>
        )}

        {step === 5 && (
          <div className="rr-sched__done">
            {progress()}
            <span className="rr-sched__done-icon">{Icon.check}</span>
            <Text tag="h2" className="rr-sched__heading" field={fields?.ConfirmationTitle} />
            <RichText className="rr-sched__confirm-text" field={fields?.ConfirmationText} />
            <dl className="rr-sched__summary">
              <div><dt><Text field={fields?.DateTitle} /></dt><dd>{fromIso(form.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}, {SLOTS.find((s) => String(s.start) === form.slot)?.label}</dd></div>
              <div><dt><Text field={fields?.LocationTitle} /></dt><dd>{[form.address1, form.address2].filter(Boolean).join(', ')}, {form.city}, {form.state} {form.zip}</dd></div>
              <div><dt><Text field={fields?.ContactTitle} /></dt><dd>{form.fullName} · {form.phone}</dd></div>
            </dl>
            <a className="rr-sched__btn rr-sched__btn--next rr-sched__call" href={telHref(phone)}>{Icon.phone}<span>{phone}</span></a>
          </div>
        )}
      </div>
    </div>
  );
};
