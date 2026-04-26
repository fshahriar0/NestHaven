import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

import Home           from './pages/Home';
import Login          from './pages/Login';
import Register       from './pages/Register';
import PropertyList   from './pages/PropertyList';
import PropertyDetail from './pages/PropertyDetail';
import AgentList      from './pages/AgentList';
import AgentProfile   from './pages/AgentProfile';
import Favorites      from './pages/Favorites';
import Dashboard      from './pages/Dashboard';
import AddEditProperty from './pages/AddEditProperty';
import AdminPanel     from './pages/AdminPanel';

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Router>
          <Navbar />
          <Routes>
            {/* Public */}
            <Route path="/"                 element={<Home />} />
            <Route path="/login"            element={<Login />} />
            <Route path="/register"         element={<Register />} />
            <Route path="/properties"       element={<PropertyList />} />
            <Route path="/properties/:id"   element={<PropertyDetail />} />
            <Route path="/agents"           element={<AgentList />} />
            <Route path="/agents/:id"       element={<AgentProfile />} />

            {/* Protected: any logged-in user */}
            <Route path="/favorites" element={
              <ProtectedRoute><Favorites /></ProtectedRoute>
            } />

            {/* Protected: AGENT or ADMIN */}
            <Route path="/dashboard" element={
              <ProtectedRoute roles={['agent','seller','admin']}><Dashboard /></ProtectedRoute>
            } />
            <Route path="/dashboard/add" element={
              <ProtectedRoute roles={['agent','seller','admin']}><AddEditProperty /></ProtectedRoute>
            } />
            <Route path="/dashboard/edit/:id" element={
              <ProtectedRoute roles={['agent','seller','admin']}><AddEditProperty /></ProtectedRoute>
            } />

            {/* Protected: ADMIN only */}
            <Route path="/admin" element={
              <ProtectedRoute roles={['admin']}><AdminPanel /></ProtectedRoute>
            } />

            {/* 404 fallback */}
            <Route path="*" element={
              <div className="min-h-screen bg-ink flex flex-col items-center justify-center text-center px-4">
                <p className="font-serif text-8xl font-light text-gold/20 mb-4">404</p>
                <p className="text-warm/50 text-lg mb-8">Page not found</p>
                <a href="/" className="btn-gold">Return Home</a>
              </div>
            } />
          </Routes>
        </Router>
      </ToastProvider>
    </AuthProvider>
  );
}
