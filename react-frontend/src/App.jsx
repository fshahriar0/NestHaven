import { lazy, Suspense, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/Navbar';
import VerificationBanner from './components/VerificationBanner';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import LoadingSpinner from './components/LoadingSpinner';
import LoadingScreen from './components/LoadingScreen';
import AIAssistant from './components/AIAssistant';
import CustomCursor from './components/CustomCursor';
import ScrollProgress from './components/ScrollProgress';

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

const pageVariants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.25, 0.4, 0.25, 1] } },
  exit:    { opacity: 0, y: -8, transition: { duration: 0.2, ease: [0.25, 0.4, 0.25, 1] } },
};

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={location.pathname} variants={pageVariants} initial="initial" animate="animate" exit="exit">
        <Suspense fallback={<LoadingSpinner />}>
          <Routes location={location}>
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
            <Route path="/favorites" element={<ProtectedRoute><Favorites /></ProtectedRoute>} />
            <Route path="/profile"   element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/dashboard" element={<ProtectedRoute roles={['agent','seller','admin']}><Dashboard /></ProtectedRoute>} />
            <Route path="/dashboard/add" element={<ProtectedRoute roles={['agent','seller','admin']}><AddEditProperty /></ProtectedRoute>} />
            <Route path="/dashboard/edit/:id" element={<ProtectedRoute roles={['agent','seller','admin']}><AddEditProperty /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminPanel /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </motion.div>
    </AnimatePresence>
  );
}

function AppShell() {
  return (
    <>
      <Navbar />
      <VerificationBanner />
      <AnimatedRoutes />
      <AIAssistant />
    </>
  );
}

export default function App() {
  const [showLoader, setShowLoader] = useState(
    () => !sessionStorage.getItem('nh_loaded')
  );

  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          {showLoader && (
            <LoadingScreen onComplete={() => {
              sessionStorage.setItem('nh_loaded', '1');
              setShowLoader(false);
            }} />
          )}
          <ScrollProgress />
          <CustomCursor />
          <Router>
            <AppShell />
          </Router>
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
