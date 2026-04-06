import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AuthProvider from './auth/AuthProvider';
import RequireAuth from './auth/RequireAuth';
import AdminLayout from './components/admin/AdminLayout';
import LoginPage from './pages/LoginPage';
import ForbiddenPage from './pages/ForbiddenPage';
import ArtistSearchPage from './pages/admin/ArtistSearchPage';
import GameSetupPage from './pages/game/GameSetupPage';
import GamePlayPage from './pages/game/GamePlayPage';
import GameResultsPage from './pages/game/GameResultsPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Auth */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forbidden" element={<ForbiddenPage />} />

          {/* Game (public) */}
          <Route path="/game" element={<GameSetupPage />} />
          <Route path="/game/:id" element={<GamePlayPage />} />
          <Route path="/game/:id/results" element={<GameResultsPage />} />

          {/* Admin */}
          <Route
            path="/admin"
            element={
              <RequireAuth>
                <AdminLayout />
              </RequireAuth>
            }
          >
            <Route index element={<Navigate to="artists" replace />} />
            <Route path="artists" element={<ArtistSearchPage />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/game" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
