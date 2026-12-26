import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import { BrowserRouter } from 'react-router-dom';
import App from './App.tsx';
import PageTransitions from './components/PageTransitions.tsx';
import { ThemeProvider } from './contexts/ThemeContext.tsx';
import { splitPageAt } from './routes.tsx';
import { preloadPages } from './utils/preloadPages.ts';
import './index.css';
import './editorial.css';
import './motion.css';
import './home.css';

// "/games/" and "/games" are the same page; the routes and prebuilt files use the latter.
const { pathname, search, hash } = window.location;
if (pathname.length > 1 && pathname.endsWith('/'))
  window.history.replaceState(window.history.state, '', (pathname.replace(/\/+$/, '') || '/') + search + hash);

const root = document.getElementById('root')!;
const app = (
  <StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <PageTransitions>
          <ThemeProvider>
            <App />
          </ThemeProvider>
        </PageTransitions>
      </BrowserRouter>
    </HelmetProvider>
  </StrictMode>
);

// Built pages arrive already rendered; the dev server sends an empty root.
const start = () => {
  if (root.firstElementChild) hydrateRoot(root, app);
  else createRoot(root).render(app);
  preloadPages();
};
const page = splitPageAt(window.location.pathname);
// A page that could not be fetched is asked for again, with the usual notice, once React runs.
if (page) page.load().then(start, start);
else start();
