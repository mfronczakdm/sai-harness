'use client';

import { JSX } from 'react';
import { useSitecore } from '@sitecore-content-sdk/nextjs';
import { SyncedText } from 'components/non-sitecore/SyncedText';
import { telHref, useChosenLocation, useDictionary } from 'lib/rr-location';
import { asChosenLocation, routeFields } from 'lib/rr-location-page';

/**
 * The bar under the main menu (as on the live site): "Find your local plumber" + Schedule + Call (national number);
 * once the visitor has chosen a location (lib/rr-location) it shows that city, its Schedule link and its phone.
 * On a location page it shows that page's own fields instead of the remembered copy, so it is never out of date there; in
 * Pages edit mode its number is the page's Primary Phone field, in sync with the other places that show it.
 * Labels, links and the national number come from the site Dictionary; city data from the location's Location Page fields.
 */

const Pin = (): JSX.Element => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
    <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" fill="currentColor" />
  </svg>
);

const Calendar = (): JSX.Element => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
    <rect x="3.5" y="5" width="17" height="15.5" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
    <path d="M8 3v4M16 3v4M8.5 13.5l2.5 2.5 4.5-5" fill="none" stroke="currentColor" strokeWidth="2" />
  </svg>
);

const Phone = (): JSX.Element => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
    <path
      d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"
      fill="currentColor"
    />
  </svg>
);

export const LocationBar = (): JSX.Element => {
  const { page } = useSitecore();
  const chosen = useChosenLocation();
  const f = routeFields(page);
  const itemPath = page?.layout?.sitecore?.context?.itemPath;
  const here = f.PrimaryPhone ? asChosenLocation(f, typeof itemPath === 'string' && itemPath ? itemPath : '#') : null;
  const loc = here ?? chosen;
  const editPhone = !!here && !!page?.mode?.isEditing;
  const t = useDictionary();
  const phone = loc?.phone || t('LocationBarNationalPhone');
  const scheduleHref = loc?.booking?.href || t('LocationBarScheduleUrl', '/schedule-service');
  return (
    <div className={`rr-locbar${loc ? ' rr-locbar--chosen' : ''}`}>
      <div className="rr-locbar__inner">
        {loc ? (
          <a className="rr-locbar__place" href={loc.page}>
            <Pin />
            <span>
              {loc.city}
              {loc.state ? `, ${loc.state}` : ''}
            </span>
          </a>
        ) : (
          <a className="rr-locbar__place" href={t('LocationBarFindUrl', '/locations')}>
            <Pin />
            <span>{t('LocationBarFindLocal')}</span>
          </a>
        )}
        <div className="rr-locbar__actions">
          <a className="rr-locbar__btn rr-locbar__btn--schedule" href={scheduleHref}>
            <Calendar />
            <span>{t('LocationBarSchedule')}</span>
          </a>
          {editPhone && (
            <span className="rr-locbar__btn rr-locbar__btn--call">
              <Phone />
              <span>
                {t('LocationBarCall')} <SyncedText field={f.PrimaryPhone} syncKey="PrimaryPhone" />
              </span>
            </span>
          )}
          {phone && !editPhone && (
            <a className="rr-locbar__btn rr-locbar__btn--call" href={telHref(phone)}>
              <Phone />
              <span>
                {t('LocationBarCall')} {phone}
              </span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

export default LocationBar;
