'use client';

import { JSX } from 'react';
import { Link as ContentSdkLink, LinkField, RichText, Text, useSitecore } from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';
import { useDictionary } from 'lib/rr-location';
import {
  hrefOf,
  isChecked,
  isFranchise,
  mapEmbedSrc,
  refField,
  routeFields,
  telHref,
  textOf,
} from 'lib/rr-location-page';
import { PhoneIcon, ShieldIcon } from 'components/non-sitecore/LocationIcons';
import { SyncedText } from 'components/non-sitecore/SyncedText';

/**
 * LocationInfo (Location Page, no datasource): the branch record. Left: Service Areas Title, Counties and the
 * Service Areas link. Right: a Google map (Latitude/Longitude, else Address; drawn in code), Description and the
 * branch facts (Franchise Name, Franchise Owner for a franchise, Manager, Address, Primary Phone, Franchise Email,
 * Franchise Website, Hours, Time Zone). Below: the licensing card (Licensed & Insured seal, License Information) and
 * the Disclaimer. In Pages edit mode the whole record (identification, ZIP codes, home personalization) is listed so
 * it can be kept up to date there.
 */

const lf = (l?: LinkField): LinkField => l ?? { value: {} };

export const Default = (props: ComponentProps): JSX.Element => {
  const { page } = useSitecore();
  const t = useDictionary();
  const f = routeFields(page);
  const isEditing = !!page?.mode?.isEditing;
  const map = mapEmbedSrc(f);
  const phone = textOf(f.PrimaryPhone);
  const franchise = isFranchise(f);
  const hours = textOf(f.Hours);
  const open247 = isChecked(f.Open247);
  const zone = refField(f.TimeZone, 'Value');
  const show = (v: unknown) => isEditing || !!textOf(v);
  const showLink = (l?: LinkField) => isEditing || !!hrefOf(l);

  return (
    <section
      className={`component location-info ${props.params?.styles || ''}`.trim()}
      id={props.params?.RenderingIdentifier || undefined}
    >
      <div className="container">
        <div className="location-info__grid">
          <div className="location-info__areas">
            <h2 className="location-info__title">
              <Text field={f.ServiceAreasTitle} />
            </h2>
            <RichText field={f.Counties} className="location-info__counties" />
            {showLink(f.ServiceAreasLink) && <ContentSdkLink field={lf(f.ServiceAreasLink)} className="rr-btn" />}
          </div>
          <div className="location-info__branch">
            {map && (
              <div className="location-info__map">
                <iframe title={`${t('LocationMapTitle', 'Map')}: ${textOf(f.City)}`} loading="lazy" src={map} />
              </div>
            )}
            <RichText field={f.Description} className="location-info__description" />
            <dl className="location-info__facts">
              {show(f.FranchiseName) && (
                <div>
                  <dt>{t('LocationFactBranch', 'Branch')}</dt>
                  <dd>
                    <Text field={f.FranchiseName} />
                  </dd>
                </div>
              )}
              {(franchise || isEditing) && show(f.FranchiseOwner) && (
                <div>
                  <dt>{t('LocationFactOwner', 'Franchise owner')}</dt>
                  <dd>
                    <Text field={f.FranchiseOwner} />
                  </dd>
                </div>
              )}
              {show(f.Manager) && (
                <div>
                  <dt>{t('LocationFactManager', 'Manager')}</dt>
                  <dd>
                    <Text field={f.Manager} />
                  </dd>
                </div>
              )}
              {show(f.Address) && (
                <div>
                  <dt>{t('LocationFactAddress', 'Location')}</dt>
                  <dd className="location-info__address">
                    <Text field={f.Address} />
                  </dd>
                </div>
              )}
              {show(f.PrimaryPhone) && (
                <div>
                  <dt>{t('LocationFactPhone', 'Phone number')}</dt>
                  <dd>
                    {phone && !isEditing ? (
                      <a className="location-info__phone" href={telHref(phone)}>
                        <PhoneIcon />
                        {phone}
                      </a>
                    ) : (
                      <span className="location-info__phone">
                        <PhoneIcon />
                        <SyncedText field={f.PrimaryPhone} syncKey="PrimaryPhone" />
                      </span>
                    )}
                  </dd>
                </div>
              )}
              {showLink(f.FranchiseEmail) && (
                <div>
                  <dt>{t('LocationFactEmail', 'Email')}</dt>
                  <dd>
                    <ContentSdkLink field={lf(f.FranchiseEmail)} />
                  </dd>
                </div>
              )}
              {showLink(f.FranchiseWebsite) && (
                <div>
                  <dt>{t('LocationFactWebsite', 'Website')}</dt>
                  <dd>
                    <ContentSdkLink field={lf(f.FranchiseWebsite)} />
                  </dd>
                </div>
              )}
              {(open247 || hours || isEditing) && (
                <div>
                  <dt>{t('LocationFactHours', 'Hours')}</dt>
                  <dd className="location-info__hours">
                    {open247 && <span className="location-info__open247">{t('LocationOpen247Long', 'Open 24 hours, 7 days a week')}</span>}
                    {(hours || isEditing) && <Text field={f.Hours} />}
                    {zone && <small>{zone}</small>}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>

        {(isChecked(f.LicensedAndInsured) || textOf(f.LicenseInformation) || isEditing) && (
          <div className="location-info__license">
            {isChecked(f.LicensedAndInsured) && (
              <div className="location-info__seal">
                <ShieldIcon />
                <span>{t('LocationLicensedInsured', 'Licensed & insured')}</span>
              </div>
            )}
            <div>
              <h3>{t('LocationLicensesTitle', 'Licenses')}</h3>
              <RichText field={f.LicenseInformation} className="location-info__licenses" />
            </div>
          </div>
        )}

        {franchise && (
          <p className="location-info__franchise-note">
            {t('LocationFranchiseNote', 'This Roto-Rooter location is an independently owned and operated franchise.')}
          </p>
        )}
        {(textOf(f.Disclaimer) || isEditing) && <RichText field={f.Disclaimer} className="location-info__disclaimer" />}

        {isEditing && (
          <div className="location-info__record">
            <h3>Location record</h3>
            <dl>
              <dt>Franchise ID</dt>
              <dd><Text field={f.FranchiseId} /></dd>
              <dt>Franchise number</dt>
              <dd><Text field={f.FranchiseNumber} /></dd>
              <dt>Branch number</dt>
              <dd>{textOf(f.BranchNumber) || '—'}</dd>
              <dt>Branch type</dt>
              <dd>{refField(f.BranchType, 'Value') || '—'}</dd>
              <dt>Country</dt>
              <dd>{refField(f.Country, 'Value') || '—'}</dd>
              <dt>Time zone</dt>
              <dd>{zone || '—'}</dd>
              <dt>Year established</dt>
              <dd>{textOf(f.YearEstablished) || '—'}</dd>
              <dt>City / State</dt>
              <dd><Text field={f.City} /> / <Text field={f.State} /></dd>
              <dt>ZIP codes served</dt>
              <dd><Text field={f.ZipCodes} /></dd>
              <dt>Latitude / Longitude</dt>
              <dd>{textOf(f.Latitude) || '—'} / {textOf(f.Longitude) || '—'}</dd>
              <dt>Google rating / reviews</dt>
              <dd>{textOf(f.GoogleRating) || '—'} / {textOf(f.ReviewCount) || '—'}</dd>
              <dt>Google Business Profile</dt>
              <dd><ContentSdkLink field={lf(f.MapLink)} /></dd>
              <dt>Homepage title for this location</dt>
              <dd><Text field={f.HomeHeroTitle} /></dd>
              <dt>Plumbing mention allowed</dt>
              <dd>{isChecked(f.PlumbingMentionAllowed) ? 'Yes' : 'No'}</dd>
            </dl>
          </div>
        )}
      </div>
    </section>
  );
};
