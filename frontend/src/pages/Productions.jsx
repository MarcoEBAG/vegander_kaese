import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { 
  Plus, 
  MagnifyingGlass, 
  Trash,
  ClipboardText,
  ArrowRight,
  FilePdf
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Productions() {
  const [productions, setProductions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedProduction, setSelectedProduction] = useState(null);

  useEffect(() => {
    fetchProductions();
  }, []);

  const fetchProductions = async () => {
    try {
      const response = await axios.get(`${API}/productions`);
      setProductions(response.data);
    } catch (error) {
      toast.error("Fehler beim Laden der Produktionen");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProduction = async () => {
    if (!selectedProduction) return;
    try {
      await axios.delete(`${API}/productions/${selectedProduction.id}`);
      toast.success("Produktion gelöscht");
      setShowDeleteDialog(false);
      setSelectedProduction(null);
      fetchProductions();
    } catch (error) {
      toast.error("Fehler beim Löschen der Produktion");
      console.error(error);
    }
  };

  const handleExportPdf = async (production) => {
    try {
      const response = await axios.get(`${API}/productions/${production.id}/pdf`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Protokoll_${production.recipe_name.replace(/\s+/g, '_')}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("PDF wird heruntergeladen");
    } catch (error) {
      toast.error("Fehler beim PDF-Export");
      console.error(error);
    }
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      in_progress: { label: "In Bearbeitung", className: "bg-amber-100 text-amber-800 hover:bg-amber-100" },
      completed: { label: "Abgeschlossen", className: "bg-green-100 text-green-800 hover:bg-green-100" },
      cancelled: { label: "Abgebrochen", className: "bg-red-100 text-red-800 hover:bg-red-100" }
    };
    const config = statusMap[status] || { label: status, className: "bg-gray-100 text-gray-800" };
    return <Badge className={config.className}>{config.label}</Badge>;
  };

  const filteredProductions = productions.filter(prod => {
    const matchesSearch = prod.recipe_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || prod.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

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
    <div className="page-container" data-testid="productions-page">
      <div className="page-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Produktionen & Protokolle</h1>
          <p className="page-subtitle">Verfolgen Sie Ihre Käseproduktionen</p>
        </div>
        <Link to="/neue-produktion">
          <Button 
            className="bg-[#7B8B6F] hover:bg-[#65735B] text-white rounded-full"
            data-testid="new-production-button"
          >
            <Plus size={18} className="mr-2" />
            Neue Produktion
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <MagnifyingGlass size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#515A6E]" />
          <Input
            placeholder="Produktionen suchen..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 border-[#EAE6DF] focus:border-[#7B8B6F] focus:ring-[#7B8B6F]/20"
            data-testid="production-search-input"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger 
            className="w-full sm:w-48 border-[#EAE6DF]"
            data-testid="status-filter-trigger"
          >
            <SelectValue placeholder="Status filtern" />
          </SelectTrigger>
          <SelectContent className="bg-white">
            <SelectItem value="all">Alle Status</SelectItem>
            <SelectItem value="in_progress">In Bearbeitung</SelectItem>
            <SelectItem value="completed">Abgeschlossen</SelectItem>
            <SelectItem value="cancelled">Abgebrochen</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Productions List */}
      {filteredProductions.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <ClipboardText size={48} className="empty-state-icon" weight="duotone" />
            <h3>Keine Produktionen gefunden</h3>
            <p>Starten Sie Ihre erste Käseproduktion</p>
            <Link to="/neue-produktion">
              <Button 
                className="bg-[#7B8B6F] hover:bg-[#65735B] text-white rounded-full"
                data-testid="start-first-production-button"
              >
                <Plus size={18} className="mr-2" />
                Produktion starten
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rezept</th>
                  <th>Menge</th>
                  <th>Status</th>
                  <th>Protokoll-Einträge</th>
                  <th>Erstellt am</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filteredProductions.map((production, index) => (
                  <tr 
                    key={production.id} 
                    className={`animate-fade-in-up stagger-${(index % 5) + 1}`}
                    data-testid={`production-row-${production.id}`}
                  >
                    <td className="font-medium">{production.recipe_name}</td>
                    <td>{production.target_amount}g</td>
                    <td>{getStatusBadge(production.status)}</td>
                    <td>
                      <span className="bg-[#FBF9F6] px-2 py-1 rounded text-sm">
                        {production.log_entries?.length || 0} Einträge
                      </span>
                    </td>
                    <td className="text-[#515A6E]">
                      {new Date(production.created_at).toLocaleDateString('de-DE', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <Link to={`/produktionen/${production.id}`}>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="text-[#7B8B6F] hover:text-[#65735B]"
                            data-testid={`view-production-${production.id}`}
                          >
                            <ArrowRight size={18} />
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleExportPdf(production)}
                          className="text-[#D4A373] hover:text-[#C09366]"
                          data-testid={`export-pdf-${production.id}`}
                        >
                          <FilePdf size={18} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedProduction(production);
                            setShowDeleteDialog(true);
                          }}
                          className="text-red-500 hover:text-red-600"
                          data-testid={`delete-production-${production.id}`}
                        >
                          <Trash size={18} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Produktion löschen?</AlertDialogTitle>
            <AlertDialogDescription>
              Möchten Sie die Produktion "{selectedProduction?.recipe_name}" wirklich löschen? 
              Alle zugehörigen Protokoll-Einträge werden ebenfalls gelöscht.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="cancel-delete-production">Abbrechen</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteProduction}
              className="bg-red-500 hover:bg-red-600"
              data-testid="confirm-delete-production"
            >
              Löschen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
