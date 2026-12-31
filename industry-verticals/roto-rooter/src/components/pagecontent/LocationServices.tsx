'use client';

import { JSX } from 'react';
import { Field, ImageField, Link as ContentSdkLink, LinkField, NextImage, Text, useSitecore } from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';
import { useDictionary } from 'lib/rr-location';
import { SERVICE_KEYS, catalogueKeys, hrefOf, isChecked, routeFields, telHref, textOf } from 'lib/rr-location-page';
import { LocationIcon, PhoneIcon } from 'components/non-sitecore/LocationIcons';
import { SyncedText } from 'components/non-sitecore/SyncedText';

/**
 * LocationServices (Location Page): the services this branch offers. The datasource is the shared Location Services
 * catalogue (site Data/Location Services: one item per service with Key, Title, Text, Link, Icon); the page's service
 * checkboxes decide which of them show. Editing a catalogue item changes every location page at once; ticking a box
 * on one location page adds that service there. Emergency Plumbing adds the 24/7 call band with the
 * page's Primary Phone (the same editable field as in LocationHero and LocationInfo). In Pages edit mode the
 * services the branch does not offer show dimmed, so the author sees what the checkboxes do.
 */

type CatalogueItem = {
  id?: string;
  key?: { value?: string };
  title?: { jsonValue?: Field<string> };
  text?: { jsonValue?: Field<string> };
  link?: { jsonValue?: LinkField };
  icon?: { jsonValue?: ImageField };
};

type LocationServicesProps = ComponentProps & {
  fields?: { data?: { datasource?: { children?: { results?: CatalogueItem[] } } } };
};

export const Default = (props: LocationServicesProps): JSX.Element => {
  const { page } = useSitecore();
  const t = useDictionary();
  const f = routeFields(page);
  const isEditing = !!page?.mode?.isEditing;
  const catalogue = props.fields?.data?.datasource?.children?.results ?? [];
  const byKey = new Map(catalogue.map((c) => [c.key?.value || '', c]));
  const items = catalogueKeys(SERVICE_KEYS, catalogue).map((key) => ({ key, item: byKey.get(key), offered: isChecked(f[key]) })).filter(
    (x) => x.item && (x.offered || isEditing)
  );
  const city = textOf(f.City);
  const phone = textOf(f.PrimaryPhone);
  const emergency = isChecked(f.EmergencyPlumbing);

  if (!catalogue.length) {
    return (
      <section className={`component location-services ${props.params?.styles || ''}`.trim()}>
        {isEditing && <div className="container py-4">LocationServices: select the Location Services folder as the datasource</div>}
      </section>
    );
  }

  return (
    <section
      className={`component location-services ${props.params?.styles || ''}`.trim()}
      id={props.params?.RenderingIdentifier || undefined}
    >
      <div className="container">
        <div className="location-services__head">
          <h2 className="location-services__title">
            {t('LocationServicesTitle', 'Plumbing services offered in')} {city}
          </h2>
          <p className="location-services__lead">
            {t('LocationServicesLead', 'Licensed local plumbers for homes and businesses. Here is what this branch offers.')}
          </p>
        </div>
        <ul className="location-services__grid">
          {items.map(({ key, item, offered }) => (
            <li key={key} className={`location-services__card ${offered ? '' : 'is-not-offered'}`.trim()}>
              <span className={`location-services__icon ${item?.icon?.jsonValue?.value?.src ? 'has-image' : ''}`.trim()}>
                {item?.icon?.jsonValue?.value?.src || isEditing ? (
                  <NextImage field={item?.icon?.jsonValue} width={48} height={64} />
                ) : (
                  <LocationIcon name={key} />
                )}
              </span>
              <h3 className="location-services__card-title">
                <Text field={item?.title?.jsonValue} />
              </h3>
              <p className="location-services__card-text">
                <Text field={item?.text?.jsonValue} />
              </p>
              {(hrefOf(item?.link?.jsonValue) || isEditing) && (
                <ContentSdkLink field={item?.link?.jsonValue ?? { value: {} }} className="location-services__more" />
              )}
              {isEditing && !offered && (
                <span className="location-services__flag">{t('LocationServiceNotOffered', 'Not offered here (tick the box to add)')}</span>
              )}
            </li>
          ))}
        </ul>
        {emergency && (phone || isEditing) && (
          <div className="location-services__emergency">
            <div>
              <strong>{t('LocationEmergencyTitle', '24/7 emergency plumbing')}</strong>
              <span>{t('LocationEmergencyText', 'Burst pipe or sewer backup? A plumber is on call now, nights and weekends included.')}</span>
            </div>
            {isEditing ? (
              <span className="rr-btn">
                <PhoneIcon /> <SyncedText field={f.PrimaryPhone} syncKey="PrimaryPhone" />
              </span>
            ) : (
              <a className="rr-btn" href={telHref(phone)}>
                <PhoneIcon /> {phone}
              </a>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
