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
import MultiplayerLobbyPage from './pages/multiplayer/MultiplayerLobbyPage';
import MultiplayerRoomPage from './pages/multiplayer/MultiplayerRoomPage';
import MultiplayerPlayPage from './pages/multiplayer/MultiplayerPlayPage';
import MultiplayerResultsPage from './pages/multiplayer/MultiplayerResultsPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Auth */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forbidden" element={<ForbiddenPage />} />

          {/* Single-player game (public) */}
          <Route path="/game" element={<GameSetupPage />} />
          <Route path="/game/:id" element={<GamePlayPage />} />
          <Route path="/game/:id/results" element={<GameResultsPage />} />

          {/* Multiplayer (public) */}
          <Route path="/multiplayer" element={<MultiplayerLobbyPage />} />
          <Route path="/multiplayer/:id" element={<MultiplayerRoomPage />} />
          <Route path="/multiplayer/:id/play" element={<MultiplayerPlayPage />} />
          <Route path="/multiplayer/:id/results" element={<MultiplayerResultsPage />} />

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
