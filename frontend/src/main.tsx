import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Outlet, RouterProvider } from 'react-router-dom'
import SearchView from './views/SearchView.tsx'
import AboutView from './views/AboutView.tsx'
import ChatView from './views/ChatView.tsx'
import ExpertDetailView from './views/ExpertDetailView.tsx'
import ResultsView from './views/ResultsView.tsx'
import { loadSearchResults } from './services/search.ts'
import './main.css'
import Navbar from './navbar/Navbar.tsx'

const router = createBrowserRouter([
  {
    element: (
      <div className="flex h-dvh flex-col">
        <Navbar />
        <Outlet />
      </div>
    ),
    children: [
      { index: true, element: <SearchView /> },
      { path: 'about', element: <AboutView /> },
      { path: 'chat', element: <ChatView /> },
      { path: 'experts/:id', element: <ExpertDetailView /> },
      {
        path: 'results/:query?',
        loader: loadSearchResults,
        element: <ResultsView />,
        hydrateFallbackElement: <p role="status" className="mx-auto max-w-3xl px-4 py-12 sm:px-6">Searching…</p>,
      },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
