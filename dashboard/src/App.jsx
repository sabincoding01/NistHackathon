import React, { useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  useSearchParams,
} from "react-router-dom";
import NavBar from "./components/Navbar/NavBar";
import Footer from "./components/Navbar/Footer";
import { useAuth } from "./context/AuthContext";

import Dashboard from "./pages/Dashboard";
import WaterIntake from "./pages/WaterIntake";
import Exercise from "./pages/Exercise";
import Tips from "./pages/Tips";
import AmbulanceForm from "./components/AmbulanceForm";

import Tracking from "./pages/Tracking";
import SymptomChecker from "./pages/SymptomChecker";
import Scanner from "./pages/Scanner";

// Wrapper component to handle URL parameters
function AppContent() {
  const [searchParams] = useSearchParams();
  const { login } = useAuth();

  useEffect(() => {
    // Check for token and user in URL parameters (from login redirect)
    const tokenParam = searchParams.get("token");
    const userParam = searchParams.get("user");

    if (tokenParam && userParam) {
      try {
        // Decode the user data from base64
        const decodedUser = JSON.parse(atob(decodeURIComponent(userParam)));
        login(decodedUser, decodeURIComponent(tokenParam));

        // Clean up URL parameters
        window.history.replaceState(
          {},
          document.title,
          window.location.pathname,
        );
      } catch (e) {
        console.error("Error processing login parameters:", e);
      }
    }
  }, [searchParams, login]);

  return (
    <>
      <NavBar />
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/water" element={<WaterIntake />} />
        <Route path="/exercise" element={<Exercise />} />
        <Route path="/tips" element={<Tips />} />
        <Route path="/tracking" element={<Tracking />} />
        <Route path="/ambulance-booking" element={<AmbulanceForm />} />
        <Route path="/symptom-checker" element={<SymptomChecker />} />
        <Route path="/scanner" element={<Scanner />} />
      </Routes>
      <Footer />
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
