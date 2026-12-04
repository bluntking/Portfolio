import type { CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import { driveFiles } from '../data/drive';
import projectsData from '../data/projects.json';
import type { Project, Theme } from '../types';
import { getProjectColors } from '../utils/format';

export interface WorkProps {
  openSlug: string | null;
  onOpenProject: (slug: string) => void;
  theme: Theme;
}

const projects = projectsData as Project[];

function setPointerOrigin(
  el: HTMLButtonElement,
  clientX: number,
  clientY: number
) {
  const rect = el.getBoundingClientRect();
  const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
  const y = Math.max(0, Math.min(rect.height, clientY - rect.top));
  const r =
    Math.ceil(
      Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y))
    ) + 2;
  el.style.setProperty('--enter-x', `${Math.round(x)}px`);
  el.style.setProperty('--enter-y', `${Math.round(y)}px`);
  el.style.setProperty('--fill-radius', `${r}px`);
}

export function Work({ openSlug, onOpenProject, theme }: WorkProps) {
  return (
    <ul className="kinetic-list" id="kinetic-list">
      {projects.map((project) => {
        const isSelected = project.slug === openSlug;
        const files = driveFiles[project.slug] ?? [];
        const { bg, accent } = getProjectColors(project, theme);

        return (
          <li
            key={project.slug}
            className="kinetic-row depth-node"
            data-slug={project.slug}
            data-selected={String(isSelected)}
            style={
              {
                '--project-bg': bg,
                '--project-accent': accent,
              } as CSSProperties
            }
          >
            <button
              type="button"
              className="kinetic-row-btn"
              data-slug={project.slug}
              aria-expanded={isSelected}
              onPointerEnter={(e) =>
                setPointerOrigin(e.currentTarget, e.clientX, e.clientY)
              }
              onPointerLeave={(e) =>
                setPointerOrigin(e.currentTarget, e.clientX, e.clientY)
              }
              onFocus={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setPointerOrigin(
                  e.currentTarget,
                  rect.left,
                  rect.top + rect.height / 2
                );
              }}
              onClick={() => onOpenProject(project.slug)}
            >
              <span className="kinetic-fill" aria-hidden="true" />
              <span className="k-index">{project.index}</span>
              <div className="k-main">
                <h3 className="k-title">{project.title}</h3>
                <span className="k-track-inline">
                  [ {project.index} · {project.track} ]
                </span>
                <p className="k-summary">{project.summary}</p>
              </div>
              <div className="k-meta">
                <span>[ {project.track} ]</span>
                <span className="k-meta-val">
                  {project.outcomes[0]?.value}
                </span>
                <span>
                  {files.length} {files.length === 1 ? 'Drive file' : 'Drive files'}
                </span>
              </div>
              <span className="k-arrow" aria-hidden="true">
                <ArrowRight size={18} strokeWidth={1.5} />
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
