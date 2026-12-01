import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { Header } from './components/Header';
import { SplitDossier } from './components/SplitDossier';
import { contactInfo } from './data/contact';
import projectsData from './data/projects.json';
import { Work } from './sections/Work';
import type { Project } from './types';
import { isPlaceholderId } from './utils/format';

const projects = projectsData as Project[];

type SectionId = 'act-intro' | 'act-journey' | 'act-work' | 'act-contact';
type EmailRowKey = 'personal' | 'greatlakes';

interface ParsedHash {
  slug: string | null;
  sectionId: SectionId | null;
}

const SECTION_HASH_MAP: Record<string, SectionId> = {
  'act-intro': 'act-intro',
  about: 'act-intro',
  'act-journey': 'act-journey',
  journey: 'act-journey',
  'act-work': 'act-work',
  work: 'act-work',
  'act-contact': 'act-contact',
  contact: 'act-contact',
};

function parseHash(hash: string): ParsedHash {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned) {
    return { slug: null, sectionId: null };
  }
  if (cleaned.startsWith('project/')) {
    const slug = cleaned.slice('project/'.length).trim();
    const matched = projects.find((p) => p.slug === slug);
    if (matched) {
      return { slug: matched.slug, sectionId: 'act-work' };
    }
    return { slug: null, sectionId: 'act-work' };
  }
  const sectionId = SECTION_HASH_MAP[cleaned] ?? null;
  return { slug: null, sectionId };
}

function scrollToSection(sectionId: SectionId, behavior: ScrollBehavior) {
  if (sectionId === 'act-intro') {
    window.scrollTo({ top: 0, behavior });
    return;
  }
  const el = document.getElementById(sectionId);
  if (el) {
    el.scrollIntoView({ behavior, block: 'start' });
  }
}

export function App() {
  const [openSlug, setOpenSlug] = useState<string | null>(
    () => parseHash(window.location.hash).slug
  );
  const [actPill, setActPill] = useState<string>('[ 01 / About Me ]');
  const [copiedKey, setCopiedKey] = useState<EmailRowKey | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const openSlugRef = useRef<string | null>(openSlug);
  openSlugRef.current = openSlug;

  // Scroll to target section or #act-work on initial mount if hash is present
  useEffect(() => {
    const initial = parseHash(window.location.hash);
    if (initial.sectionId) {
      window.requestAnimationFrame(() => {
        scrollToSection(initial.sectionId!, 'auto');
      });
    }
  }, []);

  // Sync browser Back/Forward and hashchange with split dossier and scroll target
  useEffect(() => {
    const handleHistorySync = () => {
      const parsed = parseHash(window.location.hash);
      setOpenSlug(parsed.slug);
      if (parsed.sectionId && (parsed.slug !== null || parsed.sectionId !== 'act-work')) {
        scrollToSection(parsed.sectionId, 'smooth');
      }
    };
    window.addEventListener('popstate', handleHistorySync);
    window.addEventListener('hashchange', handleHistorySync);
    return () => {
      window.removeEventListener('popstate', handleHistorySync);
      window.removeEventListener('hashchange', handleHistorySync);
    };
  }, []);

  // Scroll-only Act background morphing (never triggered by project hover)
  useEffect(() => {
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>('[data-act-bg]')
    );
    if (sections.length === 0) return;

    const themeMeta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]'
    );
    let lastAppliedId = '';

    const applyActFromElement = (el: HTMLElement) => {
      if (el.id === lastAppliedId) return;
      lastAppliedId = el.id;
      const bg = el.dataset.actBg;
      const accent = el.dataset.actAccent;
      const pill = el.dataset.actPill;

      if (bg) {
        document.documentElement.style.setProperty('--live-bg', bg);
        if (themeMeta) {
          themeMeta.content = bg;
        }
      }
      if (accent) {
        document.documentElement.style.setProperty('--live-accent', accent);
      }
      if (pill) {
        setActPill(pill);
      }
    };

    const syncActiveAct = () => {
      if (
        document.body.classList.contains('is-split-open') ||
        document.body.classList.contains('is-split-closing')
      ) {
        return;
      }
      const scrollBottom = window.innerHeight + window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      if (scrollBottom >= docHeight - 24) {
        applyActFromElement(sections[sections.length - 1]);
        return;
      }

      const probeY = window.innerHeight * 0.4;
      let active = sections[0];
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= probeY) {
          active = section;
        }
      }
      applyActFromElement(active);
    };

    const observer = new IntersectionObserver(
      () => {
        syncActiveAct();
      },
      {
        rootMargin: '-32% 0px -45% 0px',
        threshold: 0,
      }
    );

    sections.forEach((el) => observer.observe(el));

    let rafPending = false;
    const handleScroll = () => {
      if (rafPending) return;
      rafPending = true;
      window.requestAnimationFrame(() => {
        rafPending = false;
        syncActiveAct();
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    syncActiveAct();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  // Scroll reveal observer for below-the-fold sections
  useEffect(() => {
    const revealEls = Array.from(
      document.querySelectorAll<HTMLElement>('.reveal:not(.is-visible)')
    );
    if (revealEls.length === 0) return;

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      revealEls.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );

    revealEls.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Clear copy-feedback timeout on unmount
  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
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
    if (window.location.hash !== '#act-work') {
      window.history.pushState(null, '', '#act-work');
    }
  }, []);

  const handleNavClick = useCallback((sectionId: string) => {
    const mapped = SECTION_HASH_MAP[sectionId] ?? 'act-intro';
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    scrollToSection(mapped, prefersReduced ? 'auto' : 'smooth');

    if (openSlugRef.current === null) {
      const targetHash = `#${mapped}`;
      if (window.location.hash !== targetHash) {
        window.history.pushState(null, '', targetHash);
      }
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

  const hasLinkedin = !isPlaceholderId(contactInfo.linkedinUrl);
  const hasGithub = !isPlaceholderId(contactInfo.githubUrl);

  return (
    <>
      <div className="site-shell" id="site-shell">
        <Header actPill={actPill} onNavClick={handleNavClick} />

        <main>
          {/* ACT 1: ABOUT ME (Deep Pine Forest #07241c) */}
          <section
            id="act-intro"
            className="act-section"
            data-act-bg="#07241c"
            data-act-accent="#ff6b2c"
            data-act-pill="[ 01 / About Me ]"
            aria-label="About Sahil Gupta"
          >
            <div className="container hero-grid">
              <div className="reveal is-visible">
                <span className="bracket-tag">
                  [ Finance · Strategy · Product ]
                </span>
                <h1 className="hero-display">Sahil Gupta.</h1>
                <p className="hero-story">
                  PGDM student at{' '}
                  <strong>Great Lakes Institute of Management, Chennai</strong>.
                  Started with actuarial math and corporate finance, worked
                  inside an EV-fintech NBFC automating credit analytics at{' '}
                  <strong>RevFin</strong>, and now build financial models
                  alongside Android and web products.
                </p>
                <div className="hero-actions">
                  <a
                    href="#act-work"
                    className="btn-solid"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick('act-work');
                    }}
                  >
                    Scroll to projects ↓
                  </a>
                  <a
                    href="#act-journey"
                    className="btn-outline"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick('act-journey');
                    }}
                  >
                    Read the journey
                  </a>
                </div>
              </div>

              <aside
                className="identity-sheet reveal is-visible"
                aria-label="Profile overview"
              >
                <div className="identity-monogram-row">
                  <span className="identity-monogram">SG</span>
                  <div className="identity-coords mono">
                    {contactInfo.location}
                  </div>
                </div>
                <ul className="spec-list">
                  <li className="spec-item">
                    <span className="spec-key">Program</span>
                    <span className="spec-val">PGDM 2026–28, GLIM Chennai</span>
                  </li>
                  <li className="spec-item">
                    <span className="spec-key">Prior</span>
                    <span className="spec-val">
                      Trainee Business Analyst, RevFin
                    </span>
                  </li>
                  <li className="spec-item">
                    <span className="spec-key">Credentials</span>
                    <span className="spec-val">
                      BBA (GGSIPU) · IFoA Actuarial CS-1
                    </span>
                  </li>
                  <li className="spec-item">
                    <span className="spec-key">Builds</span>
                    <span className="spec-val">
                      FSA Models · CampusFold · CampuSwap
                    </span>
                  </li>
                </ul>
              </aside>
            </div>
          </section>

          {/* ACT 2: JOURNEY CHAPTERS (Midnight Cobalt #0b153c) */}
          <section
            id="act-journey"
            className="act-section"
            data-act-bg="#0b153c"
            data-act-accent="#ffe033"
            data-act-pill="[ 02 / The Journey ]"
            aria-label="Journey chapters"
          >
            <div className="container">
              <div className="section-head reveal">
                <div>
                  <span className="bracket-tag">[ Chapters ]</span>
                  <h2 className="section-title">How the pieces connect</h2>
                </div>
                <span className="section-head-hint">2021 — Present</span>
              </div>

              <div className="chapters-grid">
                <article className="chapter-col reveal">
                  <span className="chapter-num">01</span>
                  <span className="chapter-period">2021 — 2024</span>
                  <h3 className="chapter-name">Foundations</h3>
                  <span className="chapter-org">
                    JIMS Vasant Kunj (GGSIPU) · IFoA CS-1
                  </span>
                  <p className="chapter-desc">
                    BBA quantitative grounding in probability, statistical
                    modeling, and corporate finance while clearing Actuarial
                    Science CS-1 with the Institute and Faculty of Actuaries.
                  </p>
                </article>

                <article className="chapter-col reveal">
                  <span className="chapter-num">02</span>
                  <span className="chapter-period">Industry</span>
                  <h3 className="chapter-name">Fintech &amp; Ops</h3>
                  <span className="chapter-org">
                    RevFin EV-Fintech · India Fly Safe Aviation Ltd.
                  </span>
                  <p className="chapter-desc">
                    Analyzed OEM loan portfolios, investigated E-NACH mandate
                    adoption drop-offs, automated recurring reporting with Power
                    Query and Power BI, and supported aviation charter
                    coordination.
                  </p>
                </article>

                <article className="chapter-col reveal">
                  <span className="chapter-num">03</span>
                  <span className="chapter-period">2026 — Now</span>
                  <h3 className="chapter-name">GLIM &amp; Building</h3>
                  <span className="chapter-org">
                    Great Lakes Institute of Management, Chennai
                  </span>
                  <p className="chapter-desc">
                    Combining PGDM financial statement analysis, valuation, and
                    strategy rigor with hands-on software shipping in
                    Kotlin/Jetpack Compose, SQL/Python, and React/TypeScript.
                  </p>
                </article>
              </div>
            </div>
          </section>

          {/* ACT 3 + CONTACT: UNIFIED CHARCOAL-ESPRESSO (#14110f) */}
          <section
            id="act-work"
            className="act-work-wrap"
            data-act-bg="#14110f"
            data-act-accent="#ff6b2c"
            data-act-pill="[ 03 / Selected Work ]"
            aria-label="Selected work and contact"
          >
            <div className="container">
              <div className="section-head reveal">
                <div>
                  <span className="bracket-tag">[ Selected Work ]</span>
                  <h2 className="section-title">Projects &amp; Dossiers</h2>
                </div>
              </div>

              <Work openSlug={openSlug} onOpenProject={handleOpenProject} />

              <div id="act-contact" className="contact-block reveal">
                <span className="bracket-tag">[ Contact ]</span>
                <h2 className="contact-headline">
                  Open to finance, strategy, and product roles.
                </h2>

                <ul className="contact-rows">
                  {emailRows.map(({ key, label, address }) => {
                    const hasEmail = !isPlaceholderId(address);
                    const isCopied = copiedKey === key;

                    return (
                      <li key={key} className="contact-row">
                        <span className="contact-label">{label}</span>
                        {hasEmail ? (
                          <a
                            href={`mailto:${address}`}
                            className="contact-value contact-link"
                          >
                            {address}
                          </a>
                        ) : (
                          <span className="contact-value">{address}</span>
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
                                size={15}
                                strokeWidth={1.5}
                                aria-hidden="true"
                              />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy
                                size={15}
                                strokeWidth={1.5}
                                aria-hidden="true"
                              />
                              <span>Copy email</span>
                            </>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <div className="contact-links">
                  {hasLinkedin && (
                    <a
                      href={contactInfo.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>LinkedIn</span>
                      <ArrowUpRight
                        size={15}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    </a>
                  )}
                  {hasGithub && (
                    <a
                      href={contactInfo.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>GitHub</span>
                      <ArrowUpRight
                        size={15}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    </a>
                  )}
                  <span className="contact-location">
                    {contactInfo.location}
                  </span>
                  <a
                    href="#act-intro"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick('act-intro');
                    }}
                  >
                    Back to top ↑
                  </a>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>

      <SplitDossier openSlug={openSlug} onClose={handleCloseSplit} />
    </>
  );
}

export default App;
