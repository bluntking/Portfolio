import { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { getResumeUrl } from '../data/contact';
import { getIstTimeString } from '../utils/format';

interface HeaderProps {
  actPill: string;
  onNavClick: (sectionId: string) => void;
}

export function Header({ actPill, onNavClick }: HeaderProps) {
  const [istTime, setIstTime] = useState<string>(() => getIstTimeString());
  const resumeUrl = getResumeUrl();

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setIstTime(getIstTimeString());
    }, 30_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const handleLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string
  ) => {
    event.preventDefault();
    onNavClick(sectionId);
  };

  return (
    <header className="site-header">
      <div className="container header-inner">
        <a
          href="#act-intro"
          className="brand-link"
          onClick={(e) => handleLinkClick(e, 'act-intro')}
        >
          Sahil Gupta
        </a>

        <nav className="header-nav" aria-label="Primary navigation">
          <a
            href="#act-intro"
            className="nav-link"
            onClick={(e) => handleLinkClick(e, 'act-intro')}
          >
            About
          </a>
          <a
            href="#act-journey"
            className="nav-link"
            onClick={(e) => handleLinkClick(e, 'act-journey')}
          >
            Journey
          </a>
          <a
            href="#act-work"
            className="nav-link"
            onClick={(e) => handleLinkClick(e, 'act-work')}
          >
            Projects
          </a>
          {resumeUrl ? (
            <a
              href={resumeUrl}
              className="nav-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>Resume</span>
              <ArrowUpRight size={15} strokeWidth={1.5} aria-hidden="true" />
            </a>
          ) : (
            <span className="nav-link nav-link--disabled" aria-disabled="true">
              <span>Resume</span>
              <ArrowUpRight size={15} strokeWidth={1.5} aria-hidden="true" />
            </span>
          )}
          <a
            href="#act-contact"
            className="nav-link"
            onClick={(e) => handleLinkClick(e, 'act-contact')}
          >
            Contact
          </a>
        </nav>

        <div className="header-meta">
          <span className="act-pill" id="act-pill">
            {actPill}
          </span>
          <span className="mono ist-clock" aria-label="Local time in India">
            {istTime}
          </span>
        </div>
      </div>
    </header>
  );
}
