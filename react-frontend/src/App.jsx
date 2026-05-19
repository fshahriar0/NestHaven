import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/Navbar';
import VerificationBanner from './components/VerificationBanner';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import LoadingSpinner from './components/LoadingSpinner';

const Home            = lazy(() => import('./pages/Home'));
const Login           = lazy(() => import('./pages/Login'));
const Register        = lazy(() => import('./pages/Register'));
const ForgotPassword  = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword   = lazy(() => import('./pages/ResetPassword'));
const VerifyEmail     = lazy(() => import('./pages/VerifyEmail'));
const PropertyList    = lazy(() => import('./pages/PropertyList'));
const PropertyDetail  = lazy(() => import('./pages/PropertyDetail'));
const AgentList       = lazy(() => import('./pages/AgentList'));
const AgentProfile    = lazy(() => import('./pages/AgentProfile'));
const Favorites       = lazy(() => import('./pages/Favorites'));
const Dashboard       = lazy(() => import('./pages/Dashboard'));
const AddEditProperty = lazy(() => import('./pages/AddEditProperty'));
const AdminPanel      = lazy(() => import('./pages/AdminPanel'));
const Profile         = lazy(() => import('./pages/Profile'));
const NotFound        = lazy(() => import('./pages/NotFound'));
const ServerError     = lazy(() => import('./pages/ServerError'));
const TermsOfService  = lazy(() => import('./pages/TermsOfService'));
const PrivacyPolicy   = lazy(() => import('./pages/PrivacyPolicy'));

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <Router>
            <Navbar />
            <VerificationBanner />
            <Suspense fallback={<LoadingSpinner />}>
              <Routes>
                {/* Public */}
                <Route path="/"                           element={<Home />} />
                <Route path="/login"                      element={<Login />} />
                <Route path="/register"                   element={<Register />} />
                <Route path="/forgot-password"            element={<ForgotPassword />} />
                <Route path="/reset-password/:token"      element={<ResetPassword />} />
                <Route path="/verify-email/:token"        element={<VerifyEmail />} />
                <Route path="/properties"                 element={<PropertyList />} />
                <Route path="/properties/:id"             element={<PropertyDetail />} />
                <Route path="/agents"                     element={<AgentList />} />
                <Route path="/agents/:id"                 element={<AgentProfile />} />
                <Route path="/terms"                      element={<TermsOfService />} />
                <Route path="/privacy"                    element={<PrivacyPolicy />} />
                <Route path="/500"                        element={<ServerError />} />

                {/* Protected: any logged-in user */}
                <Route path="/favorites" element={
                  <ProtectedRoute><Favorites /></ProtectedRoute>
                } />
                <Route path="/profile" element={
                  <ProtectedRoute><Profile /></ProtectedRoute>
                } />

                {/* Protected: seller / agent / admin */}
                <Route path="/dashboard" element={
                  <ProtectedRoute roles={['agent','seller','admin']}><Dashboard /></ProtectedRoute>
                } />
                <Route path="/dashboard/add" element={
                  <ProtectedRoute roles={['agent','seller','admin']}><AddEditProperty /></ProtectedRoute>
                } />
                <Route path="/dashboard/edit/:id" element={
                  <ProtectedRoute roles={['agent','seller','admin']}><AddEditProperty /></ProtectedRoute>
                } />

                {/* Protected: admin only */}
                <Route path="/admin" element={
                  <ProtectedRoute roles={['admin']}><AdminPanel /></ProtectedRoute>
                } />

                {/* 404 fallback */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </Router>
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
