import { useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { DriveKindIcon } from '../components/DriveKindIcon';
import { driveFiles } from '../data/drive';
import projectsData from '../data/projects.json';
import type { Project } from '../types';
import { ProjectVisual } from '../components/ProjectVisual';
import { formatFileKindLabel, formatFileSize } from '../utils/format';

interface WorkProps {
  onNavigate: (hash: string) => void;
}

const projects = projectsData as Project[];

export function Work({ onNavigate }: WorkProps) {
  const [selectedTrack, setSelectedTrack] = useState<string>('All');
  const [activeSlug, setActiveSlug] = useState<string>(
    projects[0]?.slug ?? ''
  );
  const rowRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  const tracks = useMemo(() => {
    const unique = Array.from(new Set(projects.map((p) => p.track)));
    return ['All', ...unique];
  }, []);

  const visibleProjects = useMemo(() => {
    if (selectedTrack === 'All') {
      return projects;
    }
    return projects.filter((p) => p.track === selectedTrack);
  }, [selectedTrack]);

  const activeProject =
    visibleProjects.find((p) => p.slug === activeSlug) ?? visibleProjects[0];

  const activeFiles = activeProject
    ? (driveFiles[activeProject.slug] ?? [])
    : [];
  const previewFiles = activeFiles.slice(0, 3);
  const remainingFilesCount = Math.max(0, activeFiles.length - 3);

  const quickLinks = activeProject
    ? [
        activeProject.links.github.trim()
          ? { label: 'GitHub', url: activeProject.links.github.trim() }
          : null,
        activeProject.links.live.trim()
          ? { label: 'Live', url: activeProject.links.live.trim() }
          : null,
        activeProject.links.apk.trim()
          ? { label: 'APK', url: activeProject.links.apk.trim() }
          : null,
      ].filter((item): item is { label: string; url: string } => item !== null)
    : [];

  const handleOpenProject = (
    event: React.MouseEvent<HTMLAnchorElement>,
    slug: string
  ) => {
    event.preventDefault();
    onNavigate(`#project/${slug}`);
  };

  const handleRowKeyDown = (
    event: React.KeyboardEvent<HTMLAnchorElement>,
    index: number
  ) => {
    if (visibleProjects.length === 0) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      const nextIndex =
        (index + delta + visibleProjects.length) % visibleProjects.length;
      const nextProject = visibleProjects[nextIndex];
      if (!nextProject) return;
      setActiveSlug(nextProject.slug);
      rowRefs.current[nextProject.slug]?.focus();
    }
  };

  return (
    <section className="work-layout" aria-label="Selected work">
      <div className="work-left">
        <h1 className="positioning-copy">
          Finance, strategy, and product work. PGDM at Great Lakes Chennai.
        </h1>

        {projects.length >= 4 && (
          <div
            className="track-filter"
            role="group"
            aria-label="Filter projects by track"
          >
            {tracks.map((track) => (
              <button
                key={track}
                type="button"
                className="filter-btn pressable"
                aria-pressed={selectedTrack === track}
                onClick={() => {
                  setSelectedTrack(track);
                  const nextList =
                    track === 'All'
                      ? projects
                      : projects.filter((p) => p.track === track);
                  if (
                    nextList.length > 0 &&
                    !nextList.some((p) => p.slug === activeSlug)
                  ) {
                    setActiveSlug(nextList[0].slug);
                  }
                }}
              >
                {track}
              </button>
            ))}
          </div>
        )}

        <ul className="project-list">
          {visibleProjects.map((project, index) => {
            const isActive = activeProject?.slug === project.slug;
            return (
              <li
                key={project.slug}
                className="project-row"
                data-active={isActive}
              >
                <a
                  ref={(el) => {
                    rowRefs.current[project.slug] = el;
                  }}
                  href={`#project/${project.slug}`}
                  className="project-row-link"
                  onMouseEnter={() => setActiveSlug(project.slug)}
                  onFocus={() => setActiveSlug(project.slug)}
                  onKeyDown={(e) => handleRowKeyDown(e, index)}
                  onClick={(e) => handleOpenProject(e, project.slug)}
                >
                  <div className="mobile-preview-wrap" aria-hidden="true">
                    <ProjectVisual project={project} />
                  </div>

                  <div className="mobile-row-grid">
                    <span className="project-index">{project.index}</span>

                    <div className="project-row-body">
                      <div className="project-row-header">
                        <h2 className="project-title">{project.title}</h2>
                        <span className="project-meta">
                          <span>{project.track}</span>
                          <span className="project-meta-sep" aria-hidden="true">
                            ·
                          </span>
                          <span className="mono">{project.year}</span>
                        </span>
                      </div>
                      <p className="project-summary">{project.summary}</p>
                    </div>

                    <span className="project-row-arrow" aria-hidden="true">
                      <ArrowRight size={18} strokeWidth={1.5} />
                    </span>
                  </div>
                </a>
              </li>
            );
          })}
        </ul>
      </div>

      {activeProject && (
        <aside className="work-stage-col" aria-label="Project preview">
          <a
            href={`#project/${activeProject.slug}`}
            className="stage-frame-link pressable"
            onClick={(e) => handleOpenProject(e, activeProject.slug)}
            aria-label={`Open ${activeProject.title} dossier`}
          >
            <div className="stage-viewport">
              <div key={activeProject.slug} className="stage-layer">
                <ProjectVisual project={activeProject} />
              </div>
            </div>
          </a>

          <div
            key={activeProject.slug}
            className="quick-dossier"
            aria-label="Quick dossier"
          >
            <div className="quick-dossier-band quick-dossier-problem">
              <p className="quick-dossier-problem-text">
                {activeProject.problem}
              </p>
            </div>

            {activeProject.outcomes.length > 0 && (
              <div className="quick-dossier-band quick-dossier-outcomes">
                {activeProject.outcomes.slice(0, 3).map((outcome) => (
                  <div key={outcome.label} className="quick-dossier-metric">
                    <span className="quick-dossier-label">{outcome.label}</span>
                    <span className="mono quick-dossier-value">
                      {outcome.value}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="quick-dossier-band quick-dossier-drive-band">
              {activeFiles.length === 0 ? (
                <p className="mono quick-dossier-drive-empty">
                  Drive folder ready · Files appear here after sync
                </p>
              ) : (
                <>
                  <ul
                    className="quick-dossier-drive-list"
                    aria-label="Synced Drive files preview"
                  >
                    {previewFiles.map((file) => {
                      const sizeText = formatFileSize(file.sizeBytes);
                      return (
                        <li key={file.id} className="quick-dossier-drive-item">
                          <DriveKindIcon
                            kind={file.kind}
                            size={15}
                            className="quick-dossier-drive-icon"
                          />
                          <span className="quick-dossier-drive-name">
                            {file.name}
                          </span>
                          <span className="mono quick-dossier-drive-meta">
                            {sizeText || formatFileKindLabel(file.kind)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  {remainingFilesCount > 0 && (
                    <span className="mono quick-dossier-drive-more">
                      +{remainingFilesCount} more
                    </span>
                  )}
                </>
              )}
            </div>

            <div className="quick-dossier-band quick-dossier-actions-band">
              <span className="quick-dossier-tools">
                {activeProject.tools.join(' · ')}
              </span>

              <div className="quick-dossier-actions">
                {quickLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="quick-dossier-ext pressable"
                  >
                    <span>{link.label}</span>
                    <ArrowUpRight
                      size={15}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </a>
                ))}

                <a
                  href={`#project/${activeProject.slug}`}
                  className="stage-dossier-link pressable"
                  onClick={(e) => handleOpenProject(e, activeProject.slug)}
                >
                  <span>Open full dossier</span>
                  <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </aside>
      )}
    </section>
  );
}
