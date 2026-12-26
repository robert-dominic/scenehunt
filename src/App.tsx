import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { BootScreen } from './components/layout/BootScreen';
import { RouteError } from './components/layout/RouteError';

const router = createBrowserRouter([
  {
    element: <AppShell />,
    errorElement: <RouteError />,
    hydrateFallbackElement: <BootScreen />,
    children: [
      {
        errorElement: <RouteError />,
        children: [
          { index: true, lazy: () => import('./pages/Home') },
          { path: 'browse', lazy: () => import('./pages/Browse') },
          { path: 'search', lazy: () => import('./pages/Search') },
          { path: 'movie/:id', lazy: () => import('./pages/Movie') },
          { path: 'tv/:id', lazy: () => import('./pages/Show') },
          { path: 'person/:id', lazy: () => import('./pages/Person') },
          { path: 'library', lazy: () => import('./pages/Library') },
          { path: 'favorites', element: <Navigate to="/library?shelf=favourite" replace /> },
          { path: 'new', lazy: () => import('./pages/NewReleases') },
          { path: 'settings', lazy: () => import('./pages/Settings') },
          { path: '*', lazy: () => import('./pages/NotFound') },
        ],
      },
    ],
  },
]);

export const App = () => <RouterProvider router={router} />;
