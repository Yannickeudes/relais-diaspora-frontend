import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import Demands from './pages/Demands';
import NewDemand from './pages/NewDemand';
import DemandDetail from './pages/DemandDetail';
import Missions from './pages/Missions';
import MissionDetail from './pages/MissionDetail';
import Admin from './pages/Admin';
import { getUser } from './lib/session';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 10_000 } },
});

function RequireAuth({ children }: { children: React.ReactNode }) {
  return getUser() ? <>{children}</> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<Layout />}>
            <Route path="/" element={<RequireAuth><Home /></RequireAuth>} />
            <Route path="/demands" element={<RequireAuth><Demands /></RequireAuth>} />
            <Route path="/demands/new" element={<RequireAuth><NewDemand /></RequireAuth>} />
            <Route path="/demands/:id" element={<RequireAuth><DemandDetail /></RequireAuth>} />
            <Route path="/missions" element={<RequireAuth><Missions /></RequireAuth>} />
            <Route path="/missions/:id" element={<RequireAuth><MissionDetail /></RequireAuth>} />
            <Route path="/admin" element={<RequireAuth><Admin /></RequireAuth>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
