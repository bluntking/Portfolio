import { useEffect, useMemo, useRef, useState } from 'react';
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

const updatePointerOrigin = (
  el: HTMLAnchorElement,
  clientX: number,
  clientY: number
) => {
  const rect = el.getBoundingClientRect();
  const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
  const y = Math.max(0, Math.min(rect.height, clientY - rect.top));
  const maxRadius =
    Math.ceil(
      Math.hypot(
        Math.max(x, rect.width - x),
        Math.max(y, rect.height - y)
      )
    ) + 2;
  el.style.setProperty('--enter-x', `${Math.round(x)}px`);
  el.style.setProperty('--enter-y', `${Math.round(y)}px`);
  el.style.setProperty('--fill-radius', `${maxRadius}px`);
};

export function Work({ onNavigate }: WorkProps) {
  const [selectedTrack, setSelectedTrack] = useState<string>('All');
  const [activeSlug, setActiveSlug] = useState<string>(
    projects[0]?.slug ?? ''
  );
  const [revealedSlugs, setRevealedSlugs] = useState<Record<string, boolean>>(
    () => (projects[0] ? { [projects[0].slug]: true } : {})
  );
  const rowRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const itemRefs = useRef<Record<string, HTMLLIElement | null>>({});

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

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') {
      return;
    }

    const mobileMq = window.matchMedia('(max-width: 919px)');

    const revealObserver = new IntersectionObserver(
      (entries) => {
        const newlyVisible: string[] = [];
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const slug = entry.target.getAttribute('data-slug');
            if (slug) {
              newlyVisible.push(slug);
            }
            revealObserver.unobserve(entry.target);
          }
        }
        if (newlyVisible.length > 0) {
          setRevealedSlugs((prev) => {
            const next = { ...prev };
            for (const slug of newlyVisible) {
              next[slug] = true;
            }
            return next;
          });
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    );

    let rafId = 0;
    const syncActiveOnScroll = () => {
      if (!mobileMq.matches || visibleProjects.length === 0) return;

      const scrollTop = window.scrollY;
      const viewportHeight = window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;

      if (scrollTop <= 16) {
        setActiveSlug(visibleProjects[0].slug);
        return;
      }

      if (scrollTop + viewportHeight >= docHeight - 24) {
        setActiveSlug(visibleProjects[visibleProjects.length - 1].slug);
        return;
      }

      const targetY = viewportHeight * 0.44;
      let closestSlug = visibleProjects[0].slug;
      let closestDist = Infinity;

      for (const project of visibleProjects) {
        const el = itemRefs.current[project.slug];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const centerY = rect.top + rect.height / 2;
        const dist = Math.abs(centerY - targetY);
        if (dist < closestDist) {
          closestDist = dist;
          closestSlug = project.slug;
        }
      }

      setActiveSlug(closestSlug);
    };

    const handleScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        syncActiveOnScroll();
      });
    };

    for (const project of visibleProjects) {
      const el = itemRefs.current[project.slug];
      if (el) {
        revealObserver.observe(el);
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true });
    syncActiveOnScroll();

    return () => {
      revealObserver.disconnect();
      window.removeEventListener('scroll', handleScroll);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [visibleProjects]);

  const activeProject =
    visibleProjects.find((p) => p.slug === activeSlug) ?? visibleProjects[0];

  useEffect(() => {
    if (activeProject?.accent) {
      document.documentElement.style.setProperty(
        '--active-accent',
        activeProject.accent
      );
    }
  }, [activeProject?.accent]);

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
            const isRevealed = Boolean(revealedSlugs[project.slug]);
            return (
              <li
                key={project.slug}
                ref={(el) => {
                  itemRefs.current[project.slug] = el;
                }}
                data-slug={project.slug}
                className="project-row"
                data-active={isActive}
                data-revealed={isRevealed}
                style={
                  {
                    '--project-accent': project.accent,
                    '--project-accent-ink': project.accentInk,
                  } as React.CSSProperties
                }
              >
                <a
                  ref={(el) => {
                    rowRefs.current[project.slug] = el;
                  }}
                  href={`#project/${project.slug}`}
                  className="project-row-link pressable"
                  onPointerEnter={(e) => {
                    updatePointerOrigin(e.currentTarget, e.clientX, e.clientY);
                    setActiveSlug(project.slug);
                  }}
                  onPointerLeave={(e) =>
                    updatePointerOrigin(e.currentTarget, e.clientX, e.clientY)
                  }
                  onFocus={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    updatePointerOrigin(
                      e.currentTarget,
                      rect.left,
                      rect.top + rect.height / 2
                    );
                    setActiveSlug(project.slug);
                  }}
                  onKeyDown={(e) => handleRowKeyDown(e, index)}
                  onClick={(e) => handleOpenProject(e, project.slug)}
                >
                  <div className="mobile-preview-wrap" aria-hidden="true">
                    <ProjectVisual project={project} />
                  </div>

                  <span className="project-row-fill" aria-hidden="true" />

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
