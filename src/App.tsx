import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Header } from './components/Header';
import { About } from './sections/About';
import { Contact } from './sections/Contact';
import { ProjectPage } from './sections/ProjectPage';
import { Work } from './sections/Work';
import type { Route } from './types';

function normalizeHash(hash: string): string {
  const trimmed = hash.trim();
  if (!trimmed) {
    return '#work';
  }
  return trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
}

function routesEqual(a: Route, b: Route): boolean {
  if (a.view !== b.view) {
    return false;
  }
  if (a.view === 'project' && b.view === 'project') {
    return a.slug === b.slug;
  }
  return true;
}

function parseHash(hash: string): Route {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned || cleaned === 'work') {
    return { view: 'work' };
  }
  if (cleaned === 'about') {
    return { view: 'about' };
  }
  if (cleaned === 'contact') {
    return { view: 'contact' };
  }
  if (cleaned.startsWith('project/')) {
    const slug = cleaned.slice('project/'.length).trim();
    if (slug) {
      return { view: 'project', slug };
    }
  }
  return { view: 'work' };
}

function getInitialTheme(): 'dark' | 'light' {
  try {
    const saved = localStorage.getItem('portfolio-theme');
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignore storage errors in restricted environments.
  }
  return 'dark';
}

export function App() {
  const [route, setRoute] = useState<Route>(() =>
    parseHash(window.location.hash)
  );
  const routeRef = useRef<Route>(route);
  routeRef.current = route;
  const [theme, setTheme] = useState<'dark' | 'light'>(getInitialTheme);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        theme === 'light' ? '#f6f3ed' : '#0c1214'
      );
    }
    try {
      localStorage.setItem('portfolio-theme', theme);
    } catch {
      // Ignore storage errors.
    }
  }, [theme]);

  const applyRouteUpdate = useCallback((nextHash: string, pushHash: boolean) => {
    const normalizedHash = normalizeHash(nextHash);
    const nextRoute = parseHash(normalizedHash);
    const routeChanged = !routesEqual(routeRef.current, nextRoute);

    if (!pushHash && !routeChanged) {
      return;
    }

    if (pushHash) {
      const currentHash = normalizeHash(window.location.hash);
      if (currentHash !== normalizedHash) {
        window.history.pushState(null, '', normalizedHash);
      }
    }

    if (!routeChanged) {
      return;
    }

    const prevRoute = routeRef.current;
    const isEnteringProject =
      nextRoute.view === 'project' && prevRoute.view !== 'project';
    const isLeavingProject =
      nextRoute.view !== 'project' && prevRoute.view === 'project';
    const navDirection = isEnteringProject
      ? 'forward'
      : isLeavingProject
        ? 'back'
        : 'tab';
    document.documentElement.setAttribute('data-nav-direction', navDirection);

    routeRef.current = nextRoute;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const docWithTransition = document as Document & {
      startViewTransition?: (cb: () => void) => {
        finished?: Promise<void>;
        ready?: Promise<void>;
        updateCallbackDone?: Promise<void>;
        skipTransition?: () => void;
      };
    };

    const updateDom = () => {
      flushSync(() => {
        setRoute(nextRoute);
      });
      window.scrollTo({ top: 0, behavior: 'auto' });
      mainRef.current?.focus({ preventScroll: true });
    };

    if (
      !prefersReducedMotion &&
      typeof docWithTransition.startViewTransition === 'function'
    ) {
      try {
        const transition = docWithTransition.startViewTransition(updateDom);
        transition?.ready?.catch(() => {});
        transition?.updateCallbackDone?.catch(() => {});
        transition?.finished?.catch(() => {});
      } catch {
        updateDom();
      }
    } else {
      updateDom();
    }
  }, []);

  useEffect(() => {
    const handleHistorySync = () => {
      applyRouteUpdate(window.location.hash || '#work', false);
    };
    window.addEventListener('popstate', handleHistorySync);
    window.addEventListener('hashchange', handleHistorySync);
    return () => {
      window.removeEventListener('popstate', handleHistorySync);
      window.removeEventListener('hashchange', handleHistorySync);
    };
  }, [applyRouteUpdate]);

  const handleNavigate = useCallback(
    (targetHash: string) => {
      const normalizedTarget = normalizeHash(targetHash);
      if (normalizeHash(window.location.hash) === normalizedTarget) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      applyRouteUpdate(normalizedTarget, true);
    },
    [applyRouteUpdate]
  );

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return (
    <>
      <Header
        route={route}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onNavigate={handleNavigate}
      />

      <main
        id="main-view"
        ref={mainRef}
        tabIndex={-1}
        className="container main-content"
      >
        {route.view === 'work' && <Work onNavigate={handleNavigate} />}
        {route.view === 'project' && (
          <ProjectPage slug={route.slug} onNavigate={handleNavigate} />
        )}
        {route.view === 'about' && <About />}
        {route.view === 'contact' && <Contact />}
      </main>
    </>
  );
}

export default App;
