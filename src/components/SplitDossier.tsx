import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { ArrowUpRight, FolderOpen } from 'lucide-react';
import { DriveKindIcon } from './DriveKindIcon';
import { driveFiles } from '../data/drive';
import projectsData from '../data/projects.json';
import type { DriveFile, Project, Theme } from '../types';
import {
  formatFileKindLabel,
  formatFileSize,
  getProjectColors,
  isPlaceholderId,
} from '../utils/format';

export interface SplitDossierProps {
  openSlug: string | null;
  onClose: () => void;
  theme: Theme;
}

type SlotIndex = 0 | 1;
type WipePhase = 'idle' | 'active' | 'wiping';

const WIPE_DURATION_MS = 580;
const IFRAME_TIMEOUT_MS = 6000;
const projects = projectsData as Project[];

function findProject(slug: string | null): Project | null {
  if (!slug) return null;
  return projects.find((project) => project.slug === slug) ?? null;
}

interface DossierLayerContentProps {
  project: Project;
  onClose: () => void;
}

function DossierLayerContent({ project, onClose }: DossierLayerContentProps) {
  const files: DriveFile[] = useMemo(
    () => driveFiles[project.slug] ?? [],
    [project.slug]
  );
  const [selectedFileId, setSelectedFileId] = useState<string>(
    files[0]?.id ?? ''
  );
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [iframeTimedOut, setIframeTimedOut] = useState(false);

  useEffect(() => {
    setSelectedFileId(files[0]?.id ?? '');
    setIframeLoaded(false);
    setIframeTimedOut(false);
  }, [project.slug, files]);

  const activeFile = files.find((f) => f.id === selectedFileId) ?? files[0];
  const activeFileId = activeFile?.id ?? '';

  useEffect(() => {
    if (!activeFileId || iframeLoaded) {
      return;
    }
    const timerId = window.setTimeout(() => {
      setIframeTimedOut(true);
    }, IFRAME_TIMEOUT_MS);
    return () => window.clearTimeout(timerId);
  }, [activeFileId, iframeLoaded]);

  const hasRealFolder = !isPlaceholderId(project.driveFolderId);
  const driveFolderUrl = hasRealFolder
    ? `https://drive.google.com/drive/folders/${project.driveFolderId}`
    : '';

  const externalActions = [
    project.links.github.trim()
      ? { label: 'GitHub repository', url: project.links.github.trim() }
      : null,
    project.links.live.trim()
      ? { label: 'Live website', url: project.links.live.trim() }
      : null,
    project.links.apk.trim()
      ? { label: 'Download APK', url: project.links.apk.trim() }
      : null,
    driveFolderUrl
      ? { label: 'Open Drive folder', url: driveFolderUrl }
      : null,
  ].filter((item): item is { label: string; url: string } => item !== null);

  return (
    <div className="split-inner">
      <div className="split-topbar">
        <span className="split-kicker">
          [ {project.index} / {project.track} · {project.year} ]
        </span>
        <button
          type="button"
          className="split-close-btn"
          onClick={onClose}
          aria-label="Close project dossier"
        >
          Close ✕
        </button>
      </div>

      <header className="split-hero">
        <h2 className="split-title">{project.title}</h2>
        <p className="split-summary">{project.summary}</p>
      </header>

      <section className="split-brief" aria-label="Executive brief">
        <div className="split-brief-col">
          <h3>[ Problem ]</h3>
          <p>{project.problem}</p>
        </div>

        <div className="split-brief-col">
          <h3>[ Approach ]</h3>
          <p>{project.approach}</p>
        </div>

        <div className="split-brief-col">
          <h3>[ Outcomes ]</h3>
          {project.outcomes.map((outcome) => (
            <div key={outcome.label} className="split-outcome-row">
              <span>{outcome.label}</span>
              <span className="split-outcome-val">{outcome.value}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="split-tools" aria-label="Tools and stack">
        {project.tools.map((tool) => (
          <span key={tool} className="split-tool-chip">
            {tool}
          </span>
        ))}
      </div>

      {externalActions.length > 0 && (
        <div className="split-actions">
          {externalActions.map((action, idx) => (
            <a
              key={action.label}
              href={action.url}
              target="_blank"
              rel="noopener noreferrer"
              className={
                idx === 0
                  ? 'split-ext-link split-ext-link--primary'
                  : 'split-ext-link'
              }
            >
              <span>{action.label}</span>
              <ArrowUpRight size={15} strokeWidth={1.5} aria-hidden="true" />
            </a>
          ))}
        </div>
      )}

      <section className="drive-shell" aria-label="Google Drive artifacts">
        {!hasRealFolder || files.length === 0 || !activeFile ? (
          <div className="drive-empty">
            <FolderOpen size={20} strokeWidth={1.5} aria-hidden="true" />
            <p>Files will appear here once linked to Google Drive.</p>
          </div>
        ) : (
          <>
            <div className="drive-bar">
              <div className="drive-bar-left">
                <DriveKindIcon kind={activeFile.kind} size={16} />
                <span className="drive-bar-title">{activeFile.name}</span>
                <span className="drive-type-badge">
                  {formatFileKindLabel(activeFile.kind)}
                </span>
              </div>

              <a
                href={`https://drive.google.com/file/d/${activeFile.id}/view`}
                target="_blank"
                rel="noopener noreferrer"
                className="drive-open-pill"
              >
                Open in Drive ↗
              </a>
            </div>

            {iframeTimedOut && !iframeLoaded && (
              <div role="status" className="drive-timeout-banner">
                Preview is taking longer than expected. If it remains blank, use
                Open in Drive above.
              </div>
            )}

            <div
              className={
                activeFile.kind === 'video'
                  ? 'drive-stage drive-stage--video'
                  : 'drive-stage'
              }
            >
              {!iframeLoaded && !iframeTimedOut && (
                <div className="drive-skeleton" aria-live="polite">
                  Loading preview…
                </div>
              )}
              <iframe
                key={activeFile.id}
                className="drive-iframe"
                src={`https://drive.google.com/file/d/${activeFile.id}/preview`}
                title={activeFile.name}
                allow="autoplay; fullscreen"
                allowFullScreen
                onLoad={() => {
                  setIframeLoaded(true);
                  setIframeTimedOut(false);
                }}
              />
            </div>

            <ul className="drive-switcher" aria-label="Synced Drive files">
              {files.map((file) => {
                const isCurrent = file.id === activeFile.id;
                const sizeText = formatFileSize(file.sizeBytes);
                return (
                  <li key={file.id}>
                    <button
                      type="button"
                      className="drive-switcher-btn"
                      aria-current={isCurrent ? 'true' : undefined}
                      onClick={() => {
                        if (file.id !== activeFile.id) {
                          setIframeLoaded(false);
                          setIframeTimedOut(false);
                          setSelectedFileId(file.id);
                        }
                      }}
                    >
                      <span className="drive-switcher-left">
                        <DriveKindIcon kind={file.kind} size={15} />
                        <span>{file.name}</span>
                      </span>
                      <span className="mono drive-switcher-meta">
                        {sizeText || formatFileKindLabel(file.kind)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}

export function SplitDossier({ openSlug, onClose, theme }: SplitDossierProps) {
  const initialProject = findProject(openSlug);
  const [slots, setSlots] = useState<[Project | null, Project | null]>([
    initialProject,
    null,
  ]);
  const [baseSlot, setBaseSlot] = useState<SlotIndex>(0);
  const [wipePhase, setWipePhase] = useState<WipePhase>('idle');

  const slotRefs = useRef<[HTMLDivElement | null, HTMLDivElement | null]>([
    null,
    null,
  ]);
  const prevSlugRef = useRef<string | null>(initialProject?.slug ?? null);
  const themeRef = useRef<Theme>(theme);
  themeRef.current = theme;
  const isInitialMountRef = useRef(true);
  const pendingOpenRef = useRef(false);
  const wipeTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const openRafRef = useRef<number | null>(null);

  const lockActWorkTheme = (activeTheme: Theme) => {
    const bg = activeTheme === 'light' ? '#f4efe6' : '#14110f';
    const accent = activeTheme === 'light' ? '#b83614' : '#ff6b2c';
    document.documentElement.style.setProperty('--live-bg', bg);
    document.documentElement.style.setProperty('--live-accent', accent);
    const themeMeta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]'
    );
    if (themeMeta) {
      themeMeta.content = bg;
    }
  };

  const unlockActWorkTheme = () => {
    document.documentElement.style.removeProperty('--live-bg');
    document.documentElement.style.removeProperty('--live-accent');
    const themeMeta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]'
    );
    if (themeMeta) {
      themeMeta.content = themeRef.current === 'light' ? '#e8f1ec' : '#07241c';
    }
  };

  const clearTimers = () => {
    if (wipeTimerRef.current !== null) {
      window.clearTimeout(wipeTimerRef.current);
      wipeTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (openRafRef.current !== null) {
      window.cancelAnimationFrame(openRafRef.current);
      openRafRef.current = null;
    }
  };

  useLayoutEffect(() => {
    const nextProject = findProject(openSlug);
    const nextSlug = nextProject?.slug ?? null;

    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      if (nextProject) {
        lockActWorkTheme(themeRef.current);
        document.body.classList.remove('is-split-closing');
        document.body.classList.add('is-split-open');
      }
      prevSlugRef.current = nextSlug;
      return;
    }

    const prevSlug = prevSlugRef.current;
    if (prevSlug === nextSlug) {
      return;
    }
    prevSlugRef.current = nextSlug;

    clearTimers();
    pendingOpenRef.current = false;

    if (prevSlug === null && nextProject !== null) {
      // Fresh open: populate base slot and animate open on next frame after DOM commit
      lockActWorkTheme(themeRef.current);
      document.body.classList.remove('is-split-closing');
      pendingOpenRef.current = true;
      setWipePhase('idle');
      setSlots((prev) => {
        const next: [Project | null, Project | null] = [...prev] as [
          Project | null,
          Project | null,
        ];
        next[baseSlot] = nextProject;
        next[baseSlot === 0 ? 1 : 0] = null;
        return next;
      });
    } else if (prevSlug !== null && nextProject !== null) {
      // Switching projects while open: wipe incoming slot over base slot
      const incomingSlot: SlotIndex = baseSlot === 0 ? 1 : 0;
      setSlots((prev) => {
        const next: [Project | null, Project | null] = [...prev] as [
          Project | null,
          Project | null,
        ];
        next[incomingSlot] = nextProject;
        return next;
      });
      setWipePhase('active');
    } else if (prevSlug !== null && nextProject === null) {
      // Closing: restore full page layout immediately and re-anchor scroll while draining base layer
      setWipePhase('idle');
      setSlots((prev) => {
        const next: [Project | null, Project | null] = [...prev] as [
          Project | null,
          Project | null,
        ];
        next[baseSlot === 0 ? 1 : 0] = null;
        return next;
      });

      const listEl = document.getElementById('kinetic-list');
      const isDesktop = window.innerWidth >= 920;
      const listTopBefore =
        isDesktop && listEl ? listEl.getBoundingClientRect().top : null;

      document.body.classList.add('is-split-closing');
      document.body.classList.remove('is-split-open');
      unlockActWorkTheme();

      if (listTopBefore !== null && listEl) {
        const listTopAfter = listEl.getBoundingClientRect().top;
        window.scrollTo({
          top: Math.max(0, window.scrollY + (listTopAfter - listTopBefore)),
          behavior: 'instant',
        });
      }

      closeTimerRef.current = window.setTimeout(() => {
        closeTimerRef.current = null;
        document.body.classList.remove('is-split-closing');
        setSlots([null, null]);
      }, WIPE_DURATION_MS);
    }
  }, [openSlug, baseSlot]);

  useEffect(() => {
    const activeProject = slots[baseSlot];
    if (!pendingOpenRef.current || activeProject === null) {
      return;
    }
    pendingOpenRef.current = false;
    const baseEl = slotRefs.current[baseSlot];
    if (baseEl) {
      baseEl.scrollTop = 0;
      void baseEl.offsetWidth;
    }
    openRafRef.current = window.requestAnimationFrame(() => {
      openRafRef.current = null;
      document.body.classList.add('is-split-open');
    });
  }, [slots, baseSlot]);

  useEffect(() => {
    if (wipePhase !== 'active') {
      return;
    }
    const incomingSlot: SlotIndex = baseSlot === 0 ? 1 : 0;
    const incomingEl = slotRefs.current[incomingSlot];
    if (incomingEl) {
      incomingEl.scrollTop = 0;
      void incomingEl.offsetWidth;
    }
    const rafId = window.requestAnimationFrame(() => {
      setWipePhase('wiping');
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [wipePhase, baseSlot]);

  useEffect(() => {
    if (wipePhase !== 'wiping') {
      return;
    }
    const incomingSlot: SlotIndex = baseSlot === 0 ? 1 : 0;
    const oldBaseSlot = baseSlot;
    wipeTimerRef.current = window.setTimeout(() => {
      wipeTimerRef.current = null;
      setBaseSlot(incomingSlot);
      setWipePhase('idle');
      setSlots((prev) => {
        const next: [Project | null, Project | null] = [...prev] as [
          Project | null,
          Project | null,
        ];
        next[oldBaseSlot] = null;
        return next;
      });
    }, WIPE_DURATION_MS);

    return () => {
      if (wipeTimerRef.current !== null) {
        window.clearTimeout(wipeTimerRef.current);
        wipeTimerRef.current = null;
      }
    };
  }, [wipePhase, baseSlot]);

  useEffect(() => {
    if (!openSlug) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openSlug, onClose]);

  useEffect(() => {
    return () => {
      clearTimers();
      document.body.classList.remove('is-split-open', 'is-split-closing');
    };
  }, []);

  useEffect(() => {
    if (openSlug) {
      lockActWorkTheme(theme);
    }
  }, [theme, openSlug]);

  const isOpen = Boolean(findProject(openSlug));

  return (
    <aside
      className="split-panel"
      id="split-panel"
      aria-label="Expanded project dossier"
      aria-hidden={!isOpen}
    >
      {([0, 1] as const).map((slotIdx) => {
        const project = slots[slotIdx];
        const isBase = slotIdx === baseSlot;
        const colors = project ? getProjectColors(project, theme) : null;
        const layerClass = isBase
          ? 'split-layer split-layer--base'
          : `split-layer split-layer--incoming${
              wipePhase === 'active'
                ? ' is-active'
                : wipePhase === 'wiping'
                  ? ' is-active is-wiping'
                  : ''
            }`;

        return (
          <div
            key={slotIdx}
            ref={(el) => {
              slotRefs.current[slotIdx] = el;
            }}
            className={layerClass}
            aria-hidden={!isBase || undefined}
            style={
              colors
                ? ({
                    '--layer-bg': colors.bg,
                    '--layer-accent': colors.accent,
                  } as CSSProperties)
                : undefined
            }
          >
            {project && (
              <DossierLayerContent project={project} onClose={onClose} />
            )}
          </div>
        );
      })}
    </aside>
  );
}
