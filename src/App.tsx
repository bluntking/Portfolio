import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Check, Copy } from 'lucide-react';
import { Header } from './components/Header';
import { SplitDossier } from './components/SplitDossier';
import { ThemeDock } from './components/ThemeDock';
import { contactInfo } from './data/contact';
import projectsData from './data/projects.json';
import { Work } from './sections/Work';
import type { Project, Theme } from './types';
import { isPlaceholderId } from './utils/format';

const projects = projectsData as Project[];

type EmailRowKey = 'personal' | 'greatlakes';
type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void) => unknown;
};

function getInitialTheme(): Theme {
  if (typeof document !== 'undefined') {
    return document.documentElement.dataset.theme === 'light'
      ? 'light'
      : 'dark';
  }
  return 'dark';
}

function syncThemeColorMeta(activeTheme: Theme) {
  const themeMeta = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]'
  );
  if (themeMeta) {
    themeMeta.content = activeTheme === 'light' ? '#e8f1ec' : '#07241c';
  }
}

function parseHash(hash: string): string | null {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned.startsWith('project/')) {
    return null;
  }
  const slug = cleaned.slice('project/'.length).trim();
  const matched = projects.find((p) => p.slug === slug);
  return matched ? matched.slug : null;
}

export function App() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [openSlug, setOpenSlug] = useState<string | null>(() =>
    parseHash(window.location.hash)
  );
  const [copiedKey, setCopiedKey] = useState<EmailRowKey | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const openSlugRef = useRef<string | null>(openSlug);
  openSlugRef.current = openSlug;
  const themeRef = useRef<Theme>(theme);
  themeRef.current = theme;

  // Keep meta[name="theme-color"] synced on mount and theme changes
  useEffect(() => {
    syncThemeColorMeta(theme);
  }, [theme]);

  // Sync browser Back/Forward and hashchange with split dossier
  useEffect(() => {
    const handleHistorySync = () => {
      setOpenSlug(parseHash(window.location.hash));
    };
    window.addEventListener('popstate', handleHistorySync);
    window.addEventListener('hashchange', handleHistorySync);
    return () => {
      window.removeEventListener('popstate', handleHistorySync);
      window.removeEventListener('hashchange', handleHistorySync);
    };
  }, []);

  // Scroll-linked Parallax Depth + Blur-to-Sharp (Animation 4)
  useEffect(() => {
    const depthNodes = Array.from(
      document.querySelectorAll<HTMLElement>('.depth-node')
    );
    if (depthNodes.length === 0) return;

    const maxOffset = 36;
    const vhInit = window.innerHeight || 1;
    const initiallyVisible = new Set<HTMLElement>(
      depthNodes.filter((el) => el.getBoundingClientRect().top < vhInit)
    );

    const setCrisp = (el: HTMLElement) => {
      el.style.setProperty('--d-y', '0px');
      el.style.setProperty('--d-blur', '0px');
      el.style.setProperty('--d-opacity', '1');
    };

    const snapAllCrisp = () => {
      depthNodes.forEach(setCrisp);
    };

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (prefersReduced || openSlug !== null) {
      snapAllCrisp();
      return;
    }

    const updateDepth = () => {
      if (document.body.classList.contains('is-split-open')) {
        snapAllCrisp();
        return;
      }
      const vh = window.innerHeight || 1;
      depthNodes.forEach((el) => {
        if (initiallyVisible.has(el)) {
          setCrisp(el);
          return;
        }
        const rect = el.getBoundingClientRect();
        const atPageBottom =
          window.scrollY + vh >= document.documentElement.scrollHeight - 16;
        if (rect.top <= vh * 0.42 || rect.bottom <= vh - 8 || atPageBottom) {
          initiallyVisible.add(el);
          setCrisp(el);
          return;
        }
        const p = Math.max(
          0,
          Math.min(1, (vh * 0.96 - rect.top) / (vh * 0.54))
        );
        const eased = 1 - Math.pow(1 - p, 3);
        el.style.setProperty('--d-y', `${Math.round((1 - eased) * maxOffset)}px`);
        el.style.setProperty('--d-blur', `${((1 - eased) * 7).toFixed(2)}px`);
        el.style.setProperty('--d-opacity', (0.14 + eased * 0.86).toFixed(3));
      });
    };

    let rafPending = false;
    const handleScrollOrResize = () => {
      if (rafPending) return;
      rafPending = true;
      window.requestAnimationFrame(() => {
        rafPending = false;
        updateDepth();
      });
    };

    window.addEventListener('scroll', handleScrollOrResize, { passive: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });
    updateDepth();

    return () => {
      window.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [openSlug]);

  // Clear copy-feedback timeout on unmount
  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleToggleTheme = useCallback((triggerEl?: HTMLElement | null) => {
    const nextTheme: Theme = themeRef.current === 'dark' ? 'light' : 'dark';
    const rect = triggerEl?.getBoundingClientRect();
    const cx = rect
      ? Math.round(rect.left + rect.width / 2)
      : Math.round(window.innerWidth - 44);
    const cy = rect
      ? Math.round(rect.top + rect.height / 2)
      : Math.round(window.innerHeight - 44);
    const maxR = Math.ceil(
      Math.hypot(
        Math.max(cx, window.innerWidth - cx),
        Math.max(cy, window.innerHeight - cy)
      )
    );

    document.documentElement.style.setProperty('--vt-x', `${cx}px`);
    document.documentElement.style.setProperty('--vt-y', `${cy}px`);
    document.documentElement.style.setProperty('--vt-r', `${maxR}px`);

    const applyTheme = () => {
      document.documentElement.dataset.theme = nextTheme;
      syncThemeColorMeta(nextTheme);
      try {
        localStorage.setItem('portfolio-theme', nextTheme);
      } catch {
        // Ignore storage failures in restricted contexts
      }

      flushSync(() => {
        setTheme(nextTheme);
      });
    };

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const doc = document as DocumentWithViewTransition;

    if (!reducedMotion && typeof doc.startViewTransition === 'function') {
      try {
        doc.startViewTransition(() => {
          applyTheme();
        });
      } catch {
        applyTheme();
      }
    } else {
      applyTheme();
    }
  }, []);

  const handleOpenProject = useCallback((slug: string) => {
    const exists = projects.some((p) => p.slug === slug);
    if (!exists) return;

    setOpenSlug(slug);
    const targetHash = `#project/${slug}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash);
    }
  }, []);

  const handleCloseSplit = useCallback(() => {
    if (openSlugRef.current === null) return;
    setOpenSlug(null);
    if (window.location.hash) {
      window.history.pushState(
        null,
        '',
        window.location.pathname + window.location.search
      );
    }
  }, []);

  const handleCopyEmail = async (key: EmailRowKey, address: string) => {
    if (isPlaceholderId(address)) return;
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    try {
      await navigator.clipboard.writeText(address);
      setCopiedKey(key);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      setCopiedKey(null);
    }
  };

  const emailRows: ReadonlyArray<{
    key: EmailRowKey;
    label: string;
    address: string;
  }> = [
    {
      key: 'personal',
      label: 'Personal email',
      address: contactInfo.email,
    },
    {
      key: 'greatlakes',
      label: 'Great Lakes email',
      address: contactInfo.secondaryEmail,
    },
  ];

  return (
    <>
      <div className="site-shell" id="site-shell">
        <Header />

        <main className="ledger">
          <section className="top-band" aria-label="Profile and journey">
            <div className="masthead">
              <span className="bracket-tag">
                [ Finance · Strategy · Product ]
              </span>
              <h1 className="hero-name">Sahil Gupta.</h1>
              <p className="hero-bio">
                PGDM &apos;28 at <strong>Great Lakes Chennai</strong>.
                Ex-Business Analyst at <strong>RevFin</strong> (EV-fintech), BBA
                + <strong>IFoA CS-1</strong> cleared. Building financial models
                alongside Android &amp; web products.
              </p>
            </div>

            <div className="journey-strip">
              <div className="js-col">
                <span className="j-num">01 · 2021–24</span>
                <span className="j-title">Foundations</span>
                <span className="j-org">BBA (GGSIPU) · IFoA CS-1</span>
                <p className="j-desc">
                  Probability, stats modeling &amp; corporate finance roots.
                </p>
              </div>
              <div className="js-col">
                <span className="j-num">02 · Industry</span>
                <span className="j-title">RevFin &amp; Aviation</span>
                <span className="j-org">Trainee Business Analyst</span>
                <p className="j-desc">
                  OEM loan portfolios, E-NACH analysis, Power BI automation.
                </p>
              </div>
              <div className="js-col">
                <span className="j-num">03 · 2026–Now</span>
                <span className="j-title">GLIM &amp; Building</span>
                <span className="j-org">Great Lakes Chennai</span>
                <p className="j-desc">
                  Valuation dossiers, Kotlin Android apps &amp; web
                  marketplaces.
                </p>
              </div>
            </div>
          </section>

          <section
            className="bottom-band projects-pane"
            id="work"
            aria-label="Projects and contact"
          >
            <div className="projects-header">
              <h2 className="projects-heading">Projects</h2>
              <span className="mono projects-count">
                {String(projects.length).padStart(2, '0')}
              </span>
            </div>

            <Work
              openSlug={openSlug}
              onOpenProject={handleOpenProject}
              theme={theme}
            />

            <footer className="bottom-contact-bar depth-node">
              <div className="contact-emails">
                {emailRows.map(({ key, label, address }) => {
                  const hasEmail = !isPlaceholderId(address);
                  const isCopied = copiedKey === key;

                  return (
                    <div key={key} className="contact-email-item">
                      {hasEmail ? (
                        <a
                          href={`mailto:${address}`}
                          className="contact-email-link"
                        >
                          {address}
                        </a>
                      ) : (
                        <span className="contact-email-link">{address}</span>
                      )}
                      <button
                        type="button"
                        className="copy-btn"
                        data-copied={isCopied}
                        disabled={!hasEmail}
                        aria-label={`Copy ${label.toLowerCase()}: ${address}`}
                        onClick={() => handleCopyEmail(key, address)}
                      >
                        {isCopied ? (
                          <>
                            <Check
                              size={14}
                              strokeWidth={1.5}
                              aria-hidden="true"
                            />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy
                              size={14}
                              strokeWidth={1.5}
                              aria-hidden="true"
                            />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
              <span className="contact-location">{contactInfo.location}</span>
            </footer>
          </section>
        </main>
      </div>

      <SplitDossier
        openSlug={openSlug}
        onClose={handleCloseSplit}
        theme={theme}
      />
      <ThemeDock theme={theme} onToggleTheme={handleToggleTheme} />
    </>
  );
}

export default App;
