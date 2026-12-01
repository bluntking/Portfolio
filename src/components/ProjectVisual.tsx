import { useEffect, useState } from 'react';
import type { Project } from '../types';
import { resolveMediaUrl } from '../utils/media';

interface ProjectVisualProps {
  project: Project;
}

const FRAME_LABELS: Record<
  NonNullable<Project['coverMedia']['frame']>,
  string
> = {
  document: 'Document dossier',
  phone: 'Mobile interface',
  browser: 'Web application',
  none: 'Case preview',
};

export function ProjectVisual({ project }: ProjectVisualProps) {
  const [mediaFailed, setMediaFailed] = useState(false);

  useEffect(() => {
    setMediaFailed(false);
  }, [project.slug, project.coverMedia.src, project.coverMedia.type]);

  const frame = project.coverMedia.frame ?? 'none';

  const showMedia =
    !mediaFailed &&
    project.coverMedia.type !== 'none' &&
    project.coverMedia.src.trim() !== '';

  if (showMedia) {
    const mediaElement =
      project.coverMedia.type === 'video' ? (
        <video
          className="stage-media"
          src={resolveMediaUrl(project.coverMedia.src)}
          poster={
            project.coverMedia.poster
              ? resolveMediaUrl(project.coverMedia.poster)
              : undefined
          }
          autoPlay
          loop
          muted
          playsInline
          onError={() => setMediaFailed(true)}
        />
      ) : (
        <img
          className="stage-media"
          src={resolveMediaUrl(project.coverMedia.src)}
          alt={`${project.title} preview`}
          loading="lazy"
          onError={() => setMediaFailed(true)}
        />
      );

    return (
      <div
        className={`stage-media-frame stage-media-frame--${frame}`}
        data-frame={frame}
      >
        {frame === 'phone' ? (
          <div className="phone-bezel">{mediaElement}</div>
        ) : frame === 'browser' ? (
          <div className="browser-frame">
            <div className="browser-frame-bar" aria-hidden="true">
              <span className="browser-frame-pill" />
            </div>
            {mediaElement}
          </div>
        ) : frame === 'document' ? (
          <div className="document-frame">{mediaElement}</div>
        ) : (
          mediaElement
        )}
      </div>
    );
  }

  return (
    <div className="fallback-plate" data-frame={frame}>
      <div className="fallback-plate-top">
        <span className="mono fallback-plate-index">{project.index}</span>
        <span>{project.track}</span>
        <span className="mono">{project.year}</span>
      </div>

      <div className="fallback-plate-bay">
        <div className="fallback-plate-grid" aria-hidden="true">
          <span className="fallback-grid-col" />
          <span className="fallback-grid-col" />
          <span className="fallback-grid-col" />
          <span className="fallback-crosshair fallback-crosshair--tl" />
          <span className="fallback-crosshair fallback-crosshair--tr" />
          <span className="fallback-crosshair fallback-crosshair--bl" />
          <span className="fallback-crosshair fallback-crosshair--br" />
        </div>

        <div className="fallback-plate-main">
          <span className="mono fallback-plate-kicker">
            {FRAME_LABELS[frame]}
          </span>
          <p className="fallback-plate-title">{project.title}</p>
          <p className="fallback-plate-summary">{project.summary}</p>
        </div>
      </div>
    </div>
  );
}
