import { useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { 
  House, 
  BookOpen, 
  Flask, 
  ClipboardText,
  Cheese
} from "@phosphor-icons/react";
import { ReminderBell } from "@/components/Reminders";
import { 
  registerServiceWorker, 
  requestPushPermission, 
  startReminderChecker 
} from "@/utils/serviceWorker";

// Pages
import Dashboard from "@/pages/Dashboard";
import Recipes from "@/pages/Recipes";
import RecipeDetail from "@/pages/RecipeDetail";
import NewProduction from "@/pages/NewProduction";
import Productions from "@/pages/Productions";
import ProductionDetail from "@/pages/ProductionDetail";

const Sidebar = () => {
  return (
    <aside className="sidebar no-print">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <Cheese size={24} weight="fill" />
          </div>
          <span>Käserei</span>
        </div>
      </div>
      <nav className="sidebar-nav">
        <NavLink 
          to="/" 
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          data-testid="nav-dashboard"
          end
        >
          <House size={22} weight="duotone" className="nav-icon" />
          <span>Dashboard</span>
        </NavLink>
        <NavLink 
          to="/rezepte" 
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          data-testid="nav-recipes"
        >
          <BookOpen size={22} weight="duotone" className="nav-icon" />
          <span>Rezepte</span>
        </NavLink>
        <NavLink 
          to="/neue-produktion" 
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          data-testid="nav-new-production"
        >
          <Flask size={22} weight="duotone" className="nav-icon" />
          <span>Neue Produktion</span>
        </NavLink>
        <NavLink 
          to="/produktionen" 
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          data-testid="nav-productions"
        >
          <ClipboardText size={22} weight="duotone" className="nav-icon" />
          <span>Protokolle</span>
        </NavLink>
      </nav>
      <div className="mt-auto p-4 border-t border-[#EAE6DF]">
        <div className="flex items-center justify-center">
          <ReminderBell />
        </div>
      </div>
    </aside>
  );
};

function App() {
  useEffect(() => {
    // Register Service Worker and set up notifications
    const setupNotifications = async () => {
      await registerServiceWorker();
      await requestPushPermission();
      // Check reminders every minute
      startReminderChecker(60000);
    };
    
    setupNotifications();
  }, []);

  return (
    <BrowserRouter>
      <div className="app-layout">
        <Sidebar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/rezepte" element={<Recipes />} />
            <Route path="/rezepte/:id" element={<RecipeDetail />} />
            <Route path="/neue-produktion" element={<NewProduction />} />
            <Route path="/produktionen" element={<Productions />} />
            <Route path="/produktionen/:id" element={<ProductionDetail />} />
          </Routes>
        </main>
        <Toaster position="top-right" richColors />
      </div>
    </BrowserRouter>
  );
}

export default App;
