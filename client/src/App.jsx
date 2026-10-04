import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Providers
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { VehicleDataProvider } from './context/VehicleDataContext';
import ProtectedRoute from './components/auth/ProtectedRoute';

// Public Showcase Pages
import Home from './pages/Home';
import Features from './pages/Features';
import Solutions from './pages/Solutions';
import HowItWorks from './pages/HowItWorks';
import About from './pages/About';
import Contact from './pages/Contact';
import Login from './pages/Login';
import Register from './pages/Register';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';

// Enterprise Console Pages
import DashboardView from './pages/app/DashboardView';
import ScannerView from './pages/app/ScannerView';
import VehiclesView from './pages/app/VehiclesView';
import ParkingView from './pages/app/ParkingView';
import AccessControl from './pages/app/AccessControl';
import EntryExitView from './pages/app/EntryExitView';
import CamerasView from './pages/app/CamerasView';
import Alerts from './pages/app/Alerts';
import Settings from './pages/app/Settings';
import BillingView from './pages/app/BillingView';
import AnalyticsView from './pages/app/AnalyticsView';
import ReportsView from './pages/app/ReportsView';
import OrganizationsView from './pages/app/OrganizationsView';

const App = () => {
  return (
    <ToastProvider>
      <AuthProvider>
        <VehicleDataProvider>
          <BrowserRouter>
            <Routes>
              {/* =========================================================
                  PUBLIC ENTERPRISE MARKETING PAGES (UNPROTECTED)
              ========================================================== */}
              <Route path="/" element={<Home />} />
              <Route path="/features" element={<Features />} />
              <Route path="/solutions" element={<Solutions />} />
              <Route path="/how-it-works" element={<HowItWorks />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />

              {/* =========================================================
                  ENTERPRISE CONSOLE APPLICATION WORKSPACE (PROTECTED)
              ========================================================== */}
              <Route
                path="/app"
                element={
                  <ProtectedRoute>
                    <Navigate to="/app/dashboard" replace />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/app/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardView />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/app/scanner"
                element={
                  <ProtectedRoute>
                    <ScannerView />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/app/vehicles"
                element={
                  <ProtectedRoute>
                    <VehiclesView />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/app/parking"
                element={
                  <ProtectedRoute>
                    <ParkingView />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/app/access-control"
                element={
                  <ProtectedRoute>
                    <AccessControl />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/app/entry-exit"
                element={
                  <ProtectedRoute>
                    <EntryExitView />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/app/cameras"
                element={
                  <ProtectedRoute>
                    <CamerasView />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/app/alerts"
                element={
                  <ProtectedRoute>
                    <Alerts />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/app/reports"
                element={
                  <ProtectedRoute requiredRole="admin">
                    <ReportsView />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/app/settings"
                element={
                  <ProtectedRoute requiredRole="admin">
                    <Settings />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/app/billing"
                element={
                  <ProtectedRoute requiredRole="admin">
                    <BillingView />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/app/analytics"
                element={
                  <ProtectedRoute requiredRole="admin">
                    <AnalyticsView />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/app/organizations"
                element={
                  <ProtectedRoute requiredRole="admin">
                    <OrganizationsView />
                  </ProtectedRoute>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </VehicleDataProvider>
      </AuthProvider>
    </ToastProvider>
  );
};

export default App;