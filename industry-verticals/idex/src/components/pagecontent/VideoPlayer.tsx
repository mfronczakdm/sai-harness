'use client';

import { JSX, useRef, useState } from 'react';
import { Field, ImageField, LinkField, Text, Link, NextImage, useSitecore } from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';

// Simple component: a centred HTML5 video. Video is a General Link to the file, Poster an Image; the play button is drawn in code (R26).
interface Fields {
  Title: Field<string>;
  Video: LinkField;
  Poster: ImageField;
}

export type VideoPlayerProps = ComponentProps & {
  params: { [key: string]: string };
  fields: Fields;
};

const Player = ({ props, variant }: { props: VideoPlayerProps; variant: string }): JSX.Element | null => {
  const { page } = useSitecore();
  const isEditing = page.mode.isEditing;
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const id = props.params?.RenderingIdentifier;
  const sxaStyles = `${props.params?.styles || ''}`;
  const fields = props.fields;

  if (!fields) {
    return isEditing ? (
      <div className={`component video-player ${sxaStyles}`}>
        <div className="component-content">VideoPlayer: choose a datasource</div>
      </div>
    ) : null;
  }

  const src = fields.Video?.value?.href;
  const poster = fields.Poster?.value?.src;

  const play = () => {
    setPlaying(true);
    videoRef.current?.play();
  };

  return (
    <div className={`component video-player variant-${variant} ${sxaStyles}`} id={id ? id : undefined}>
      <div className="container">
        {(isEditing || fields.Title?.value) && (
          <h2 className="video-player-title">
            <Text field={fields.Title} />
          </h2>
        )}
        <div className="video-player-frame">
          {src && !isEditing ? (
            <>
              <video
                ref={videoRef}
                src={src}
                poster={poster}
                controls={playing}
                playsInline
                preload="metadata"
                onPlay={() => setPlaying(true)}
              />
              {!playing && (
                <button type="button" className="video-player-play" onClick={play} aria-label="Play video">
                  <svg viewBox="0 0 80 80" width="80" height="80" aria-hidden="true">
                    <circle cx="40" cy="40" r="38" fill="rgba(0,0,0,.55)" stroke="#fff" strokeWidth="3" />
                    <path d="M32 25v30l24-15z" fill="#fff" />
                  </svg>
                </button>
              )}
            </>
          ) : (
            <NextImage field={fields.Poster} width={1120} height={630} className="img-fluid" />
          )}
        </div>
        {isEditing && <Link field={fields.Video} className="video-player-edit-link" />}
      </div>
    </div>
  );
};

export const Default = (props: VideoPlayerProps): JSX.Element | null => <Player props={props} variant="default" />;

export const Idex = (props: VideoPlayerProps): JSX.Element | null => <Player props={props} variant="idex" />;
