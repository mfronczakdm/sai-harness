'use client';

import { JSX } from 'react';
import { Field, Link as ContentSdkLink, LinkField, Text, useSitecore } from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';
import { useDictionary } from 'lib/rr-location';
import { PROGRAM_KEYS, RefItem, catalogueKeys, hrefOf, isChecked, refField, routeFields } from 'lib/rr-location-page';
import { LocationIcon } from 'components/non-sitecore/LocationIcons';

/**
 * LocationPrograms (Location Page): savings and programs at this branch. The datasource is the shared Location
 * Programs catalogue (site Data/Location Programs: Key, Title, Text, Link per program); the page's program checkboxes
 * (Financing, PipeShield, Senior, Military) decide which show. Below them, the page's Special Offers (Multilist of
 * site Data/Special Offers items) as coupons; an offer past its Expires On date no longer shows (edit mode shows it
 * marked as expired).
 */

type CatalogueItem = {
  id?: string;
  key?: { value?: string };
  title?: { jsonValue?: Field<string> };
  text?: { jsonValue?: Field<string> };
  link?: { jsonValue?: LinkField };
};

type LocationProgramsProps = ComponentProps & {
  fields?: { data?: { datasource?: { children?: { results?: CatalogueItem[] } } } };
};

const expiry = (offer: RefItem): Date | undefined => {
  const v = refField(offer, 'ExpiresOn');
  if (!v || v.startsWith('0001')) return undefined;
  const m = v.match(/^(\d{4})(\d{2})(\d{2})T/);
  const d = m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

const field = (offer: RefItem, name: string): Field<string> => ({ value: refField(offer, name) });

export const Default = (props: LocationProgramsProps): JSX.Element => {
  const { page } = useSitecore();
  const t = useDictionary();
  const f = routeFields(page);
  const isEditing = !!page?.mode?.isEditing;
  const catalogue = props.fields?.data?.datasource?.children?.results ?? [];
  const byKey = new Map(catalogue.map((c) => [c.key?.value || '', c]));
  const programs = catalogueKeys(PROGRAM_KEYS, catalogue).map((key) => ({ key, item: byKey.get(key), offered: isChecked(f[key]) })).filter(
    (x) => x.item && (x.offered || isEditing)
  );
  const now = Date.now();
  const offers = (Array.isArray(f.SpecialOffers) ? f.SpecialOffers : [])
    .map((o) => ({ o, exp: expiry(o) }))
    .filter(({ exp }) => isEditing || !exp || exp.getTime() + 86_400_000 > now);

  if (!programs.length && !offers.length && !isEditing) return <></>;

  return (
    <section
      className={`component location-programs ${props.params?.styles || ''}`.trim()}
      id={props.params?.RenderingIdentifier || undefined}
    >
      <div className="container">
        {offers.length > 0 && (
          <>
            <h2 className="location-programs__title">{t('LocationOffersTitle', 'Current offers')}</h2>
            <ul className="location-programs__offers">
              {offers.map(({ o, exp }) => {
                const link = (o.fields?.Link as LinkField | undefined) ?? { value: {} };
                const expired = !!exp && exp.getTime() + 86_400_000 <= now;
                return (
                  <li key={o.id || o.name} className={`location-programs__coupon ${expired ? 'is-expired' : ''}`.trim()}>
                    <span className="location-programs__amount">
                      <Text field={field(o, 'Title')} />
                    </span>
                    <span className="location-programs__what">
                      <Text field={field(o, 'Text')} />
                    </span>
                    {refField(o, 'Code') && (
                      <span className="location-programs__code">
                        {t('LocationOfferCode', 'Code')} <strong>{refField(o, 'Code')}</strong>
                      </span>
                    )}
                    {exp && (
                      <span className="location-programs__expires">
                        {expired ? t('LocationOfferExpired', 'Expired') : t('LocationOfferExpires', 'Expires')}{' '}
                        {exp.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}
                      </span>
                    )}
                    {refField(o, 'Terms') && <small className="location-programs__terms">{refField(o, 'Terms')}</small>}
                    {hrefOf(link) && <ContentSdkLink field={link} className="rr-btn location-programs__cta" />}
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {isEditing && !offers.length && (
          <p className="location-programs__hint">{t('LocationOffersHint', 'No Special Offers selected on this page.')}</p>
        )}
        {programs.length > 0 && (
          <>
            <h2 className="location-programs__title">{t('LocationProgramsTitle', 'Ways to save')}</h2>
            <ul className="location-programs__list">
              {programs.map(({ key, item, offered }) => (
                <li key={key} className={`location-programs__program ${offered ? '' : 'is-not-offered'}`.trim()}>
                  <span className="location-programs__icon">
                    <LocationIcon name={key} size={32} />
                  </span>
                  <div>
                    <h3>
                      <Text field={item?.title?.jsonValue} />
                    </h3>
                    <p>
                      <Text field={item?.text?.jsonValue} />
                    </p>
                    {(hrefOf(item?.link?.jsonValue) || isEditing) && (
                      <ContentSdkLink field={item?.link?.jsonValue ?? { value: {} }} className="rr-btn rr-btn--navy location-programs__more" />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
};
