'use client';

import { FormEvent, JSX, useState } from 'react';
import {
  Field,
  ImageField,
  Link,
  LinkField,
  NextImage,
  RichText,
  RichTextField,
  Text,
  useSitecore,
} from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';

interface VideoSplitFields {
  Title?: Field<string>;
  Text?: RichTextField;
  Link?: LinkField;
  Video?: LinkField;
  Poster?: ImageField;
  Image?: ImageField;
  LookupUrl?: LinkField;
}

export type VideoSplitProps = ComponentProps & { fields: VideoSplitFields };

type Side = 'left' | 'right';

// Turns a watch URL into the player's embed URL (YouTube / Vimeo); other URLs play in a <video> element.
function embedUrl(href: string, autoplay = true): { kind: 'iframe' | 'video'; src: string } {
  const ap = autoplay ? '1' : '0';
  const yt = href.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/i);
  if (yt) return { kind: 'iframe', src: `https://www.youtube.com/embed/${yt[1]}?autoplay=${ap}&rel=0` };
  const vimeo = href.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vimeo) return { kind: 'iframe', src: `https://player.vimeo.com/video/${vimeo[1]}?autoplay=${ap}` };
  return { kind: 'video', src: href };
}

const PlayButton = () => (
  <svg viewBox="0 0 68 48" width="68" height="48" aria-hidden="true">
    <path d="M66.5 7.7a8.5 8.5 0 0 0-6-6C55.2.3 34 .3 34 .3s-21.2 0-26.5 1.4a8.5 8.5 0 0 0-6 6C.1 13 .1 24 .1 24s0 11 1.4 16.3a8.5 8.5 0 0 0 6 6C12.8 47.7 34 47.7 34 47.7s21.2 0 26.5-1.4a8.5 8.5 0 0 0 6-6C67.9 35 67.9 24 67.9 24s0-11-1.4-16.3Z" fill="currentColor" />
    <path d="m27 34 18-10-18-10z" fill="#fff" />
  </svg>
);

const Lookup = ({ action }: { action: string }) => {
  const [mode, setMode] = useState<'serial' | 'kit'>('serial');
  const label = mode === 'serial' ? 'Serial Number' : 'Kit Number';
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = new FormData(e.currentTarget).get('q')?.toString().trim();
    if (!q || !action) return;
    const url = new URL(action, window.location.href);
    url.searchParams.set(mode === 'serial' ? 'serial' : 'kit', q);
    window.open(url.toString(), '_blank', 'noopener');
  };
  return (
    <div className="video-split__lookup">
      <div className="video-split__tabs" role="tablist">
        <button type="button" role="tab" aria-selected={mode === 'serial'} className={mode === 'serial' ? 'active' : ''} onClick={() => setMode('serial')}>
          Serial Number
        </button>
        <button type="button" role="tab" aria-selected={mode === 'kit'} className={mode === 'kit' ? 'active' : ''} onClick={() => setMode('kit')}>
          Kit Number
        </button>
      </div>
      <form className="video-split__lookup-panel" onSubmit={submit}>
        <h3>Search by {label}</h3>
        <input name="q" type="search" placeholder={`Search by ${label}`} aria-label={`Search by ${label}`} />
        <button type="submit">Submit</button>
      </form>
    </div>
  );
};

const VideoSplitView = ({ props, side, variantClass, titleAsHeading = true }: { props: VideoSplitProps; side: Side; variantClass: string; titleAsHeading?: boolean }): JSX.Element | null => {
  const { page } = useSitecore();
  const isEditing = !!page?.mode?.isEditing;
  const [playing, setPlaying] = useState(false);
  const f = props.fields;
  const styles = props.params?.styles || '';
  const id = props.params?.RenderingIdentifier;

  if (!f) {
    return isEditing ? (
      <div className={`component video-split ${styles}`}>
        <div className="component-content">Video Split: choose a datasource</div>
      </div>
    ) : null;
  }

  const href = f.Video?.value?.href || '';
  const player = href ? embedUrl(href) : null;
  const hasImage = !!f.Image?.value?.src;
  const lookupAction = f.LookupUrl?.value?.href || '';
  // No poster: show the player itself (YouTube / Vimeo draw their own thumbnail and play button).
  const inline = !!player && !f.Poster?.value?.src && !isEditing;
  const still = inline ? embedUrl(href, false) : null;

  const media = (
    <div className="video-split__media">
      {inline && still ? (
        still.kind === 'iframe' ? (
          <iframe src={still.src} title={f.Title?.value || 'Video'} allow="encrypted-media; picture-in-picture" allowFullScreen />
        ) : (
          <video src={still.src} controls preload="metadata" />
        )
      ) : playing && player && !isEditing ? (
        player.kind === 'iframe' ? (
          <iframe src={player.src} title={f.Title?.value || 'Video'} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
        ) : (
          <video src={player.src} controls autoPlay />
        )
      ) : (
        <button type="button" className="video-split__poster" onClick={() => setPlaying(true)} aria-label="Play video" disabled={!player && !isEditing}>
          <NextImage field={f.Poster} width={1280} height={720} />
          {player && (
            <span className="video-split__play">
              <PlayButton />
            </span>
          )}
        </button>
      )}
      {isEditing && (
        <div className="video-split__video-link">
          Video: <Link field={f.Video as LinkField} />
        </div>
      )}
    </div>
  );

  const content = (
    <div className={`video-split__content ${hasImage || isEditing ? 'has-image' : ''}`}>
      {(hasImage || isEditing) && (
        <div className="video-split__image">
          <NextImage field={f.Image} width={512} height={960} />
        </div>
      )}
      <div className="video-split__text">
        <Text field={f.Title} tag={titleAsHeading ? 'h2' : 'div'} className="video-split__title" />
        <RichText field={f.Text} className="video-split__body" />
        {(f.Link?.value?.href || isEditing) && <Link field={f.Link as LinkField} className="video-split__link" />}
      </div>
    </div>
  );

  return (
    <section className={`component video-split video-split--${side} ${variantClass} ${styles}`} id={id || undefined}>
      <div className="container">
        <div className="video-split__row">
          {side === 'left' ? (
            <>
              {media}
              {content}
            </>
          ) : (
            <>
              {content}
              {media}
            </>
          )}
        </div>
        {(lookupAction || isEditing) && (
          <>
            {isEditing && (
              <div className="video-split__video-link">
                Lookup URL: <Link field={f.LookupUrl as LinkField} />
              </div>
            )}
            {lookupAction && <Lookup action={lookupAction} />}
          </>
        )}
      </div>
    </section>
  );
};

export const Default = (props: VideoSplitProps): JSX.Element | null => (
  <VideoSplitView props={props} side="left" variantClass="" />
);

export const VikingPump = (props: VideoSplitProps): JSX.Element | null => (
  <VideoSplitView props={props} side="left" variantClass="video-split--viking-pump" />
);

export const VikingPumpVideoLeft = (props: VideoSplitProps): JSX.Element | null => (
  <VideoSplitView props={props} side="left" variantClass="video-split--viking-pump" titleAsHeading={false} />
);

export const VikingPumpVideoRight = (props: VideoSplitProps): JSX.Element | null => (
  <VideoSplitView props={props} side="right" variantClass="video-split--viking-pump" />
);
