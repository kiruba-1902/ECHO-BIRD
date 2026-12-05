import React from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { AppProvider } from "@/context/AppContext";
import { ToastProvider } from "@/context/ToastContext";
import { ToastContainer } from "@/components/Toast";
import { AppLayout } from "@/layouts/AppLayout";
import { OverviewPage } from "@/pages/OverviewPage";
import { ChatPage } from "@/pages/ChatPage";
import { LibraryPage } from "@/pages/LibraryPage";
import { DocumentsPage } from "@/pages/DocumentsPage";
import { KnowledgeGraphPage } from "@/pages/KnowledgeGraphPage";
import { ForgottenKnowledgePage } from "@/pages/ForgottenKnowledgePage";
import { DecisionsPage } from "@/pages/DecisionsPage";
import { AnalyticsPage } from "@/pages/AnalyticsPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { LoginPage } from "@/pages/LoginPage";
import { SignupPage } from "@/pages/SignupPage";
import { MEMORA_BACKEND_CONFIG } from "@/services/memoraApi";

function AppShellRoutes() {
  const location = useLocation();

  return (
    <AppLayout>
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18 }}
        >
          <Routes location={location}>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/documents" element={<DocumentsPage />} />
            <Route path="/graph" element={<KnowledgeGraphPage />} />
            <Route path="/forgotten" element={<ForgottenKnowledgePage />} />
            <Route path="/decisions" element={<DecisionsPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </AppLayout>
  );
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (MEMORA_BACKEND_CONFIG.mode === "simulated") {
    return <>{children}</>;
  }
  if (loading) {
    return (
      <div className="min-h-screen bg-bg-base text-text-muted flex items-center justify-center text-sm">
        Verifying session...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  return <>{children}</>;
}

function PublicAuthRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (MEMORA_BACKEND_CONFIG.mode === "simulated") {
    return <Navigate to="/" replace />;
  }
  if (loading) {
    return null;
  }
  if (user) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppProvider>
          <BrowserRouter>
            <Routes>
              <Route
                path="/login"
                element={
                  <PublicAuthRoute>
                    <LoginPage />
                  </PublicAuthRoute>
                }
              />
              <Route
                path="/signup"
                element={
                  <PublicAuthRoute>
                    <SignupPage />
                  </PublicAuthRoute>
                }
              />
              <Route
                path="/*"
                element={
                  <RequireAuth>
                    <AppShellRoutes />
                  </RequireAuth>
                }
              />
            </Routes>
            <ToastContainer />
          </BrowserRouter>
        </AppProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
