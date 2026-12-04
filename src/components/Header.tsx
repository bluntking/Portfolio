import { ArrowUpRight } from 'lucide-react';
import { contactInfo, getResumeUrl } from '../data/contact';
import { isPlaceholderId } from '../utils/format';

export function Header() {
  const resumeUrl = getResumeUrl();

  const hasEmail = !isPlaceholderId(contactInfo.email);
  const hasLinkedin = !isPlaceholderId(contactInfo.linkedinUrl);
  const hasGithub = !isPlaceholderId(contactInfo.githubUrl);

  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="topbar-brand">
          <span>Sahil Gupta</span>
          <span className="bracket-tag">[ PGDM &apos;28 · GLIM Chennai ]</span>
        </div>

        <nav className="topbar-links" aria-label="External links">
          {hasEmail && (
            <a
              href={`mailto:${contactInfo.email}`}
              className="topbar-ext-link"
            >
              <span>Email</span>
              <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
            </a>
          )}
          {hasLinkedin && (
            <a
              href={contactInfo.linkedinUrl}
              className="topbar-ext-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>LinkedIn</span>
              <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
            </a>
          )}
          {hasGithub && (
            <a
              href={contactInfo.githubUrl}
              className="topbar-ext-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>GitHub</span>
              <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
            </a>
          )}
          {resumeUrl ? (
            <a
              href={resumeUrl}
              className="topbar-ext-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>Resume</span>
              <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
            </a>
          ) : (
            <span
              className="topbar-ext-link topbar-ext-link--disabled"
              aria-disabled="true"
            >
              <span>Resume</span>
              <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
            </span>
          )}
        </nav>
      </div>
    </header>
  );
}
