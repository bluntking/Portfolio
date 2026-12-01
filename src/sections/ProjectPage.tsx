import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  ExternalLink,
  FolderOpen,
} from 'lucide-react';
import { DriveKindIcon } from '../components/DriveKindIcon';
import { driveFiles } from '../data/drive';
import projectsData from '../data/projects.json';
import type { DriveFile, Project } from '../types';
import {
  formatFileKindLabel,
  formatFileSize,
  isPlaceholderId,
} from '../utils/format';

interface ProjectPageProps {
  slug: string;
  onNavigate: (hash: string) => void;
}

const projects = projectsData as Project[];

export function ProjectPage({ slug, onNavigate }: ProjectPageProps) {
  const project = projects.find((p) => p.slug === slug);
  const files: DriveFile[] = project ? (driveFiles[project.slug] ?? []) : [];

  const [selectedFileId, setSelectedFileId] = useState<string>(
    files[0]?.id ?? ''
  );
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [iframeTimedOut, setIframeTimedOut] = useState(false);

  useEffect(() => {
    document.documentElement.style.setProperty(
      '--active-accent',
      project ? project.accent : '#ff6b2c'
    );
  }, [project]);

  useEffect(() => {
    setSelectedFileId(files[0]?.id ?? '');
    setIframeLoaded(false);
    setIframeTimedOut(false);
  }, [slug, files]);

  const activeFile = files.find((f) => f.id === selectedFileId) ?? files[0];
  const activeFileId = activeFile?.id ?? '';

  useEffect(() => {
    if (!activeFileId || iframeLoaded) {
      return;
    }
    const timerId = window.setTimeout(() => {
      setIframeTimedOut(true);
    }, 6000);
    return () => window.clearTimeout(timerId);
  }, [activeFileId, iframeLoaded]);

  if (!project) {
    return (
      <section className="project-page">
        <div className="project-topbar">
          <a
            href="#work"
            className="back-link pressable"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('#work');
            }}
          >
            <ArrowLeft size={16} strokeWidth={1.5} aria-hidden="true" />
            <span>All work</span>
          </a>
        </div>
        <div className="project-hero">
          <h1 className="project-hero-title">Project not found</h1>
          <p className="project-hero-thesis">
            The requested project dossier does not exist in the current index.
          </p>
        </div>
      </section>
    );
  }

  const hasRealFolder = !isPlaceholderId(project.driveFolderId);
  const driveFolderUrl = hasRealFolder
    ? `https://drive.google.com/drive/folders/${project.driveFolderId}`
    : '';

  const totalCount = String(projects.length).padStart(2, '0');

  const externalActions = [
    project.links.github
      ? { label: 'GitHub repository', url: project.links.github }
      : null,
    project.links.live
      ? { label: 'Live demo', url: project.links.live }
      : null,
    project.links.apk
      ? { label: 'Download APK', url: project.links.apk }
      : null,
    driveFolderUrl
      ? { label: 'Open Drive folder', url: driveFolderUrl }
      : null,
  ].filter((item): item is { label: string; url: string } => item !== null);

  return (
    <article className="project-page">
      <div className="project-topbar">
        <a
          href="#work"
          className="back-link pressable"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('#work');
          }}
        >
          <ArrowLeft size={16} strokeWidth={1.5} aria-hidden="true" />
          <span>All work</span>
        </a>

        <div className="project-topbar-meta">
          <span className="mono">
            <span className="project-page-index">{project.index}</span> /{' '}
            {totalCount}
          </span>
          <span aria-hidden="true">·</span>
          <span>{project.track}</span>
          <span aria-hidden="true">·</span>
          <span className="mono">{project.year}</span>
        </div>
      </div>

      <header className="project-hero">
        <h1 className="project-hero-title">{project.title}</h1>
        <p className="project-hero-thesis">{project.summary}</p>
      </header>

      <section className="brief-grid" aria-label="Executive brief">
        <div className="brief-col">
          <h2 className="brief-label">Problem</h2>
          <p className="brief-text">{project.problem}</p>
        </div>

        <div className="brief-col">
          <h2 className="brief-label">Approach</h2>
          <p className="brief-text">{project.approach}</p>
        </div>

        <div className="brief-col">
          <h2 className="brief-label">Outcome</h2>
          <ul className="outcome-list">
            {project.outcomes.map((outcome) => (
              <li key={outcome.label} className="outcome-item">
                <span className="outcome-label">{outcome.label}</span>
                <span className="outcome-value">{outcome.value}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="project-actions-bar">
        <div className="tools-list" aria-label="Tools and stack">
          {project.tools.map((tool) => (
            <span key={tool} className="tool-chip">
              {tool}
            </span>
          ))}
        </div>

        {externalActions.length > 0 && (
          <div className="external-links">
            {externalActions.map((action, idx) => (
              <a
                key={action.label}
                href={action.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`action-link pressable${idx === 0 ? ' action-link--primary' : ''}`}
              >
                <span>{action.label}</span>
                <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden="true" />
              </a>
            ))}
          </div>
        )}
      </div>

      <section className="drive-section" aria-label="Project artifacts">
        <div className="drive-section-header">
          <h2 className="drive-section-title">Project artifacts</h2>
          <span className="drive-count mono">
            {files.length} {files.length === 1 ? 'file' : 'files'}
          </span>
        </div>

        {!hasRealFolder || files.length === 0 || !activeFile ? (
          <div className="drive-empty">
            <FolderOpen size={20} strokeWidth={1.5} aria-hidden="true" />
            <p>Files will appear here once linked to Google Drive.</p>
          </div>
        ) : (
          <>
            <div className="drive-viewer-shell">
              <div className="drive-toolbar">
                <div className="drive-toolbar-left">
                  <DriveKindIcon kind={activeFile.kind} />
                  <span className="drive-filename">{activeFile.name}</span>
                  <span className="drive-type-badge">
                    {formatFileKindLabel(activeFile.kind)}
                  </span>
                </div>

                <a
                  href={`https://drive.google.com/file/d/${activeFile.id}/view`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="drive-open-btn pressable"
                >
                  <span>Open in Drive</span>
                  <ExternalLink size={15} strokeWidth={1.5} aria-hidden="true" />
                </a>
              </div>

              {iframeTimedOut && !iframeLoaded && (
                <div
                  role="status"
                  style={{
                    padding: '10px 16px',
                    borderBottom: '1px solid var(--border)',
                    backgroundColor: 'var(--surface-elevated)',
                    color: 'var(--ink-muted)',
                    fontSize: '13.5px',
                  }}
                >
                  Preview is taking longer than expected. If it remains blank, use Open in Drive above.
                </div>
              )}

              <div className="drive-stage">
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
                  allow="autoplay"
                  onLoad={() => {
                    setIframeLoaded(true);
                    setIframeTimedOut(false);
                  }}
                />
              </div>
            </div>

            <ul className="drive-file-list" aria-label="Synced Drive files">
              {files.map((file) => {
                const isSelected = file.id === activeFile.id;
                const sizeText = formatFileSize(file.sizeBytes);
                return (
                  <li key={file.id} className="drive-file-item">
                    <button
                      type="button"
                      className="drive-file-btn pressable"
                      aria-current={isSelected ? 'true' : undefined}
                      onClick={() => {
                        if (file.id !== activeFile.id) {
                          setIframeLoaded(false);
                          setIframeTimedOut(false);
                          setSelectedFileId(file.id);
                        }
                      }}
                    >
                      <DriveKindIcon kind={file.kind} />
                      <span className="drive-file-name">{file.name}</span>
                      <span className="drive-file-size">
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
    </article>
  );
}
