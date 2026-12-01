import { useEffect, useState } from 'react';
import { ArrowUpRight, Moon, Sun } from 'lucide-react';
import { getResumeUrl } from '../data/contact';
import type { Route } from '../types';
import { getIstTimeString } from '../utils/format';

interface HeaderProps {
  route: Route;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onNavigate: (hash: string) => void;
}

export function Header({
  route,
  theme,
  onToggleTheme,
  onNavigate,
}: HeaderProps) {
  const [istTime, setIstTime] = useState<string>(() => getIstTimeString());
  const resumeUrl = getResumeUrl();

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setIstTime(getIstTimeString());
    }, 30_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const isWorkActive = route.view === 'work' || route.view === 'project';

  const handleNavClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    hash: string
  ) => {
    event.preventDefault();
    onNavigate(hash);
  };

  return (
    <header className="site-header">
      <div className="container header-inner">
        <a
          href="#work"
          className="brand-link pressable"
          onClick={(e) => handleNavClick(e, '#work')}
        >
          Sahil Gupta
        </a>

        <nav className="header-nav" aria-label="Primary navigation">
          <a
            href="#work"
            className="nav-link pressable"
            aria-current={isWorkActive ? 'page' : undefined}
            onClick={(e) => handleNavClick(e, '#work')}
          >
            Work
          </a>
          <a
            href="#about"
            className="nav-link pressable"
            aria-current={route.view === 'about' ? 'page' : undefined}
            onClick={(e) => handleNavClick(e, '#about')}
          >
            About
          </a>
          {resumeUrl ? (
            <a
              href={resumeUrl}
              className="nav-link pressable"
              target="_blank"
              rel="noopener noreferrer"
            >
              Resume
              <ArrowUpRight size={15} strokeWidth={1.5} aria-hidden="true" />
            </a>
          ) : (
            <span
              className="nav-link nav-link--disabled"
              aria-disabled="true"
            >
              Resume
              <ArrowUpRight size={15} strokeWidth={1.5} aria-hidden="true" />
            </span>
          )}
          <a
            href="#contact"
            className="nav-link pressable"
            aria-current={route.view === 'contact' ? 'page' : undefined}
            onClick={(e) => handleNavClick(e, '#contact')}
          >
            Contact
          </a>
        </nav>

        <div className="header-meta">
          <span className="ist-clock" aria-label="Local time in India">
            {istTime}
          </span>
          <button
            type="button"
            className="theme-toggle pressable"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
            }
          >
            <span key={theme} className="theme-toggle-icon" aria-hidden="true">
              {theme === 'dark' ? (
                <Sun size={18} strokeWidth={1.5} />
              ) : (
                <Moon size={18} strokeWidth={1.5} />
              )}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
