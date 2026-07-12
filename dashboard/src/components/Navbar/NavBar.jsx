import React, { useState, useRef, useEffect } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Droplets, Dumbbell, ChevronDown,
  Menu, X, Moon, Sun, User, LogOut, Settings,
} from "lucide-react";
import { MdQrCodeScanner } from "react-icons/md";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import NotificationBell from "../NotificationBell";

// ─── Nav structure ────────────────────────────────────────────────────────────
const PRIMARY = [
  { to: "/",        label: "Dashboard", icon: "📊", end: true },
  { to: "/water",   label: "Water",     icon: "💧" },
  { to: "/exercise",label: "Exercise",  icon: "🏋️" },
];

const HEALTH_MENU = [
  { to: "/sleep",     icon: "🌙", label: "Sleep Tracker",   desc: "Monitor your sleep patterns" },
  { to: "/bmi",       icon: "⚖️", label: "BMI Calculator",  desc: "Track your body mass index" },
  { to: "/mood",      icon: "😊", label: "Mood Tracker",    desc: "Log your daily mood" },
  { to: "/goals",     icon: "🎯", label: "Health Goals",    desc: "Set and track your targets" },
  { to: "/medicines", icon: "💊", label: "Medicines",       desc: "Manage expiry & reminders" },
  { to: "/tips",      icon: "💡", label: "Wellness Tips",   desc: "AI personalised advice" },
];

const SERVICES_MENU = [
  { to: "/symptom-checker",   icon: "🩺", label: "AI Symptom Checker",  desc: "Get instant health insights" },
  { to: "/ambulance-booking", icon: "🚑", label: "Ambulance Booking",   desc: "Emergency services near you" },
  { to: "/smartwatch",        icon: "⌚", label: "Smartwatch Sync",     desc: "Connect Google Fit & watch data" },
  { to: "/scanner",           icon: "📷", label: "QR Scanner",          desc: "Scan medicine barcodes" },
];

export default function NavBar() {
  const { user, logout } = useAuth();
  const { dark, toggle: toggleDark } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [healthOpen, setHealthOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutModal, setLogoutModal] = useState(false);

  const healthRef   = useRef(null);
  const servicesRef = useRef(null);
  const profileRef  = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const h = (e) => {
      if (!healthRef.current?.contains(e.target))   setHealthOpen(false);
      if (!servicesRef.current?.contains(e.target)) setServicesOpen(false);
      if (!profileRef.current?.contains(e.target))  setProfileOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  // Close mobile on route change
  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  const closeAll = () => {
    setMobileOpen(false); setHealthOpen(false);
    setServicesOpen(false); setProfileOpen(false);
  };

  const confirmLogout = async () => {
    setLogoutModal(false);
    await logout();
    navigate("/login");
  };

  // Check if any child route is active
  const healthActive = HEALTH_MENU.some(l => location.pathname === l.to);
  const servicesActive = SERVICES_MENU.some(l => location.pathname === l.to);

  const avatar = user?.photoURL
    ? <img src={user.photoURL} alt="avatar" className="w-8 h-8 rounded-full object-cover ring-2 ring-green-300" />
    : (
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-green-700 flex items-center justify-center text-white text-sm font-bold shadow-md">
        {user?.name?.[0]?.toUpperCase() || "U"}
      </div>
    );

  return (
    <>
      {/* ── Main bar ── */}
      <nav className="bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border-b border-gray-200 dark:border-gray-800 sticky top-0 z-40 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">

            {/* Logo */}
            <NavLink to="/" onClick={closeAll} className="flex items-center gap-2.5 shrink-0 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-green-500 to-green-700 flex items-center justify-center text-white text-lg shadow-md group-hover:shadow-green-200 transition-shadow">
                🌿
              </div>
              <div className="hidden sm:block leading-tight">
                <p className="text-green-700 dark:text-green-400 font-extrabold text-base tracking-tight">Eco-Vital</p>
                <p className="text-green-400 dark:text-green-600 text-[10px] font-medium -mt-0.5">HealthCare</p>
              </div>
            </NavLink>

            {/* ── Desktop navigation ── */}
            <div className="hidden lg:flex items-center gap-1">

              {/* Primary links */}
              {PRIMARY.map((l) => (
                <NavLink key={l.to} to={l.to} end={l.end}
                  className={({ isActive }) =>
                    `flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-150 ${
                      isActive
                        ? "bg-green-50 dark:bg-green-900/40 text-green-700 dark:text-green-400"
                        : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white"
                    }`
                  }
                >
                  <span className="text-sm">{l.icon}</span>
                  {l.label}
                </NavLink>
              ))}

              {/* Divider */}
              <div className="w-px h-5 bg-gray-200 dark:bg-gray-700 mx-1" />

              {/* Health & Wellness dropdown */}
              <div ref={healthRef} className="relative">
                <button
                  onClick={() => { setHealthOpen(!healthOpen); setServicesOpen(false); }}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-150 ${
                    healthOpen || healthActive
                      ? "bg-green-50 dark:bg-green-900/40 text-green-700 dark:text-green-400"
                      : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  <span className="text-sm">❤️</span>
                  Health
                  <ChevronDown size={14} className={`transition-transform duration-200 ${healthOpen ? "rotate-180" : ""}`} />
                </button>

                {healthOpen && (
                  <div className="absolute left-0 top-full mt-2 w-72 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-2xl z-50 p-2">
                    <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider px-3 pt-1 pb-2">
                      Health & Wellness
                    </p>
                    <div className="grid grid-cols-2 gap-1">
                      {HEALTH_MENU.map((item) => (
                        <NavLink key={item.to} to={item.to}
                          onClick={() => setHealthOpen(false)}
                          className={({ isActive }) =>
                            `flex items-start gap-2.5 p-2.5 rounded-xl transition-all duration-150 group ${
                              isActive
                                ? "bg-green-50 dark:bg-green-900/40"
                                : "hover:bg-gray-50 dark:hover:bg-gray-800"
                            }`
                          }
                        >
                          <span className="text-xl mt-0.5">{item.icon}</span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-gray-800 dark:text-gray-100 leading-tight">{item.label}</p>
                            <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5 leading-tight">{item.desc}</p>
                          </div>
                        </NavLink>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Services dropdown */}
              <div ref={servicesRef} className="relative">
                <button
                  onClick={() => { setServicesOpen(!servicesOpen); setHealthOpen(false); }}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-150 ${
                    servicesOpen || servicesActive
                      ? "bg-green-50 dark:bg-green-900/40 text-green-700 dark:text-green-400"
                      : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  <span className="text-sm">🛠️</span>
                  Services
                  <ChevronDown size={14} className={`transition-transform duration-200 ${servicesOpen ? "rotate-180" : ""}`} />
                </button>

                {servicesOpen && (
                  <div className="absolute left-0 top-full mt-2 w-72 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-2xl z-50 p-2">
                    <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider px-3 pt-1 pb-2">
                      Services
                    </p>
                    {SERVICES_MENU.map((item) => (
                      <NavLink key={item.to} to={item.to}
                        onClick={() => setServicesOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 ${
                            isActive
                              ? "bg-green-50 dark:bg-green-900/40"
                              : "hover:bg-gray-50 dark:hover:bg-gray-800"
                          }`
                        }
                      >
                        <span className="text-2xl w-8 flex-shrink-0 text-center">{item.icon}</span>
                        <div>
                          <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">{item.label}</p>
                          <p className="text-[11px] text-gray-400 dark:text-gray-500">{item.desc}</p>
                        </div>
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* ── Right side actions ── */}
            <div className="flex items-center gap-1">
              {/* Dark mode */}
              <button onClick={toggleDark}
                className="p-2 rounded-xl text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                aria-label="Toggle theme"
              >
                {dark ? <Sun size={18} className="text-yellow-400" /> : <Moon size={18} />}
              </button>

              {/* Notifications */}
              <NotificationBell />

              {/* Profile — desktop */}
              <div ref={profileRef} className="hidden md:block relative ml-1">
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                >
                  {avatar}
                  <div className="hidden xl:block text-left max-w-28">
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-100 truncate leading-tight">{user?.name}</p>
                    <p className="text-[10px] text-gray-400 truncate leading-tight">{user?.email}</p>
                  </div>
                  <ChevronDown size={13} className={`text-gray-400 transition-transform duration-200 ${profileOpen ? "rotate-180" : ""}`} />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-2xl z-50 overflow-hidden">
                    {/* User info header */}
                    <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                      {avatar}
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{user?.name}</p>
                        <p className="text-xs text-gray-400 truncate">{user?.email}</p>
                      </div>
                    </div>
                    <div className="p-1.5">
                      <NavLink to="/profile" onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition font-medium"
                      >
                        <User size={16} className="text-gray-400" /> My Profile
                      </NavLink>
                      <NavLink to="/goals" onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition font-medium"
                      >
                        <Settings size={16} className="text-gray-400" /> Health Goals
                      </NavLink>
                      <div className="h-px bg-gray-100 dark:bg-gray-800 my-1" />
                      <button
                        onClick={() => { setProfileOpen(false); setLogoutModal(true); }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition font-medium text-left"
                      >
                        <LogOut size={16} /> Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Hamburger — mobile */}
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="lg:hidden p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition ml-1"
                aria-label="Menu"
              >
                {mobileOpen
                  ? <X size={22} className="text-gray-700 dark:text-gray-300" />
                  : <Menu size={22} className="text-gray-700 dark:text-gray-300" />}
              </button>
            </div>
          </div>
        </div>

        {/* ── Mobile menu ── */}
        <div className={`lg:hidden transition-all duration-300 ease-in-out overflow-hidden ${mobileOpen ? "max-h-screen opacity-100" : "max-h-0 opacity-0"}`}>
          <div className="border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3 space-y-1">

            {/* Primary */}
            {PRIMARY.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? "bg-green-50 dark:bg-green-900/40 text-green-700 dark:text-green-400"
                      : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                  }`
                }
              >
                <span className="text-lg">{l.icon}</span> {l.label}
              </NavLink>
            ))}

            {/* Health section */}
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-3 pt-3 pb-1">Health & Wellness</p>
            {HEALTH_MENU.map((l) => (
              <NavLink key={l.to} to={l.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? "bg-green-50 dark:bg-green-900/40 text-green-700 dark:text-green-400"
                      : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                  }`
                }
              >
                <span className="text-lg">{l.icon}</span> {l.label}
              </NavLink>
            ))}

            {/* Services section */}
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-3 pt-3 pb-1">Services</p>
            {SERVICES_MENU.map((l) => (
              <NavLink key={l.to} to={l.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? "bg-green-50 dark:bg-green-900/40 text-green-700 dark:text-green-400"
                      : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                  }`
                }
              >
                <span className="text-lg">{l.icon}</span> {l.label}
              </NavLink>
            ))}

            {/* User footer */}
            <div className="border-t border-gray-100 dark:border-gray-800 mt-2 pt-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                {avatar}
                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">{user?.name}</p>
                  <p className="text-xs text-gray-400 truncate max-w-40">{user?.email}</p>
                </div>
              </div>
              <button
                onClick={() => { setLogoutModal(true); setMobileOpen(false); }}
                className="flex items-center gap-1.5 text-sm text-red-500 font-semibold px-3 py-1.5 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 transition"
              >
                <LogOut size={15} /> Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-30 lg:hidden" onClick={closeAll} />
      )}

      {/* QR FAB */}
      <button
        onClick={() => { navigate("/scanner"); closeAll(); }}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-gradient-to-br from-indigo-500 to-indigo-700 hover:from-indigo-600 hover:to-indigo-800 text-white rounded-2xl shadow-xl hover:shadow-indigo-200 hover:scale-110 active:scale-95 transition-all duration-200 flex items-center justify-center group"
        aria-label="QR Scanner"
      >
        <MdQrCodeScanner className="text-2xl group-hover:rotate-12 transition-transform duration-200" />
        <span className="absolute right-16 bg-gray-900/90 text-white text-xs px-3 py-1.5 rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap hidden sm:block shadow-lg">
          QR Scanner
        </span>
        <span className="absolute inset-0 rounded-2xl border-2 border-indigo-400 animate-ping opacity-20" />
      </button>

      {/* Logout modal */}
      {logoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 p-6 w-full max-w-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                <LogOut size={18} className="text-red-500" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 dark:text-white">Sign Out</h3>
                <p className="text-xs text-gray-400">You'll need to sign in again</p>
              </div>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-5">
              Are you sure you want to sign out of Eco-Vital?
            </p>
            <div className="flex gap-3">
              <button onClick={() => setLogoutModal(false)}
                className="flex-1 py-2.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 rounded-xl text-sm font-semibold hover:bg-gray-200 dark:hover:bg-gray-700 transition"
              >
                Cancel
              </button>
              <button onClick={confirmLogout}
                className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl text-sm font-semibold transition shadow-sm"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
