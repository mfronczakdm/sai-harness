import { JSX } from 'react';
import { Field, LinkField, Link as ContentSdkLink, RichText, Text } from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';
import { RememberLocation, RRLink, RRLocation } from 'lib/rr-location';

/** A Link field that may be missing: render-safe empty value. */
const lf = (l?: LinkField): LinkField => l ?? { value: {} };

/**
 * LocationDetails: one location record (simple datasource component).
 * Visible: Title (the counties heading), Counties, ServiceAreasLink, a Google map from Address (drawn in code),
 * Description, Manager, Address, Phone, Disclaimer. Record-only fields (City, State, ZipCodes, LocationType,
 * PlumbingMentionAllowed, BookingDestination, MapLink) show in Pages edit mode so the record can be maintained there.
 */

interface LocationDetailsFields {
  Title?: Field<string>;
  City?: Field<string>;
  State?: Field<string>;
  ZipCodes?: Field<string>;
  LocationType?: Field<string>;
  Phone?: Field<string>;
  Address?: Field<string>;
  Manager?: Field<string>;
  Counties?: Field<string>;
  Description?: Field<string>;
  Disclaimer?: Field<string>;
  PlumbingMentionAllowed?: Field<boolean | string>;
  BookingDestination?: LinkField;
  MapLink?: LinkField;
  ServiceAreasLink?: LinkField;
  LocationPage?: LinkField;
  HomeHeroTitle?: Field<string>;
  HomePromoLink?: LinkField;
}

const toLink = (l?: LinkField): RRLink | undefined =>
  l?.value?.href ? { href: l.value.href, text: l.value.text || undefined } : undefined;

/** The record as the visitor's chosen location (lib/rr-location); null when it lacks a city or a page. */
const asLocation = (f: LocationDetailsFields): RRLocation | null => {
  const page = toLink(f.LocationPage)?.href;
  const city = f.City?.value;
  if (!page || !city) return null;
  return {
    city,
    state: f.State?.value || '',
    phone: f.Phone?.value || '',
    page,
    booking: toLink(f.BookingDestination),
    heroTitle: f.HomeHeroTitle?.value || undefined,
    promo: toLink(f.HomePromoLink),
  };
};

type LocationDetailsProps = ComponentProps & { fields?: LocationDetailsFields };

const Details = ({ props }: { props: LocationDetailsProps }): JSX.Element => {
  const f = props.fields;
  const id = props.params?.RenderingIdentifier;
  const isEditing = !!props.page?.mode?.isEditing;
  if (!f) {
    return (
      <section className={`component location-details ${props.params?.styles || ''}`}>
        <div className="container py-5 text-center">LocationDetails: no datasource selected</div>
      </section>
    );
  }
  const address = f.Address?.value || '';
  const mapSrc = address
    ? `https://maps.google.com/maps?q=${encodeURIComponent(address.replace(/\s*\n\s*/g, ', '))}&z=13&output=embed`
    : '';
  const plumbing = f.PlumbingMentionAllowed?.value;
  return (
    <section
      className={`component location-details ${props.params?.styles || ''}`.trim()}
      id={id ? id : undefined}
      data-plumbing-mention={plumbing === true || plumbing === '1' ? 'allowed' : 'not-allowed'}
    >
      {/* visiting a location page chooses that location: header bar and Home hero switch to it */}
      {!isEditing && <RememberLocation location={asLocation(f)} />}
      <div className="container">
        {/* the title spans the whole row above the two columns, as on the live location pages */}
        <div className="location-details__title-row">
          <h2 className="location-details__counties-title">
            <Text field={f.Title} />
          </h2>
          {/* the location's Google listing as an icon link beside the title (icon drawn in code) */}
          {f.MapLink?.value?.href && !isEditing && (
            <a
              className="location-details__social"
              href={f.MapLink.value.href}
              target={f.MapLink.value.target || '_blank'}
              rel="noopener noreferrer"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8z" />
                <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.7-4.9h-4v3.1A12 12 0 0 0 12 24z" />
                <path fill="#FBBC05" d="M5.3 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.8l4-3z" />
                <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z" />
              </svg>
              <span className="visually-hidden">{f.MapLink.value.text || 'Google'}</span>
            </a>
          )}
        </div>
        <div className="row g-5">
          <div className="col-lg-6">
            <RichText field={f.Counties} className="location-details__counties" />
            {(f.ServiceAreasLink?.value?.href || isEditing) && (
              <ContentSdkLink field={lf(f.ServiceAreasLink)} className="rr-btn" />
            )}
          </div>
          <div className="col-lg-6">
            {mapSrc && (
              <div className="location-details__map">
                <iframe title={`Map: ${f.City?.value || address}`} loading="lazy" src={mapSrc} />
              </div>
            )}
            <RichText field={f.Description} className="location-details__description" />
            <dl className="location-details__facts">
              <div>
                <dt>Manager:</dt>
                <dd>
                  <Text field={f.Manager} />
                </dd>
              </div>
              <div>
                <dt>Location:</dt>
                <dd className="location-details__address">
                  <Text field={f.Address} />
                </dd>
              </div>
              <div>
                <dt>Phone Number:</dt>
                <dd>
                  {f.Phone?.value && !isEditing ? (
                    <a href={`tel:${f.Phone.value.replace(/[^0-9+]/g, '')}`}>{f.Phone.value}</a>
                  ) : (
                    <Text field={f.Phone} />
                  )}
                </dd>
              </div>
            </dl>
            {(f.Disclaimer?.value || isEditing) && (
              <RichText field={f.Disclaimer} className="location-details__disclaimer" />
            )}
          </div>
        </div>
        {isEditing && (
          <div className="location-details__record">
            <h3>Location record</h3>
            <dl>
              <dt>City</dt>
              <dd><Text field={f.City} /></dd>
              <dt>State</dt>
              <dd><Text field={f.State} /></dd>
              <dt>ZIP codes</dt>
              <dd><Text field={f.ZipCodes} /></dd>
              <dt>Location type</dt>
              <dd><Text field={f.LocationType} /></dd>
              <dt>Booking destination</dt>
              <dd><ContentSdkLink field={lf(f.BookingDestination)} /></dd>
              <dt>Map link</dt>
              <dd><ContentSdkLink field={lf(f.MapLink)} /></dd>
              <dt>Location page</dt>
              <dd><ContentSdkLink field={lf(f.LocationPage)} /></dd>
              <dt>Homepage title for this location</dt>
              <dd><Text field={f.HomeHeroTitle} /></dd>
              <dt>Homepage red bar for this location</dt>
              <dd><ContentSdkLink field={lf(f.HomePromoLink)} /></dd>
            </dl>
          </div>
        )}
      </div>
    </section>
  );
};

export const Default = (props: LocationDetailsProps): JSX.Element => <Details props={props} />;
export const RotoRooter = (props: LocationDetailsProps): JSX.Element => <Details props={props} />;
