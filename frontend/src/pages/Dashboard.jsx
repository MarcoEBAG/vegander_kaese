import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { 
  BookOpen, 
  Flask, 
  CheckCircle, 
  Clock,
  Plus,
  ArrowRight,
  Bell,
  BellRinging
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Dashboard() {
  const [stats, setStats] = useState({
    recipe_count: 0,
    production_count: 0,
    in_progress: 0,
    completed: 0,
    pending_reminders: 0,
    recent_productions: [],
    upcoming_reminders: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/stats`);
      setStats(response.data);
    } catch (error) {
      console.error("Fehler beim Laden der Statistiken:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      in_progress: { label: "In Bearbeitung", variant: "warning" },
      completed: { label: "Abgeschlossen", variant: "success" },
      cancelled: { label: "Abgebrochen", variant: "destructive" }
    };
    const config = statusMap[status] || { label: status, variant: "secondary" };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="flex items-center justify-center h-64">
          <div className="text-muted-foreground">Laden...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container" data-testid="dashboard-page">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Übersicht über Ihre Käserei</p>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card animate-fade-in-up stagger-1" data-testid="stat-recipes">
          <div className="stat-icon primary">
            <BookOpen size={24} weight="duotone" />
          </div>
          <div className="stat-content">
            <h3>{stats.recipe_count}</h3>
            <p>Rezepte</p>
          </div>
        </div>
        
        <div className="stat-card animate-fade-in-up stagger-2" data-testid="stat-productions">
          <div className="stat-icon secondary">
            <Flask size={24} weight="duotone" />
          </div>
          <div className="stat-content">
            <h3>{stats.production_count}</h3>
            <p>Produktionen</p>
          </div>
        </div>
        
        <div className="stat-card animate-fade-in-up stagger-3" data-testid="stat-in-progress">
          <div className="stat-icon warning">
            <Clock size={24} weight="duotone" />
          </div>
          <div className="stat-content">
            <h3>{stats.in_progress}</h3>
            <p>In Bearbeitung</p>
          </div>
        </div>
        
        <div className="stat-card animate-fade-in-up stagger-4" data-testid="stat-completed">
          <div className="stat-icon success">
            <CheckCircle size={24} weight="duotone" />
          </div>
          <div className="stat-content">
            <h3>{stats.completed}</h3>
            <p>Abgeschlossen</p>
          </div>
        </div>

        <div className="stat-card animate-fade-in-up stagger-5" data-testid="stat-reminders">
          <div className="stat-icon" style={{ background: 'rgba(212, 163, 115, 0.1)', color: '#D4A373' }}>
            {stats.pending_reminders > 0 ? (
              <BellRinging size={24} weight="fill" className="animate-pulse" />
            ) : (
              <Bell size={24} weight="duotone" />
            )}
          </div>
          <div className="stat-content">
            <h3>{stats.pending_reminders}</h3>
            <p>Erinnerungen</p>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="card animate-fade-in-up stagger-5">
          <div className="card-body">
            <h3 className="text-xl font-medium text-[#2D3748] mb-4" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
              Schnellaktionen
            </h3>
            <div className="flex flex-wrap gap-3">
              <Link to="/neue-produktion">
                <Button className="bg-[#7B8B6F] hover:bg-[#65735B] text-white rounded-full" data-testid="quick-new-production">
                  <Plus size={18} className="mr-2" />
                  Neue Produktion
                </Button>
              </Link>
              <Link to="/rezepte">
                <Button variant="outline" className="rounded-full border-[#EAE6DF] hover:border-[#7B8B6F] hover:text-[#7B8B6F]" data-testid="quick-recipes">
                  <BookOpen size={18} className="mr-2" />
                  Rezepte verwalten
                </Button>
              </Link>
            </div>
          </div>
        </div>

        <div className="card animate-fade-in-up stagger-5">
          <div className="card-body">
            <div 
              className="h-32 rounded-lg bg-cover bg-center relative overflow-hidden"
              style={{ 
                backgroundImage: `url(https://images.unsplash.com/photo-1769255484888-e2c82fc1238c?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxODF8MHwxfHNlYXJjaHwxfHxhbG1vbmRzJTIwcHJlcGFyYXRpb258ZW58MHx8fHwxNzc0MTcyMDM1fDA&ixlib=rb-4.1.0&q=85)` 
              }}
            >
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
              <div className="absolute bottom-4 left-4 text-white">
                <p className="text-sm font-medium opacity-90">Tipp des Tages</p>
                <p className="text-xs opacity-75">Mandeln 12-24h einweichen für beste Ergebnisse</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Productions */}
      <div className="card animate-fade-in-up">
        <div className="card-header">
          <h2 className="card-title">Aktuelle Produktionen</h2>
          <Link to="/produktionen">
            <Button variant="ghost" size="sm" className="text-[#7B8B6F] hover:text-[#65735B]" data-testid="view-all-productions">
              Alle anzeigen
              <ArrowRight size={16} className="ml-1" />
            </Button>
          </Link>
        </div>
        <div className="card-body p-0">
          {stats.recent_productions.length === 0 ? (
            <div className="empty-state">
              <Flask size={48} className="empty-state-icon" weight="duotone" />
              <h3>Keine Produktionen</h3>
              <p>Starten Sie Ihre erste Käseproduktion</p>
              <Link to="/neue-produktion">
                <Button className="bg-[#7B8B6F] hover:bg-[#65735B] text-white rounded-full" data-testid="start-first-production">
                  <Plus size={18} className="mr-2" />
                  Produktion starten
                </Button>
              </Link>
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Rezept</th>
                    <th>Menge</th>
                    <th>Status</th>
                    <th>Erstellt</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recent_productions.map((production) => (
                    <tr key={production.id} data-testid={`production-row-${production.id}`}>
                      <td className="font-medium">{production.recipe_name}</td>
                      <td>{production.target_amount}g</td>
                      <td>{getStatusBadge(production.status)}</td>
                      <td className="text-[#515A6E]">
                        {new Date(production.created_at).toLocaleDateString('de-DE')}
                      </td>
                      <td>
                        <Link to={`/produktionen/${production.id}`}>
                          <Button variant="ghost" size="sm" data-testid={`view-production-${production.id}`}>
                            <ArrowRight size={16} />
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Upcoming Reminders */}
      {stats.upcoming_reminders && stats.upcoming_reminders.length > 0 && (
        <div className="card animate-fade-in-up mt-6">
          <div className="card-header">
            <h2 className="card-title flex items-center gap-2">
              <Bell size={20} className="text-[#D4A373]" />
              Anstehende Erinnerungen
            </h2>
          </div>
          <div className="card-body">
            <div className="space-y-3">
              {stats.upcoming_reminders.map((reminder) => {
                const isDue = new Date(reminder.due_at) <= new Date();
                return (
                  <div 
                    key={reminder.id}
                    className={`flex items-center gap-4 p-3 rounded-lg ${
                      isDue ? 'bg-amber-50 border border-amber-200' : 'bg-[#FBF9F6]'
                    }`}
                    data-testid={`dashboard-reminder-${reminder.id}`}
                  >
                    {isDue ? (
                      <BellRinging size={20} className="text-amber-500 animate-pulse flex-shrink-0" />
                    ) : (
                      <Clock size={20} className="text-[#7B8B6F] flex-shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className={`font-medium ${isDue ? 'text-amber-800' : 'text-[#2D3748]'}`}>
                        {reminder.title}
                      </p>
                      <p className="text-sm text-[#515A6E]">
                        {new Date(reminder.due_at).toLocaleDateString('de-DE', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                    {isDue && (
                      <span className="text-xs font-medium text-amber-600 bg-amber-100 px-2 py-1 rounded">
                        Fällig!
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
