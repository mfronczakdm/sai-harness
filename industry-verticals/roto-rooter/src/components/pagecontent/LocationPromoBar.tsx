'use client';

import { JSX } from 'react';
import { Link as ContentSdkLink, useSitecore } from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';
import { hrefOf, routeFields } from 'lib/rr-location-page';

/**
 * LocationPromoBar (Location Page, no datasource): the red promo bar under the hero, from the page's Home Promo Link.
 * The same link is what the Home page's red bar shows once a visitor has chosen this location.
 */
export const Default = (props: ComponentProps): JSX.Element => {
  const { page } = useSitecore();
  const f = routeFields(page);
  const isEditing = !!page?.mode?.isEditing;
  if (!hrefOf(f.HomePromoLink) && !isEditing) return <></>;
  return (
    <div
      className={`component location-hero-promo ${props.params?.styles || ''}`.trim()}
      id={props.params?.RenderingIdentifier || undefined}
    >
      <div className="container">
        <ContentSdkLink field={f.HomePromoLink ?? { value: {} }} />
      </div>
    </div>
  );
};
