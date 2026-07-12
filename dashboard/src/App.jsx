import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import NavBar from "./components/Navbar/NavBar";
import Footer from "./components/Navbar/Footer";
import { useAuth } from "./context/AuthContext";
import ErrorBoundary from "./components/ErrorBoundary";

import Login      from "./pages/Login";
import Dashboard  from "./pages/Dashboard";
import WaterIntake from "./pages/WaterIntake";
import Exercise   from "./pages/Exercise";
import Tips       from "./pages/Tips";
import Sleep      from "./pages/Sleep";
import BMI        from "./pages/BMI";
import Mood       from "./pages/Mood";
import Goals      from "./pages/Goals";
import Profile    from "./pages/Profile";
import Medicines  from "./pages/Medicines";
import AmbulanceForm from "./components/AmbulanceForm";
import Tracking   from "./pages/Tracking";
import SymptomChecker from "./pages/SymptomChecker";
import Scanner    from "./pages/Scanner";
import Smartwatch from "./pages/Smartwatch";

function ProtectedRoute({ children }) {
  const { user, isInitialized } = useAuth();
  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-green-50 dark:bg-gray-900">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-green-200 border-t-green-600 rounded-full animate-spin" />
          <p className="text-green-600 font-semibold text-sm">Loading…</p>
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AppContent() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 transition-colors duration-200">
      {user && <NavBar />}
      <ErrorBoundary>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/"                  element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/water"             element={<ProtectedRoute><WaterIntake /></ProtectedRoute>} />
          <Route path="/exercise"          element={<ProtectedRoute><Exercise /></ProtectedRoute>} />
          <Route path="/medicines"         element={<ProtectedRoute><Medicines /></ProtectedRoute>} />
          <Route path="/sleep"             element={<ProtectedRoute><Sleep /></ProtectedRoute>} />
          <Route path="/bmi"               element={<ProtectedRoute><BMI /></ProtectedRoute>} />
          <Route path="/mood"              element={<ProtectedRoute><Mood /></ProtectedRoute>} />
          <Route path="/goals"             element={<ProtectedRoute><Goals /></ProtectedRoute>} />
          <Route path="/tips"              element={<ProtectedRoute><Tips /></ProtectedRoute>} />
          <Route path="/profile"           element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/symptom-checker"   element={<ProtectedRoute><SymptomChecker /></ProtectedRoute>} />
          <Route path="/ambulance-booking" element={<ProtectedRoute><AmbulanceForm /></ProtectedRoute>} />
          <Route path="/tracking"          element={<ProtectedRoute><Tracking /></ProtectedRoute>} />
          <Route path="/scanner"           element={<ProtectedRoute><Scanner /></ProtectedRoute>} />
          <Route path="/smartwatch"        element={<ProtectedRoute><Smartwatch /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ErrorBoundary>
      {user && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
