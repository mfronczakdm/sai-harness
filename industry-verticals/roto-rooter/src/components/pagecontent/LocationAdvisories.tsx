import { JSX } from 'react';
import { getMessages } from 'next-intl/server';
import { Link as ContentSdkLink, LinkField } from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';
import { advisoriesForPage } from 'lib/rr-local-advisories';

/**
 * LocationAdvisories (Location Page, no datasource): the Local Advisories (site Data/Local Advisories) whose Location
 * Treelist holds this page, current ones only (Effective From / To), shown as a band above the hero. Marketers assign
 * them in the Rooter Reach Marketing Hub (or in Content Editor). With no advisory for the location the component
 * renders nothing at all; in Pages editing it shows a short placeholder so the editor can find it.
 * Labels: Dictionary LocationAdvisoryLabel (fallback "Local advisory").
 */

const AlertIcon = (): JSX.Element => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
    <path d="M12 3 2 20h20L12 3z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M12 10v4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <circle cx="12" cy="17.2" r="1.2" fill="currentColor" />
  </svg>
);

export const Default = async (props: ComponentProps): Promise<JSX.Element> => {
  const { page, params } = props;
  const route = page?.layout?.sitecore?.route;
  const site = page?.siteName || '';
  const language = page?.locale || route?.itemLanguage || 'en';
  const isEditing = !!page?.mode?.isEditing;
  const items = route?.itemId && site ? await advisoriesForPage(route.itemId, site, language) : [];

  if (!items.length) {
    if (!isEditing) return <></>;
    return (
      <div className={`component location-advisories location-advisories--empty ${params?.styles || ''}`.trim()}>
        <div className="container">No local advisory is set for this location: nothing shows on the live page.</div>
      </div>
    );
  }

  const messages = (await getMessages().catch(() => ({}))) as Record<string, Record<string, unknown>>;
  const label = String(messages?.[site]?.LocationAdvisoryLabel || 'Local advisory');

  return (
    <section
      className={`component location-advisories ${params?.styles || ''}`.trim()}
      id={params?.RenderingIdentifier || undefined}
      aria-label={label}
    >
      <div className="container">
        <ul className="location-advisories__list">
          {items.map((a) => (
            <li key={a.headline} className="location-advisories__item" role="status">
              <span className="location-advisories__icon">
                <AlertIcon />
              </span>
              <div className="location-advisories__body">
                <span className="location-advisories__tag">{label}</span>
                <strong className="location-advisories__headline">{a.headline}</strong>
                {a.message && <span className="location-advisories__message">{a.message}</span>}
              </div>
              {a.link && (
                <ContentSdkLink
                  field={{ value: { ...a.link, text: a.link.text || 'Learn more' } } as LinkField}
                  className="location-advisories__link"
                />
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
