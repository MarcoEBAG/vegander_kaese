import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { 
  ArrowLeft, 
  FilePdf,
  Plus,
  Check,
  X,
  Clock,
  Thermometer,
  Drop,
  CalendarBlank,
  Trash,
  PencilSimple,
  CheckCircle,
  Bell,
  WifiHigh,
  ChartLine
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AddReminderDialog, RemindersList } from "@/components/Reminders";
import { SensorDataPanel, MQTTConfigDialog } from "@/components/SensorData";
import { SensorChart } from "@/components/SensorChart";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ProductionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [production, setProduction] = useState(null);
  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showLogDialog, setShowLogDialog] = useState(false);
  const [showMQTTDialog, setShowMQTTDialog] = useState(false);
  const [showReminderDialog, setShowReminderDialog] = useState(false);
  const [editingLog, setEditingLog] = useState(null);
  const [reminderRefresh, setReminderRefresh] = useState(0);
  const [logForm, setLogForm] = useState({
    step_number: 1,
    step_description: "",
    date: new Date().toISOString().split('T')[0],
    start_time: "",
    end_time: "",
    temperature: "",
    humidity: "",
    notes: "",
    completed: false
  });

  useEffect(() => {
    fetchProduction();
  }, [id]);

  const fetchProduction = async () => {
    try {
      const response = await axios.get(`${API}/productions/${id}`);
      setProduction(response.data);
      
      // Also fetch recipe for steps
      if (response.data.recipe_id) {
        try {
          const recipeResponse = await axios.get(`${API}/recipes/${response.data.recipe_id}`);
          setRecipe(recipeResponse.data);
        } catch (e) {
          console.log("Recipe not found or deleted");
        }
      }
    } catch (error) {
      toast.error("Fehler beim Laden der Produktion");
      console.error(error);
      navigate("/produktionen");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      await axios.put(`${API}/productions/${id}/status?status=${newStatus}`);
      toast.success("Status aktualisiert");
      fetchProduction();
    } catch (error) {
      toast.error("Fehler beim Aktualisieren des Status");
      console.error(error);
    }
  };

  const handleAddLog = async () => {
    if (!logForm.step_description || !logForm.start_time) {
      toast.error("Bitte füllen Sie die Pflichtfelder aus");
      return;
    }

    try {
      const logData = {
        ...logForm,
        temperature: logForm.temperature ? parseFloat(logForm.temperature) : null,
        humidity: logForm.humidity ? parseFloat(logForm.humidity) : null
      };

      if (editingLog) {
        await axios.put(`${API}/productions/${id}/logs/${editingLog.id}`, logData);
        toast.success("Eintrag aktualisiert");
      } else {
        await axios.post(`${API}/productions/${id}/logs`, logData);
        toast.success("Eintrag hinzugefügt");
      }
      
      setShowLogDialog(false);
      resetLogForm();
      fetchProduction();
    } catch (error) {
      toast.error("Fehler beim Speichern des Eintrags");
      console.error(error);
    }
  };

  const handleDeleteLog = async (logId) => {
    try {
      await axios.delete(`${API}/productions/${id}/logs/${logId}`);
      toast.success("Eintrag gelöscht");
      fetchProduction();
    } catch (error) {
      toast.error("Fehler beim Löschen des Eintrags");
      console.error(error);
    }
  };

  const handleEditLog = (log) => {
    setEditingLog(log);
    setLogForm({
      step_number: log.step_number,
      step_description: log.step_description,
      date: log.date,
      start_time: log.start_time,
      end_time: log.end_time || "",
      temperature: log.temperature?.toString() || "",
      humidity: log.humidity?.toString() || "",
      notes: log.notes || "",
      completed: log.completed
    });
    setShowLogDialog(true);
  };

  const handleExportPdf = async () => {
    try {
      const response = await axios.get(`${API}/productions/${id}/pdf`, {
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

  const resetLogForm = () => {
    setEditingLog(null);
    setLogForm({
      step_number: (production?.log_entries?.length || 0) + 1,
      step_description: "",
      date: new Date().toISOString().split('T')[0],
      start_time: "",
      end_time: "",
      temperature: "",
      humidity: "",
      notes: "",
      completed: false
    });
  };

  const openNewLogDialog = () => {
    resetLogForm();
    setShowLogDialog(true);
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      in_progress: { label: "In Bearbeitung", className: "bg-amber-100 text-amber-800" },
      completed: { label: "Abgeschlossen", className: "bg-green-100 text-green-800" },
      cancelled: { label: "Abgebrochen", className: "bg-red-100 text-red-800" }
    };
    const config = statusMap[status] || { label: status, className: "bg-gray-100 text-gray-800" };
    return <Badge className={config.className}>{config.label}</Badge>;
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

  if (!production) return null;

  return (
    <div className="page-container" data-testid="production-detail-page">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button
          variant="ghost"
          onClick={() => navigate("/produktionen")}
          className="p-2"
          data-testid="back-to-productions"
        >
          <ArrowLeft size={20} />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="page-title">{production.recipe_name}</h1>
            {getStatusBadge(production.status)}
          </div>
          <p className="page-subtitle">
            {production.target_amount}g • Erstellt am {new Date(production.created_at).toLocaleDateString('de-DE')}
          </p>
        </div>
        <div className="flex gap-2">
          <Select value={production.status} onValueChange={handleStatusChange}>
            <SelectTrigger 
              className="w-40 border-[#EAE6DF]"
              data-testid="status-select"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-white">
              <SelectItem value="in_progress">In Bearbeitung</SelectItem>
              <SelectItem value="completed">Abgeschlossen</SelectItem>
              <SelectItem value="cancelled">Abgebrochen</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            onClick={handleExportPdf}
            className="rounded-full border-[#D4A373] text-[#D4A373] hover:bg-[#D4A373]/10"
            data-testid="export-pdf-button"
          >
            <FilePdf size={18} className="mr-2" />
            PDF Export
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sidebar - Ingredients */}
        <div className="lg:col-span-1 space-y-6">
          {/* Ingredients */}
          <div className="card animate-fade-in-up">
            <div className="card-header">
              <h2 className="card-title">Zutaten</h2>
            </div>
            <div className="card-body">
              <div className="space-y-2">
                {production.ingredients.map((ing, index) => (
                  <div 
                    key={index}
                    className="flex items-center justify-between p-2 bg-[#FBF9F6] rounded-lg"
                    data-testid={`production-ingredient-${index}`}
                  >
                    <span className="text-sm font-medium text-[#2D3748]">{ing.name}</span>
                    <span className="text-sm text-[#7B8B6F]">{ing.amount} {ing.unit}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Notes */}
          {production.notes && (
            <div className="card animate-fade-in-up stagger-1">
              <div className="card-header">
                <h2 className="card-title">Notizen</h2>
              </div>
              <div className="card-body">
                <p className="text-sm text-[#515A6E] whitespace-pre-wrap">{production.notes}</p>
              </div>
            </div>
          )}

          {/* Sensor Data / MQTT */}
          <div className="card animate-fade-in-up stagger-2">
            <div className="card-header">
              <h2 className="card-title flex items-center gap-2">
                <WifiHigh size={18} className="text-[#7B8B6F]" />
                Sensordaten
              </h2>
            </div>
            <div className="card-body">
              <SensorDataPanel 
                productionId={id}
                onConfigClick={() => setShowMQTTDialog(true)}
              />
            </div>
          </div>

          {/* Reminders */}
          <div className="card animate-fade-in-up stagger-3">
            <div className="card-header">
              <h2 className="card-title flex items-center gap-2">
                <Bell size={18} className="text-[#D4A373]" />
                Erinnerungen
              </h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowReminderDialog(true)}
                className="border-[#D4A373] text-[#D4A373] hover:bg-[#D4A373]/10"
                data-testid="add-reminder-button"
              >
                <Plus size={14} className="mr-1" />
                Hinzufügen
              </Button>
            </div>
            <div className="card-body">
              <RemindersList 
                productionId={id} 
                onRefresh={() => setReminderRefresh(prev => prev + 1)}
                key={reminderRefresh}
              />
              {reminderRefresh === 0 && (
                <p className="text-sm text-[#515A6E] text-center py-4">
                  Erstellen Sie Erinnerungen für wichtige Schritte wie "Schimmel prüfen" oder "Käse wenden"
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Main Content - Sensor Chart & Protocol Log */}
        <div className="lg:col-span-2 space-y-6">
          {/* Sensor Chart */}
          <div className="card animate-fade-in-up">
            <div className="card-header">
              <h2 className="card-title flex items-center gap-2">
                <ChartLine size={20} className="text-[#D4A373]" />
                Temperatur & Luftfeuchtigkeit
              </h2>
            </div>
            <div className="card-body">
              <SensorChart productionId={id} />
            </div>
          </div>

          {/* Protocol Log */}
          <div className="card animate-fade-in-up">
            <div className="card-header">
              <h2 className="card-title">Produktionsprotokoll</h2>
              <Button
                onClick={openNewLogDialog}
                className="bg-[#7B8B6F] hover:bg-[#65735B] text-white rounded-full"
                data-testid="add-log-button"
              >
                <Plus size={16} className="mr-2" />
                Eintrag hinzufügen
              </Button>
            </div>
            <div className="card-body">
              {production.log_entries.length === 0 ? (
                <div className="text-center py-12">
                  <Clock size={48} className="text-[#D4A373] mx-auto mb-4" weight="duotone" />
                  <h3 
                    className="text-lg font-medium text-[#2D3748] mb-2"
                    style={{ fontFamily: "'Cormorant Garamond', serif" }}
                  >
                    Keine Protokoll-Einträge
                  </h3>
                  <p className="text-sm text-[#515A6E] mb-4">
                    Fügen Sie Ihren ersten Schritt hinzu, um die Produktion zu dokumentieren
                  </p>
                  <Button
                    onClick={openNewLogDialog}
                    variant="outline"
                    className="border-[#7B8B6F] text-[#7B8B6F]"
                    data-testid="add-first-log-button"
                  >
                    <Plus size={16} className="mr-2" />
                    Ersten Eintrag erstellen
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {production.log_entries
                    .sort((a, b) => a.step_number - b.step_number)
                    .map((log, index) => (
                    <div 
                      key={log.id}
                      className={`relative p-4 rounded-xl border ${
                        log.completed 
                          ? 'bg-green-50/50 border-green-200' 
                          : 'bg-[#FBF9F6] border-[#EAE6DF]'
                      }`}
                      data-testid={`log-entry-${log.id}`}
                    >
                      {/* Step Number Badge */}
                      <div className="absolute -left-3 -top-3">
                        <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                          log.completed 
                            ? 'bg-green-500 text-white' 
                            : 'bg-[#7B8B6F] text-white'
                        }`}>
                          {log.completed ? <Check size={16} /> : log.step_number}
                        </span>
                      </div>

                      <div className="ml-4">
                        {/* Header */}
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h4 className="font-medium text-[#2D3748]">{log.step_description}</h4>
                            <div className="flex items-center gap-4 mt-1 text-xs text-[#515A6E]">
                              <span className="flex items-center gap-1">
                                <CalendarBlank size={14} />
                                {log.date}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock size={14} />
                                {log.start_time}{log.end_time && ` - ${log.end_time}`}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditLog(log)}
                              className="h-8 w-8 p-0 text-[#515A6E] hover:text-[#2D3748]"
                              data-testid={`edit-log-${log.id}`}
                            >
                              <PencilSimple size={16} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteLog(log.id)}
                              className="h-8 w-8 p-0 text-red-500 hover:text-red-600"
                              data-testid={`delete-log-${log.id}`}
                            >
                              <Trash size={16} />
                            </Button>
                          </div>
                        </div>

                        {/* Metrics */}
                        {(log.temperature || log.humidity) && (
                          <div className="flex gap-4 mb-3">
                            {log.temperature && (
                              <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg">
                                <Thermometer size={16} className="text-[#D4A373]" />
                                <span className="text-sm font-medium text-[#2D3748]">
                                  {log.temperature}°C
                                </span>
                              </div>
                            )}
                            {log.humidity && (
                              <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg">
                                <Drop size={16} className="text-[#7B8B6F]" />
                                <span className="text-sm font-medium text-[#2D3748]">
                                  {log.humidity}%
                                </span>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Notes */}
                        {log.notes && (
                          <p className="text-sm text-[#515A6E] italic">{log.notes}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add/Edit Log Dialog */}
      <Dialog open={showLogDialog} onOpenChange={setShowLogDialog}>
        <DialogContent className="max-w-lg bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: "'Cormorant Garamond', serif" }}>
              {editingLog ? 'Eintrag bearbeiten' : 'Neuen Eintrag hinzufügen'}
            </DialogTitle>
            <DialogDescription>
              Dokumentieren Sie einen Schritt Ihrer Käseproduktion
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Schritt-Nr.</Label>
                <Input
                  type="number"
                  value={logForm.step_number}
                  onChange={(e) => setLogForm({ ...logForm, step_number: parseInt(e.target.value) || 1 })}
                  className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                  data-testid="log-step-number"
                />
              </div>
              <div>
                <Label>Datum</Label>
                <Input
                  type="date"
                  value={logForm.date}
                  onChange={(e) => setLogForm({ ...logForm, date: e.target.value })}
                  className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                  data-testid="log-date"
                />
              </div>
            </div>

            <div>
              <Label>Beschreibung *</Label>
              <Input
                value={logForm.step_description}
                onChange={(e) => setLogForm({ ...logForm, step_description: e.target.value })}
                placeholder="z.B. Mandeln einweichen"
                className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                data-testid="log-description"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Startzeit *</Label>
                <Input
                  type="time"
                  value={logForm.start_time}
                  onChange={(e) => setLogForm({ ...logForm, start_time: e.target.value })}
                  className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                  data-testid="log-start-time"
                />
              </div>
              <div>
                <Label>Endzeit</Label>
                <Input
                  type="time"
                  value={logForm.end_time}
                  onChange={(e) => setLogForm({ ...logForm, end_time: e.target.value })}
                  className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                  data-testid="log-end-time"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Temperatur (°C)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={logForm.temperature}
                  onChange={(e) => setLogForm({ ...logForm, temperature: e.target.value })}
                  placeholder="z.B. 28"
                  className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                  data-testid="log-temperature"
                />
              </div>
              <div>
                <Label>Luftfeuchtigkeit (%)</Label>
                <Input
                  type="number"
                  step="1"
                  value={logForm.humidity}
                  onChange={(e) => setLogForm({ ...logForm, humidity: e.target.value })}
                  placeholder="z.B. 65"
                  className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                  data-testid="log-humidity"
                />
              </div>
            </div>

            <div>
              <Label>Notizen</Label>
              <Textarea
                value={logForm.notes}
                onChange={(e) => setLogForm({ ...logForm, notes: e.target.value })}
                placeholder="Zusätzliche Beobachtungen..."
                className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                data-testid="log-notes"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="completed"
                checked={logForm.completed}
                onChange={(e) => setLogForm({ ...logForm, completed: e.target.checked })}
                className="w-4 h-4 rounded border-[#EAE6DF] text-[#7B8B6F] focus:ring-[#7B8B6F]"
                data-testid="log-completed"
              />
              <Label htmlFor="completed" className="cursor-pointer">
                Schritt abgeschlossen
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setShowLogDialog(false);
                resetLogForm();
              }}
              data-testid="cancel-log"
            >
              Abbrechen
            </Button>
            <Button 
              onClick={handleAddLog}
              className="bg-[#7B8B6F] hover:bg-[#65735B] text-white"
              data-testid="save-log-button"
            >
              {editingLog ? 'Aktualisieren' : 'Hinzufügen'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Reminder Dialog */}
      <AddReminderDialog
        open={showReminderDialog}
        onOpenChange={setShowReminderDialog}
        productionId={id}
        productionName={production?.recipe_name}
        recipeSteps={recipe?.steps || []}
        onReminderAdded={() => setReminderRefresh(prev => prev + 1)}
      />

      {/* MQTT Configuration Dialog */}
      <MQTTConfigDialog
        open={showMQTTDialog}
        onOpenChange={setShowMQTTDialog}
      />
    </div>
  );
}
