import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { SchedulePage } from './pages/SchedulePage';
import { TeamPage } from './pages/TeamPage';
import { IndicatorsPage } from './pages/IndicatorsPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<SchedulePage />} />
        <Route path="equipe" element={<TeamPage />} />
        <Route path="indicadores" element={<IndicatorsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
