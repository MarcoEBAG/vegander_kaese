import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { toast } from "sonner";
import { 
  WifiHigh, 
  WifiSlash,
  Thermometer,
  Drop,
  Lightning,
  Gear,
  Check,
  X,
  ArrowClockwise,
  Play,
  Stop,
  Circle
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

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export const MQTTConfigDialog = ({ open, onOpenChange, onStatusChange }) => {
  const [config, setConfig] = useState({
    broker_host: "",
    broker_port: 1883,
    topic_temperature: "kaeserei/temperature",
    topic_humidity: "kaeserei/humidity",
    username: "",
    password: ""
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mqttStatus, setMqttStatus] = useState({ configured: false, running: false });
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (open) {
      fetchConfig();
      fetchStatus();
    }
  }, [open]);

  const fetchStatus = async () => {
    try {
      const response = await axios.get(`${API}/mqtt/status`);
      setMqttStatus(response.data);
    } catch (error) {
      console.error("Error fetching MQTT status:", error);
    }
  };

  const fetchConfig = async () => {
    try {
      const response = await axios.get(`${API}/mqtt/config`);
      if (response.data.configured) {
        setConfig({
          broker_host: response.data.broker_host || "",
          broker_port: response.data.broker_port || 1883,
          topic_temperature: response.data.topic_temperature || "kaeserei/temperature",
          topic_humidity: response.data.topic_humidity || "kaeserei/humidity",
          username: response.data.username || "",
          password: ""
        });
      }
    } catch (error) {
      console.error("Error fetching MQTT config:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!config.broker_host) {
      toast.error("Bitte geben Sie den Broker-Host ein");
      return;
    }

    setSaving(true);
    try {
      await axios.post(`${API}/mqtt/config`, config);
      toast.success("MQTT-Konfiguration gespeichert");
      fetchStatus();
      onStatusChange?.();
    } catch (error) {
      toast.error("Fehler beim Speichern");
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  const handleStartStop = async () => {
    setStarting(true);
    try {
      if (mqttStatus.running) {
        await axios.post(`${API}/mqtt/stop`);
        toast.success("MQTT-Listener gestoppt");
      } else {
        const response = await axios.post(`${API}/mqtt/start`);
        toast.success(response.data.message);
      }
      await fetchStatus();
      onStatusChange?.();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Fehler beim Starten/Stoppen");
      console.error(error);
    } finally {
      setStarting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg bg-white">
        <DialogHeader>
          <DialogTitle style={{ fontFamily: "'Cormorant Garamond', serif" }}>
            MQTT-Konfiguration
          </DialogTitle>
          <DialogDescription>
            Verbinden Sie Ihre Temperatur- und Feuchtigkeitssensoren
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="py-8 text-center text-[#515A6E]">Laden...</div>
        ) : (
          <div className="space-y-4 py-4">
            {/* Status Banner */}
            <div className={`rounded-lg p-4 flex items-center justify-between ${
              mqttStatus.running 
                ? 'bg-green-50 border border-green-200' 
                : 'bg-[#FBF9F6] border border-[#EAE6DF]'
            }`}>
              <div className="flex items-center gap-3">
                {mqttStatus.running ? (
                  <Circle size={12} weight="fill" className="text-green-500 animate-pulse" />
                ) : (
                  <Circle size={12} weight="fill" className="text-gray-400" />
                )}
                <div>
                  <p className={`font-medium ${mqttStatus.running ? 'text-green-700' : 'text-[#2D3748]'}`}>
                    {mqttStatus.running ? 'Listener aktiv' : 'Listener gestoppt'}
                  </p>
                  {mqttStatus.broker && (
                    <p className="text-xs text-[#515A6E]">{mqttStatus.broker}</p>
                  )}
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleStartStop}
                disabled={starting || !mqttStatus.configured}
                className={mqttStatus.running 
                  ? 'border-red-300 text-red-600 hover:bg-red-50' 
                  : 'border-green-300 text-green-600 hover:bg-green-50'
                }
                data-testid="mqtt-start-stop"
              >
                {starting ? (
                  <ArrowClockwise size={16} className="animate-spin" />
                ) : mqttStatus.running ? (
                  <>
                    <Stop size={16} className="mr-1" />
                    Stoppen
                  </>
                ) : (
                  <>
                    <Play size={16} className="mr-1" />
                    Starten
                  </>
                )}
              </Button>
            </div>

            <div className="bg-[#FBF9F6] rounded-lg p-4">
              <h4 className="font-medium text-[#2D3748] mb-2 flex items-center gap-2">
                <Lightning size={18} className="text-[#D4A373]" />
                Hinweis
              </h4>
              <p className="text-sm text-[#515A6E]">
                Ihr Sensor sollte Daten im JSON-Format an die konfigurierten Topics senden:
                <br />
                <code className="bg-white px-1 rounded">{"{ \"value\": 25.5, \"production_id\": \"...\" }"}</code>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label>Broker Host *</Label>
                <Input
                  value={config.broker_host}
                  onChange={(e) => setConfig({ ...config, broker_host: e.target.value })}
                  placeholder="z.B. mqtt.example.com"
                  className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                  data-testid="mqtt-host"
                />
              </div>
              <div>
                <Label>Port</Label>
                <Input
                  type="number"
                  value={config.broker_port}
                  onChange={(e) => setConfig({ ...config, broker_port: parseInt(e.target.value) || 1883 })}
                  className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                  data-testid="mqtt-port"
                />
              </div>
              <div></div>
              <div>
                <Label>Temperatur Topic</Label>
                <Input
                  value={config.topic_temperature}
                  onChange={(e) => setConfig({ ...config, topic_temperature: e.target.value })}
                  className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                  data-testid="mqtt-temp-topic"
                />
              </div>
              <div>
                <Label>Luftfeuchtigkeit Topic</Label>
                <Input
                  value={config.topic_humidity}
                  onChange={(e) => setConfig({ ...config, topic_humidity: e.target.value })}
                  className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                  data-testid="mqtt-humidity-topic"
                />
              </div>
              <div>
                <Label>Benutzername (optional)</Label>
                <Input
                  value={config.username}
                  onChange={(e) => setConfig({ ...config, username: e.target.value })}
                  className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                  data-testid="mqtt-username"
                />
              </div>
              <div>
                <Label>Passwort (optional)</Label>
                <Input
                  type="password"
                  value={config.password}
                  onChange={(e) => setConfig({ ...config, password: e.target.value })}
                  placeholder="••••••••"
                  className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                  data-testid="mqtt-password"
                />
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Abbrechen
          </Button>
          <Button 
            onClick={handleSave}
            disabled={saving || loading}
            className="bg-[#7B8B6F] hover:bg-[#65735B] text-white"
            data-testid="save-mqtt-config"
          >
            {saving ? "Speichern..." : "Konfiguration speichern"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export const SensorDataPanel = ({ productionId, onConfigClick }) => {
  const [sensorData, setSensorData] = useState([]);
  const [latestData, setLatestData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mqttStatus, setMqttStatus] = useState({ configured: false, running: false });

  useEffect(() => {
    fetchData();
    checkMqttStatus();
    
    // Poll for updates every 10 seconds when MQTT is running
    const interval = setInterval(() => {
      fetchData();
      checkMqttStatus();
    }, 10000);
    return () => clearInterval(interval);
  }, [productionId]);

  const fetchData = async () => {
    try {
      const response = await axios.get(`${API}/sensors/data/${productionId}?limit=10`);
      setSensorData(response.data);
      if (response.data.length > 0) {
        setLatestData(response.data[0]);
      }
    } catch (error) {
      console.error("Error fetching sensor data:", error);
    } finally {
      setLoading(false);
    }
  };

  const checkMqttStatus = async () => {
    try {
      const response = await axios.get(`${API}/mqtt/status`);
      setMqttStatus(response.data);
    } catch (error) {
      console.error("Error checking MQTT status:", error);
    }
  };

  const addManualReading = async () => {
    const temp = prompt("Temperatur (°C):");
    const humidity = prompt("Luftfeuchtigkeit (%):");
    
    if (temp || humidity) {
      try {
        await axios.post(`${API}/sensors/data`, {
          production_id: productionId,
          temperature: temp ? parseFloat(temp) : null,
          humidity: humidity ? parseFloat(humidity) : null,
          source: "manual"
        });
        toast.success("Messwert gespeichert");
        fetchData();
      } catch (error) {
        toast.error("Fehler beim Speichern");
      }
    }
  };

  if (loading) {
    return (
      <div className="text-center py-4 text-[#515A6E]">Laden...</div>
    );
  }

  return (
    <div className="space-y-4" data-testid="sensor-data-panel">
      {/* Latest Reading */}
      {latestData ? (
        <div className="grid grid-cols-2 gap-3">
          {latestData.temperature !== null && (
            <div className="bg-[#FBF9F6] rounded-lg p-3 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#D4A373]/20 flex items-center justify-center">
                <Thermometer size={20} className="text-[#D4A373]" />
              </div>
              <div>
                <p className="text-xl font-bold text-[#2D3748]">{latestData.temperature}°C</p>
                <p className="text-xs text-[#515A6E]">Temperatur</p>
              </div>
            </div>
          )}
          {latestData.humidity !== null && (
            <div className="bg-[#FBF9F6] rounded-lg p-3 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#7B8B6F]/20 flex items-center justify-center">
                <Drop size={20} className="text-[#7B8B6F]" />
              </div>
              <div>
                <p className="text-xl font-bold text-[#2D3748]">{latestData.humidity}%</p>
                <p className="text-xs text-[#515A6E]">Luftfeuchtigkeit</p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-4 text-[#515A6E] text-sm">
          Noch keine Sensordaten vorhanden
        </div>
      )}

      {/* History */}
      {sensorData.length > 1 && (
        <div className="border-t border-[#EAE6DF] pt-3">
          <p className="text-xs text-[#515A6E] mb-2">Letzte Messungen:</p>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {sensorData.slice(1, 6).map((data, index) => (
              <div key={index} className="flex items-center justify-between text-xs text-[#515A6E]">
                <span>{new Date(data.timestamp).toLocaleString('de-DE', { 
                  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' 
                })}</span>
                <span>
                  {data.temperature !== null && `${data.temperature}°C`}
                  {data.temperature !== null && data.humidity !== null && " | "}
                  {data.humidity !== null && `${data.humidity}%`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 pt-2">
        <Button
          variant="outline"
          size="sm"
          onClick={addManualReading}
          className="flex-1 border-[#EAE6DF] text-[#515A6E]"
          data-testid="add-manual-reading"
        >
          <Thermometer size={14} className="mr-1" />
          Manuell eintragen
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onConfigClick}
          className="border-[#D4A373] text-[#D4A373]"
          data-testid="open-mqtt-config"
        >
          <Gear size={14} />
        </Button>
      </div>

      {/* MQTT Status */}
      <div className="flex items-center gap-2 text-xs text-[#515A6E]">
        {mqttStatus.running ? (
          <>
            <Circle size={10} weight="fill" className="text-green-500 animate-pulse" />
            <span className="text-green-600 font-medium">MQTT-Listener aktiv</span>
          </>
        ) : mqttStatus.configured ? (
          <>
            <WifiHigh size={14} className="text-amber-500" />
            <span>MQTT konfiguriert (nicht aktiv)</span>
          </>
        ) : (
          <>
            <WifiSlash size={14} className="text-gray-400" />
            <span>MQTT nicht konfiguriert</span>
          </>
        )}
      </div>
    </div>
  );
};
