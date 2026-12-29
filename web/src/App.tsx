import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Dashboard } from './components/Dashboard.js';
import { useSimulation } from './hooks/useSimulation.js';
import { getProposalFromUrl, getPartyFromUrl } from './utils/url-encoding.js';
import { getFilterFromUrl } from './utils/filter-url.js';
import { SimulationFiltersProvider, useSimulationFilters } from './context/SimulationFiltersContext.js';
import { ProposalEditProvider, useProposalEdit } from './context/ProposalEditContext.js';
import { useFilterPermalink } from './hooks/useFilterPermalink.js';
import { ErrorBoundary } from './components/ErrorBoundary.js';

const GearPage = lazy(() => import('./components/GearPage.js').then((m) => ({ default: m.GearPage })));
const FormulasPage = lazy(() => import('./components/FormulasPage.js').then((m) => ({ default: m.FormulasPage })));
const PartyBuilder = lazy(() => import('./components/PartyBuilder.js').then((m) => ({ default: m.PartyBuilder })));

type Page = 'dashboard' | 'gear' | 'formulas' | 'party';

const NAV_ITEMS: { id: Page; label: string }[] = [
  { id: 'dashboard', label: 'rankings' },
  { id: 'gear', label: 'gear' },
  { id: 'formulas', label: 'formulas' },
  { id: 'party', label: 'party' },
];

export function App() {
  return (
    <SimulationFiltersProvider>
      <ProposalEditProvider>
        <AppContent />
      </ProposalEditProvider>
    </SimulationFiltersProvider>
  );
}

function AppContent() {
  const filters = useSimulationFilters();
  const edit = useProposalEdit();
  const simulation = useSimulation(filters.simOptions);
  const [page, setPage] = useState<Page>('dashboard');
  const [menuOpen, setMenuOpen] = useState(false);

  const navigate = (p: Page) => {
    setPage(p);
    setMenuOpen(false);
  };

  const loadedFromUrl = useRef(false);
  const initFromUrlRef = useRef(() => {
    if (getPartyFromUrl()) {
      setPage('party');
      return;
    }
    const urlProposal = getProposalFromUrl();
    if (urlProposal) {
      edit.loadEditState(
        urlProposal.changes,
        urlProposal.name ? { name: urlProposal.name, author: urlProposal.author || '' } : undefined,
      );
      setPage('dashboard');
      return;
    }
    const urlFilter = getFilterFromUrl();
    if (urlFilter) {
      filters.applyFilterState(urlFilter);
      setPage('dashboard');
    }
  });

  useEffect(() => {
    if (!loadedFromUrl.current) {
      loadedFromUrl.current = true;
      initFromUrlRef.current();
    }
    const handleHashChange = () => initFromUrlRef.current();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useFilterPermalink(filters);

  const navButtons = NAV_ITEMS.map(({ id, label }) => (
    <button
      key={id}
      onClick={() => navigate(id)}
      className={`rounded-md border-none px-3.5 py-1.5 text-sm font-medium transition-colors cursor-pointer text-left ${
        page === id ? 'bg-bg-active text-text-bright' : 'bg-transparent text-text-muted hover:text-zinc-400'
      }`}
    >
      {label}
    </button>
  ));

  return (
    <div className="min-h-screen bg-bg text-text-primary">
      <header className="relative border-b border-border-default px-4 py-4 sm:px-8">
        <div className="flex items-center gap-6">
          <button
            onClick={() => {
              filters.resetFilters();
              edit.resetEdit();
              window.history.replaceState(null, '', window.location.pathname);
              navigate('dashboard');
            }}
            className="flex cursor-pointer items-baseline gap-3 border-none bg-transparent p-0"
          >
            <h1
              className="m-0 text-lg text-text-bright"
              style={{ fontFamily: '"Press Start 2P", monospace', letterSpacing: '0.08em' }}
            >
              metra
            </h1>
            <span className="text-[10px] font-medium tracking-[0.2em] text-text-dim">royals dps</span>
          </button>

          <nav className="hidden gap-1 md:flex">{navButtons}</nav>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="ml-auto cursor-pointer border-none bg-transparent p-1 text-text-muted md:hidden"
            aria-label="Toggle menu"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {menuOpen ? (
                <>
                  <line x1="6" y1="6" x2="18" y2="18" />
                  <line x1="6" y1="18" x2="18" y2="6" />
                </>
              ) : (
                <>
                  <line x1="4" y1="7" x2="20" y2="7" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="17" x2="20" y2="17" />
                </>
              )}
            </svg>
          </button>
        </div>

        {menuOpen && <nav className="mt-3 flex flex-col gap-1 md:hidden">{navButtons}</nav>}
      </header>

      <main className="mx-auto max-w-[1200px] px-4 py-6 sm:px-8">
        <ErrorBoundary>
          <Suspense fallback={<div className="py-12 text-center text-sm text-text-dim">Loading...</div>}>
            {page === 'dashboard' && <Dashboard simulation={simulation} />}
            {page === 'gear' && <GearPage />}
            {page === 'formulas' && <FormulasPage />}
            {page === 'party' && <PartyBuilder />}
          </Suspense>
        </ErrorBoundary>
      </main>
    </div>
  );
}
