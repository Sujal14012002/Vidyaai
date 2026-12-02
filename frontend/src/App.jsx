import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import { Spinner } from './components/ui';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Doubt from './pages/Doubt';
import ImageSolver from './pages/ImageSolver';
import Chat from './pages/Chat';
import Learn from './pages/Learn';
import History from './pages/History';
import Settings from './pages/Settings';

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <div className="boot"><Spinner label="Loading your workspace" /></div>;
  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/register" element={<Auth mode="register" />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/doubt" element={<Doubt />} />
        <Route path="/image" element={<ImageSolver />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/learn" element={<Learn />} />
        <Route path="/history" element={<History />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
