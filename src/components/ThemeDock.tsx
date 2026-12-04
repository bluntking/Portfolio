import { useEffect, useState } from 'react';
import { Moon, Sun, X } from 'lucide-react';
import type { Theme } from '../types';

export interface ThemeDockProps {
  theme: Theme;
  onToggleTheme: (triggerEl?: HTMLElement | null) => void;
}

const SCROLL_COMPACT_THRESHOLD = 0.55;

/**
 * Floating bottom-right morphing theme dock (Popup C).
 * Full pill triggers the theme toggle; the collapse button collapses to a circular orb.
 */
export function ThemeDock({ theme, onToggleTheme }: ThemeDockProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [manuallyCollapsed, setManuallyCollapsed] = useState(false);
  const [isScrolledCompact, setIsScrolledCompact] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.scrollY > window.innerHeight * SCROLL_COMPACT_THRESHOLD
  );

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      setIsVisible(true);
    }, 450);
    return () => window.clearTimeout(timerId);
  }, []);

  useEffect(() => {
    const updateCompactFromScroll = () => {
      setIsScrolledCompact(
        window.scrollY > window.innerHeight * SCROLL_COMPACT_THRESHOLD
      );
    };

    updateCompactFromScroll();
    window.addEventListener('scroll', updateCompactFromScroll, {
      passive: true,
    });
    window.addEventListener('resize', updateCompactFromScroll, {
      passive: true,
    });
    return () => {
      window.removeEventListener('scroll', updateCompactFromScroll);
      window.removeEventListener('resize', updateCompactFromScroll);
    };
  }, []);

  const isLight = theme === 'light';
  const isCompact = manuallyCollapsed || isScrolledCompact;

  useEffect(() => {
    document.body.classList.toggle('is-dock-compact', isCompact);
    return () => {
      document.body.classList.remove('is-dock-compact');
    };
  }, [isCompact]);
  const promptText = isLight
    ? 'Prefer dark mode instead?'
    : 'Prefer light mode instead?';
  const toggleAriaLabel = isLight
    ? 'Switch to dark mode'
    : 'Switch to light mode';

  return (
    <div
      className={`theme-dock${isVisible ? ' is-visible' : ''}${
        isCompact ? ' is-compact' : ''
      }`}
      id="theme-dock"
      role="region"
      aria-label="Theme preference"
    >
      <button
        type="button"
        className="dock-trigger"
        onClick={(e) => onToggleTheme(e.currentTarget)}
        aria-label={toggleAriaLabel}
        title={toggleAriaLabel}
      >
        <span className="dock-text">{promptText}</span>
        <span className="dock-orb" aria-hidden="true">
          {isLight ? (
            <Moon size={16} strokeWidth={1.75} />
          ) : (
            <Sun size={16} strokeWidth={1.75} />
          )}
        </span>
      </button>

      <button
        type="button"
        className="dock-close"
        tabIndex={isCompact ? -1 : 0}
        aria-hidden={isCompact || undefined}
        aria-label="Collapse prompt"
        onClick={(e) => {
          e.stopPropagation();
          setManuallyCollapsed(true);
        }}
      >
        <X size={13} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
}
