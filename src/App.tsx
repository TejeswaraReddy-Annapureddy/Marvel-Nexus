import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ProgressProvider } from './context/ProgressContext';
import AppLayout from './layouts/AppLayout';
import Home from './pages/Home';
import Library from './pages/Library';
import NotFound from './pages/NotFound';
import Planner from './pages/Planner';
import RoadmapDetail from './pages/RoadmapDetail';
import Roadmaps from './pages/Roadmaps';
import Timeline from './pages/Timeline';
import UniverseDetail from './pages/UniverseDetail';
import Universes from './pages/Universes';

export default function App() {
  return (
    <ProgressProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<Home />} />
            <Route path="timeline" element={<Timeline />} />
            <Route path="universes" element={<Universes />} />
            <Route path="universes/:id" element={<UniverseDetail />} />
            <Route path="roadmaps" element={<Roadmaps />} />
            <Route path="roadmaps/:id" element={<RoadmapDetail />} />
            <Route path="library" element={<Library />} />
            <Route path="planner" element={<Planner />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ProgressProvider>
  );
}
