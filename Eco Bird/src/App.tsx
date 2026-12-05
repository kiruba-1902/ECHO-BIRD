import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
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
import { ForgotPasswordPage } from "@/pages/ForgotPasswordPage";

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

export default function App() {
  return (
    <ToastProvider>
      <AppProvider>
        <BrowserRouter>
          <Routes>
            <Route
              path="/login"
              element={
                <>
                  <LoginPage />
                  <ToastContainer />
                </>
              }
            />
            <Route
              path="/signup"
              element={
                <>
                  <SignupPage />
                  <ToastContainer />
                </>
              }
            />
            <Route
              path="/forgot-password"
              element={
                <>
                  <ForgotPasswordPage />
                  <ToastContainer />
                </>
              }
            />
            <Route path="/*" element={<AppShellRoutes />} />
          </Routes>
        </BrowserRouter>
      </AppProvider>
    </ToastProvider>
  );
}
