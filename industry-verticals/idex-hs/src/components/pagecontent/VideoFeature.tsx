'use client';

import { JSX, useState } from 'react';
import {
  Field,
  ImageField,
  LinkField,
  RichTextField,
  Image,
  Link,
  RichText,
  Text,
  useSitecore,
} from '@sitecore-content-sdk/nextjs';

interface Fields {
  Title?: Field<string>;
  Text?: RichTextField;
  Link?: LinkField;
  /** The video's embed URL (a General Link). */
  Video?: LinkField;
  Poster?: ImageField;
}

export type VideoFeatureProps = {
  params: { [key: string]: string };
  fields?: Fields;
};

/** Poster with a play button drawn in code; the embed loads only after a click. */
const VideoPlayer = ({ video, poster, title }: { video?: LinkField; poster?: ImageField; title?: string }) => {
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const [playing, setPlaying] = useState(false);
  const href = video?.value?.href;

  // Without a poster the player itself is shown (the prospect embeds its player directly)
  if (href && !isEditing && (playing || !poster?.value?.src)) {
    return (
      <div className="video-feature-player ratio ratio-16x9">
        <iframe
          src={href}
          title={title || 'Video'}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <div className="video-feature-player ratio ratio-16x9">
      <div className="video-feature-poster">
        {poster && <Image field={poster} className="img-fluid" />}
        {href && !isEditing && (
          <button type="button" className="video-feature-play" aria-label="Play video" onClick={() => setPlaying(true)}>
            <svg viewBox="0 0 64 64" aria-hidden="true">
              <circle cx="32" cy="32" r="32" />
              <path d="M26 20 46 32 26 44Z" />
            </svg>
          </button>
        )}
      </div>
      {isEditing && video && (
        <div className="video-feature-edit-link">
          <Link field={video}>Video link</Link>
        </div>
      )}
    </div>
  );
};

const Empty = ({ variant, id }: { variant: string; id?: string }) => (
  <div className={`component video-feature ${variant}`} id={id ? id : undefined}>
    <div className="component-content">
      <span className="is-empty-hint">Video Feature</span>
    </div>
  </div>
);

const SplitView = ({ props, variant }: { props: VideoFeatureProps; variant: string }): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const f = props.fields;
  if (!f) return <Empty variant={variant} id={id} />;

  return (
    <section className={`component video-feature ${variant} ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        <div className="row align-items-center gx-5 row-gap-4">
          <div className="col-12 col-lg-5 video-feature-content">
            {f.Title && (
              <h2 className="video-feature-title">
                <Text field={f.Title} />
              </h2>
            )}
            {f.Text && <RichText field={f.Text} className="video-feature-text" />}
            {(isEditing || f.Link?.value?.href) && f.Link && (
              <Link field={f.Link} className="button button-main video-feature-button" />
            )}
          </div>
          <div className="col-12 col-lg-6 offset-lg-1 video-feature-media">
            <VideoPlayer video={f.Video} poster={f.Poster} title={f.Title?.value} />
          </div>
        </div>
      </div>
    </section>
  );
};

export const Default = (props: VideoFeatureProps): JSX.Element => (
  <SplitView props={props} variant="variant-default" />
);

export const IdexHs = (props: VideoFeatureProps): JSX.Element => (
  <SplitView props={props} variant="variant-idex-hs" />
);

export const IdexHsBlue = (props: VideoFeatureProps): JSX.Element => (
  <SplitView props={props} variant="variant-idex-hs look-blue" />
);

/** Page hero: the poster fills the band, title and text over it, play button opens the video. */
export const IdexHsHero = (props: VideoFeatureProps): JSX.Element => {
  const id = props.params?.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const [open, setOpen] = useState(false);
  const f = props.fields;
  const variant = 'variant-idex-hs look-hero';
  if (!f) return <Empty variant={variant} id={id} />;
  const href = f.Video?.value?.href;

  return (
    <section className={`component video-feature ${variant} ${sxaStyles}`} id={id ? id : undefined}>
      <div className="video-feature-hero-bg">
        {(isEditing || f.Poster?.value?.src) && f.Poster ? (
          <Image field={f.Poster} />
        ) : (
          href && <video src={href} autoPlay muted loop playsInline aria-hidden="true" />
        )}
      </div>
      <div className="container video-feature-hero-content">
        {f.Title && (
          <h1 className="video-feature-title">
            <Text field={f.Title} />
          </h1>
        )}
        {f.Text && <RichText field={f.Text} className="video-feature-text" />}
        <div className="video-feature-hero-actions">
          {(isEditing || f.Link?.value?.href) && f.Link && (
            <Link field={f.Link} className="button button-main video-feature-button" />
          )}
          {href && !isEditing && f.Poster?.value?.src && (
            <button type="button" className="video-feature-play" aria-label="Play video" onClick={() => setOpen(true)}>
              <svg viewBox="0 0 64 64" aria-hidden="true">
                <circle cx="32" cy="32" r="32" />
                <path d="M26 20 46 32 26 44Z" />
              </svg>
            </button>
          )}
          {isEditing && f.Video && (
            <span className="video-feature-edit-link">
              <Link field={f.Video}>Video link</Link>
            </span>
          )}
        </div>
      </div>
      {open && href && (
        <div className="video-feature-modal" role="dialog" aria-modal="true" onClick={() => setOpen(false)}>
          <div className="video-feature-modal-inner ratio ratio-16x9" onClick={(e) => e.stopPropagation()}>
            <iframe
              src={href}
              title={f.Title?.value || 'Video'}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
          <button type="button" className="video-feature-modal-close" aria-label="Close" onClick={() => setOpen(false)}>
            Ã—
          </button>
        </div>
      )}
    </section>
  );
};
