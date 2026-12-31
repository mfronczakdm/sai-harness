'use client';

import { JSX, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Link as ContentSdkLink, NextImage, Text, useSitecore } from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';
import { RememberLocation, useDictionary } from 'lib/rr-location';
import {
  asChosenLocation,
  hrefOf,
  isChecked,
  isFranchise,
  numberOf,
  openNow,
  refField,
  routeFields,
  telHref,
  textOf,
} from 'lib/rr-location-page';
import { CheckIcon, ClockIcon, PhoneIcon, Stars } from 'components/non-sitecore/LocationIcons';
import { SyncedText } from 'components/non-sitecore/SyncedText';

/**
 * LocationHero (Location Page, no datasource): the branch's hero from the page's own fields. Title (H1), Franchise
 * Name, Branch Type badge, Primary Phone (tap to call), Schedule Online (BookingDestination), Google Rating and
 * Review Count (linked to MapLink), Licensed & Insured, an open-now badge from Open 24/7 / Hours in the branch's Time
 * Zone (the red promo bar under it is LocationPromoBar). Visiting the page makes it the visitor's chosen location.
 * Labels come from the site Dictionary.
 */

export const Default = (props: ComponentProps): JSX.Element => {
  const { page } = useSitecore();
  const t = useDictionary();
  const pathname = usePathname();
  const f = routeFields(page);
  const isEditing = !!page?.mode?.isEditing;
  const [open, setOpen] = useState<boolean | undefined>(undefined);
  useEffect(() => {
    const tick = () => setOpen(openNow(f));
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textOf(f.Hours), isChecked(f.Open247), refField(f.TimeZone, 'Code')]);

  const phone = textOf(f.PrimaryPhone);
  const rating = numberOf(f.GoogleRating);
  const reviews = numberOf(f.ReviewCount);
  const branchType = refField(f.BranchType, 'Value');
  const since = textOf(f.YearEstablished);
  const franchise = isFranchise(f);
  const hasImage = !!f.HeroImage?.value?.src;

  return (
    <section
      className={`component location-hero ${franchise ? 'location-hero--franchise' : ''} ${props.params?.styles || ''}`.trim()}
      id={props.params?.RenderingIdentifier || undefined}
    >
      {!isEditing && <RememberLocation location={asChosenLocation(f, pathname || '')} />}
      <div className={`location-hero__band ${hasImage || isEditing ? 'location-hero__band--image' : ''}`}>
        <div className="container">
          <div className="location-hero__grid">
            <div className="location-hero__copy">
              <div className="location-hero__badges">
                {(branchType || isEditing) && (
                  <span className={`location-hero__badge ${franchise ? 'is-franchise' : 'is-company'}`}>
                    {branchType || t('LocationBranchTypeMissing', 'Branch type')}
                  </span>
                )}
                {open !== undefined && (
                  <span className={`location-hero__badge ${open ? 'is-open' : 'is-closed'}`}>
                    <ClockIcon size={16} />
                    {isChecked(f.Open247)
                      ? t('LocationOpen247', 'Open 24/7')
                      : open
                        ? t('LocationOpenNow', 'Open now')
                        : t('LocationClosedNow', 'Office closed: call for emergencies')}
                  </span>
                )}
                {isChecked(f.LicensedAndInsured) && (
                  <span className="location-hero__badge is-licensed">
                    <CheckIcon size={16} />
                    {t('LocationLicensedInsured', 'Licensed & insured')}
                  </span>
                )}
              </div>
              <p className="location-hero__eyebrow">
                <Text field={f.FranchiseName} />
                {since && (
                  <span className="location-hero__since">
                    {' · '}
                    {t('LocationServingSince', 'Serving the area since')} {since}
                  </span>
                )}
              </p>
              <h1 className="location-hero__title">
                <Text field={f.Title} />
              </h1>
              <p className="location-hero__call-label">{t('LocationCallLabel', 'Call for plumbing service:')}</p>
              <div className="location-hero__actions">
                {phone && !isEditing ? (
                  <a className="location-hero__phone" href={telHref(phone)}>
                    <PhoneIcon />
                    {phone}
                  </a>
                ) : (
                  <span className="location-hero__phone">
                    <PhoneIcon />
                    <SyncedText field={f.PrimaryPhone} syncKey="PrimaryPhone" />
                  </span>
                )}
                {(hrefOf(f.BookingDestination) || isEditing) && (
                  <ContentSdkLink field={f.BookingDestination ?? { value: {} }} className="rr-btn location-hero__book" />
                )}
              </div>
              {rating !== undefined && (
                <a
                  className="location-hero__rating"
                  href={hrefOf(f.MapLink) || undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Stars rating={rating} />
                  <strong>{rating.toFixed(1)}</strong>
                  {reviews !== undefined && (
                    <span>
                      {reviews.toLocaleString('en-US')} {t('LocationGoogleReviews', 'Google reviews')}
                    </span>
                  )}
                </a>
              )}
            </div>
            {(hasImage || isEditing) && (
              <div className="location-hero__media">
                <NextImage field={f.HeroImage} width={720} height={480} className="location-hero__image" priority />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
