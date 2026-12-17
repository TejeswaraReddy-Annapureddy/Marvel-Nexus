import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProgressProvider } from './context/ProgressContext';
import { TmdbProvider } from './context/TmdbContext';
import AppLayout from './layouts/AppLayout';
import Home from './pages/Home';
const Privacy = lazy(() => import('./pages/Privacy'));
const MyNexus = lazy(() => import('./pages/MyNexus'));
const HowItWorks = lazy(() => import('./pages/HowItWorks'));
const Library = lazy(() => import('./pages/Library'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Planner = lazy(() => import('./pages/Planner'));
const RoadmapDetail = lazy(() => import('./pages/RoadmapDetail'));
const Roadmaps = lazy(() => import('./pages/Roadmaps'));
const TitleDetail = lazy(() => import('./pages/TitleDetail'));
const Timeline = lazy(() => import('./pages/Timeline'));
const UniverseDetail = lazy(() => import('./pages/UniverseDetail'));
const Universes = lazy(() => import('./pages/Universes'));

export default function App() {
  return (
    <AuthProvider>
    <ProgressProvider>
      <TmdbProvider>
      <BrowserRouter>
        <Suspense fallback={<p role="status" className="p-8 text-center">Loading Marvel Nexus…</p>}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<Home />} />
            <Route path="timeline" element={<Timeline />} />
            <Route path="universes" element={<Universes />} />
            <Route path="universes/:id" element={<UniverseDetail />} />
            <Route path="roadmaps" element={<Roadmaps />} />
            <Route path="roadmaps/:id" element={<RoadmapDetail />} />
            <Route path="library" element={<Library />} />
            <Route path="title/:id" element={<TitleDetail />} />
            <Route path="how-it-works" element={<HowItWorks />} />
            <Route path="my-nexus" element={<MyNexus />} />
            <Route path="planner" element={<Planner />} />
            <Route path="privacy" element={<Privacy />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
        </Suspense>
      </BrowserRouter>
      </TmdbProvider>
    </ProgressProvider>
    </AuthProvider>
  );
}
