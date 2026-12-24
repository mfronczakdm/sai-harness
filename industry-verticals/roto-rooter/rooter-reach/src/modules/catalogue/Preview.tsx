'use client';

import { Icon } from '@/components/Icons';
import { formatDate } from '@/lib/data';
import { parseImage } from '@/lib/link';
import { statusOf, type CatalogueConfig } from '@/lib/catalogue';

/** The item as the website shows it: a coupon (offers), a card (services, programs) or a FLO advisory. */
export function Preview({ cfg, values, small }: { cfg: CatalogueConfig; values: Record<string, string>; small?: boolean }) {
  const status = statusOf(cfg, values);
  if (cfg.preview === 'coupon') return <Coupon values={values} small={small} expired={status === 'expired'} />;
  if (cfg.preview === 'tile') return <Tile values={values} small={small} />;
  return <Advisory values={values} small={small} status={status} />;
}

function Coupon({ values, small, expired }: { values: Record<string, string>; small?: boolean; expired: boolean }) {
  return (
    <span className={`coupon${small ? ' coupon--small' : ''}${expired ? ' is-expired' : ''}`} aria-hidden="true">
      <span className="coupon__title">{values.Title || 'Headline'}</span>
      <span className="coupon__text">{values.Text || 'What it is for'}</span>
      {!small && (values.Code || values.ExpiresOn) && (
        <span className="coupon__meta">
          {values.Code && <span className="code">{values.Code}</span>}
          {values.ExpiresOn && <span className={`exp${expired ? ' is-expired' : ''}`}>{expired ? 'Expired' : `Ends ${formatDate(values.ExpiresOn)}`}</span>}
        </span>
      )}
    </span>
  );
}

function Tile({ values, small }: { values: Record<string, string>; small?: boolean }) {
  const icon = parseImage(values.Icon || '');
  if (small)
    return (
      <span className="tilepv tilepv--small" aria-hidden="true">
        {icon.src ? <img src={icon.src} alt="" /> : <Icon name="wrench" size={20} />}
      </span>
    );
  return (
    <span className="tilepv" aria-hidden="true">
      <span className="tilepv__icon">{icon.src ? <img src={icon.src} alt="" /> : <Icon name="wrench" size={26} />}</span>
      <span className="tilepv__title">{values.Title || 'Name'}</span>
      <span className="tilepv__text">{values.Text || 'Description'}</span>
    </span>
  );
}

function Advisory({ values, small, status }: { values: Record<string, string>; small?: boolean; status: string }) {
  if (small)
    return (
      <span className={`advpv advpv--small${status !== 'active' ? ' is-muted' : ''}`} aria-hidden="true">
        <Icon name="alert" size={20} />
      </span>
    );
  return (
    <span className={`advpv${status !== 'active' ? ' is-muted' : ''}`} aria-hidden="true">
      <span className="advpv__flo">FLO</span>
      <span className="advpv__head">{values.Headline || 'Headline'}</span>
      <span className="advpv__msg">{values.Message || 'What FLO tells the visitor.'}</span>
    </span>
  );
}
