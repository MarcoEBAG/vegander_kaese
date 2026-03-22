import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { toast } from "sonner";
import { 
  Bell, 
  BellRinging,
  Clock,
  Check,
  X,
  Plus
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Request notification permission
const requestNotificationPermission = async () => {
  if (!("Notification" in window)) {
    console.log("This browser does not support notifications");
    return false;
  }
  
  if (Notification.permission === "granted") {
    return true;
  }
  
  if (Notification.permission !== "denied") {
    const permission = await Notification.requestPermission();
    return permission === "granted";
  }
  
  return false;
};

// Send browser notification
const sendNotification = (title, body) => {
  if (Notification.permission === "granted") {
    new Notification(title, {
      body,
      icon: "/favicon.ico",
      tag: "kaeserei-reminder"
    });
  }
};

// Format remaining time
const formatTimeRemaining = (dueAt) => {
  const now = new Date();
  const due = new Date(dueAt);
  const diff = due - now;
  
  if (diff <= 0) return "Fällig!";
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  
  if (days > 0) return `${days}T ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

// Parse duration string to milliseconds
const parseDuration = (duration) => {
  if (!duration) return null;
  
  const lower = duration.toLowerCase();
  let totalMs = 0;
  
  // Match patterns like "12-24h", "10-14 Tage", "24-36h"
  const dayMatch = lower.match(/(\d+)(?:-\d+)?\s*(?:tage?|days?|d)/);
  const hourMatch = lower.match(/(\d+)(?:-\d+)?\s*(?:stunden?|hours?|h)/);
  const minMatch = lower.match(/(\d+)(?:-\d+)?\s*(?:minuten?|minutes?|min|m)/);
  
  if (dayMatch) totalMs += parseInt(dayMatch[1]) * 24 * 60 * 60 * 1000;
  if (hourMatch) totalMs += parseInt(hourMatch[1]) * 60 * 60 * 1000;
  if (minMatch) totalMs += parseInt(minMatch[1]) * 60 * 1000;
  
  return totalMs > 0 ? totalMs : null;
};

export const ReminderBell = () => {
  const [reminders, setReminders] = useState([]);
  const [showPopover, setShowPopover] = useState(false);
  const [hasNew, setHasNew] = useState(false);

  const fetchReminders = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/reminders/pending`);
      const triggered = response.data.filter(r => {
        const due = new Date(r.due_at);
        return due <= new Date();
      });
      
      if (triggered.length > reminders.filter(r => new Date(r.due_at) <= new Date()).length) {
        setHasNew(true);
        triggered.forEach(r => {
          sendNotification(`Käserei Erinnerung: ${r.title}`, r.description || "Zeit für den nächsten Schritt!");
        });
      }
      
      setReminders(response.data);
    } catch (error) {
      console.error("Error fetching reminders:", error);
    }
  }, [reminders]);

  useEffect(() => {
    requestNotificationPermission();
    fetchReminders();
    
    // Poll every 30 seconds
    const interval = setInterval(fetchReminders, 30000);
    return () => clearInterval(interval);
  }, []);

  const dismissReminder = async (reminderId) => {
    try {
      await axios.put(`${API}/reminders/${reminderId}/status?status=dismissed`);
      setReminders(prev => prev.filter(r => r.id !== reminderId));
      toast.success("Erinnerung entfernt");
    } catch (error) {
      toast.error("Fehler beim Entfernen");
    }
  };

  const pendingCount = reminders.length;
  const dueCount = reminders.filter(r => new Date(r.due_at) <= new Date()).length;

  return (
    <Popover open={showPopover} onOpenChange={(open) => {
      setShowPopover(open);
      if (open) setHasNew(false);
    }}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          data-testid="reminder-bell"
        >
          {dueCount > 0 || hasNew ? (
            <BellRinging size={22} weight="fill" className="text-[#D4A373] animate-pulse" />
          ) : (
            <Bell size={22} weight="duotone" className="text-[#515A6E]" />
          )}
          {pendingCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-[#7B8B6F] text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
              {pendingCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0 bg-white" align="end">
        <div className="p-4 border-b border-[#EAE6DF]">
          <h3 className="font-medium text-[#2D3748]" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
            Erinnerungen
          </h3>
        </div>
        <div className="max-h-80 overflow-y-auto">
          {reminders.length === 0 ? (
            <div className="p-4 text-center text-[#515A6E] text-sm">
              Keine anstehenden Erinnerungen
            </div>
          ) : (
            <div className="divide-y divide-[#EAE6DF]">
              {reminders.map((reminder) => {
                const isDue = new Date(reminder.due_at) <= new Date();
                return (
                  <div 
                    key={reminder.id}
                    className={`p-3 ${isDue ? 'bg-amber-50' : ''}`}
                    data-testid={`reminder-item-${reminder.id}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className={`font-medium text-sm ${isDue ? 'text-amber-800' : 'text-[#2D3748]'}`}>
                          {reminder.title}
                        </p>
                        {reminder.description && (
                          <p className="text-xs text-[#515A6E] truncate">{reminder.description}</p>
                        )}
                        <p className={`text-xs mt-1 flex items-center gap-1 ${isDue ? 'text-amber-600 font-medium' : 'text-[#7B8B6F]'}`}>
                          <Clock size={12} />
                          {formatTimeRemaining(reminder.due_at)}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-[#515A6E] hover:text-green-600"
                        onClick={() => dismissReminder(reminder.id)}
                        data-testid={`dismiss-reminder-${reminder.id}`}
                      >
                        <Check size={16} />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};

export const AddReminderDialog = ({ 
  open, 
  onOpenChange, 
  productionId, 
  productionName,
  recipeSteps = [],
  onReminderAdded 
}) => {
  const [form, setForm] = useState({
    title: "",
    description: "",
    dueDate: "",
    dueTime: "",
    step_number: null
  });

  const handleStepSelect = (step) => {
    const duration = parseDuration(step.duration);
    let dueDate = new Date();
    
    if (duration) {
      dueDate = new Date(Date.now() + duration);
    } else {
      // Default to 24 hours if no duration
      dueDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
    }
    
    setForm({
      title: `Schritt ${step.step_number}: ${step.description.substring(0, 50)}...`,
      description: step.description,
      dueDate: dueDate.toISOString().split('T')[0],
      dueTime: dueDate.toTimeString().substring(0, 5),
      step_number: step.step_number
    });
  };

  const handleSubmit = async () => {
    if (!form.title || !form.dueDate || !form.dueTime) {
      toast.error("Bitte füllen Sie alle Pflichtfelder aus");
      return;
    }

    try {
      const dueAt = new Date(`${form.dueDate}T${form.dueTime}`).toISOString();
      
      await axios.post(`${API}/reminders`, {
        production_id: productionId,
        title: form.title,
        description: form.description,
        due_at: dueAt,
        step_number: form.step_number
      });
      
      toast.success("Erinnerung erstellt");
      onOpenChange(false);
      onReminderAdded?.();
      
      // Request notification permission
      requestNotificationPermission();
      
      setForm({
        title: "",
        description: "",
        dueDate: "",
        dueTime: "",
        step_number: null
      });
    } catch (error) {
      toast.error("Fehler beim Erstellen der Erinnerung");
      console.error(error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg bg-white">
        <DialogHeader>
          <DialogTitle style={{ fontFamily: "'Cormorant Garamond', serif" }}>
            Erinnerung erstellen
          </DialogTitle>
          <DialogDescription>
            Lassen Sie sich an wichtige Schritte erinnern
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Quick select from recipe steps */}
          {recipeSteps.length > 0 && (
            <div>
              <Label className="text-sm text-[#515A6E] mb-2 block">
                Schnellauswahl aus Rezept-Schritten:
              </Label>
              <div className="flex flex-wrap gap-2">
                {recipeSteps.filter(s => s.duration).slice(0, 5).map((step) => (
                  <Button
                    key={step.step_number}
                    variant="outline"
                    size="sm"
                    onClick={() => handleStepSelect(step)}
                    className="text-xs border-[#EAE6DF] hover:border-[#7B8B6F]"
                    data-testid={`quick-step-${step.step_number}`}
                  >
                    Schritt {step.step_number} ({step.duration})
                  </Button>
                ))}
              </div>
            </div>
          )}

          <div>
            <Label>Titel *</Label>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="z.B. Schimmel prüfen"
              className="border-[#EAE6DF] focus:border-[#7B8B6F]"
              data-testid="reminder-title"
            />
          </div>

          <div>
            <Label>Beschreibung</Label>
            <Input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Weitere Details..."
              className="border-[#EAE6DF] focus:border-[#7B8B6F]"
              data-testid="reminder-description"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Datum *</Label>
              <Input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                data-testid="reminder-date"
              />
            </div>
            <div>
              <Label>Uhrzeit *</Label>
              <Input
                type="time"
                value={form.dueTime}
                onChange={(e) => setForm({ ...form, dueTime: e.target.value })}
                className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                data-testid="reminder-time"
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button 
            variant="outline" 
            onClick={() => onOpenChange(false)}
          >
            Abbrechen
          </Button>
          <Button 
            onClick={handleSubmit}
            className="bg-[#7B8B6F] hover:bg-[#65735B] text-white"
            data-testid="save-reminder"
          >
            Erinnerung erstellen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export const RemindersList = ({ productionId, onRefresh }) => {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReminders();
  }, [productionId]);

  const fetchReminders = async () => {
    try {
      const response = await axios.get(`${API}/reminders?production_id=${productionId}`);
      setReminders(response.data);
    } catch (error) {
      console.error("Error fetching reminders:", error);
    } finally {
      setLoading(false);
    }
  };

  const dismissReminder = async (reminderId) => {
    try {
      await axios.put(`${API}/reminders/${reminderId}/status?status=dismissed`);
      fetchReminders();
      onRefresh?.();
      toast.success("Erinnerung entfernt");
    } catch (error) {
      toast.error("Fehler beim Entfernen");
    }
  };

  const deleteReminder = async (reminderId) => {
    try {
      await axios.delete(`${API}/reminders/${reminderId}`);
      fetchReminders();
      onRefresh?.();
      toast.success("Erinnerung gelöscht");
    } catch (error) {
      toast.error("Fehler beim Löschen");
    }
  };

  if (loading) {
    return <div className="text-[#515A6E] text-sm">Laden...</div>;
  }

  const pendingReminders = reminders.filter(r => r.status === "pending");

  if (pendingReminders.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2" data-testid="reminders-list">
      {pendingReminders.map((reminder) => {
        const isDue = new Date(reminder.due_at) <= new Date();
        return (
          <div 
            key={reminder.id}
            className={`flex items-center gap-3 p-3 rounded-lg ${
              isDue ? 'bg-amber-50 border border-amber-200' : 'bg-[#FBF9F6]'
            }`}
            data-testid={`reminder-${reminder.id}`}
          >
            {isDue ? (
              <BellRinging size={18} className="text-amber-500 animate-pulse flex-shrink-0" />
            ) : (
              <Bell size={18} className="text-[#7B8B6F] flex-shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-medium ${isDue ? 'text-amber-800' : 'text-[#2D3748]'}`}>
                {reminder.title}
              </p>
              <p className={`text-xs ${isDue ? 'text-amber-600' : 'text-[#515A6E]'}`}>
                {isDue ? 'Fällig!' : formatTimeRemaining(reminder.due_at)}
              </p>
            </div>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-green-600 hover:bg-green-50"
                onClick={() => dismissReminder(reminder.id)}
                title="Als erledigt markieren"
              >
                <Check size={16} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-red-500 hover:bg-red-50"
                onClick={() => deleteReminder(reminder.id)}
                title="Löschen"
              >
                <X size={16} />
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
