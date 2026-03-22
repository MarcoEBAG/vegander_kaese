import { useState, useEffect } from "react";
import axios from "axios";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart
} from "recharts";
import { 
  Thermometer, 
  Drop,
  ChartLine,
  ArrowClockwise
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Custom tooltip
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-3 rounded-lg shadow-lg border border-[#EAE6DF]">
        <p className="text-xs text-[#515A6E] mb-2">{label}</p>
        {payload.map((entry, index) => (
          <p key={index} className="text-sm font-medium" style={{ color: entry.color }}>
            {entry.name}: {entry.value !== null ? `${entry.value}${entry.name === 'Temperatur' ? '°C' : '%'}` : '-'}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export const SensorChart = ({ productionId }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState("24h");
  const [chartType, setChartType] = useState("both"); // temperature, humidity, both

  useEffect(() => {
    fetchData();
  }, [productionId, timeRange]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Get more data points based on time range
      const limit = timeRange === "1h" ? 60 : timeRange === "24h" ? 288 : 1000;
      const response = await axios.get(`${API}/sensors/data/${productionId}?limit=${limit}`);
      
      // Process and sort data
      const sortedData = response.data
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
        .map(item => ({
          ...item,
          time: new Date(item.timestamp).toLocaleTimeString('de-DE', { 
            hour: '2-digit', 
            minute: '2-digit'
          }),
          fullTime: new Date(item.timestamp).toLocaleString('de-DE', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
          }),
          temperature: item.temperature,
          humidity: item.humidity
        }));
      
      // Filter by time range
      const now = new Date();
      const filteredData = sortedData.filter(item => {
        const itemTime = new Date(item.timestamp);
        const hoursDiff = (now - itemTime) / (1000 * 60 * 60);
        
        if (timeRange === "1h") return hoursDiff <= 1;
        if (timeRange === "24h") return hoursDiff <= 24;
        if (timeRange === "7d") return hoursDiff <= 168;
        return true;
      });
      
      setData(filteredData);
    } catch (error) {
      console.error("Error fetching chart data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Calculate stats
  const stats = {
    tempMin: data.length > 0 ? Math.min(...data.filter(d => d.temperature !== null).map(d => d.temperature)) : null,
    tempMax: data.length > 0 ? Math.max(...data.filter(d => d.temperature !== null).map(d => d.temperature)) : null,
    tempAvg: data.length > 0 ? (data.filter(d => d.temperature !== null).reduce((sum, d) => sum + d.temperature, 0) / data.filter(d => d.temperature !== null).length).toFixed(1) : null,
    humMin: data.length > 0 ? Math.min(...data.filter(d => d.humidity !== null).map(d => d.humidity)) : null,
    humMax: data.length > 0 ? Math.max(...data.filter(d => d.humidity !== null).map(d => d.humidity)) : null,
    humAvg: data.length > 0 ? (data.filter(d => d.humidity !== null).reduce((sum, d) => sum + d.humidity, 0) / data.filter(d => d.humidity !== null).length).toFixed(1) : null,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-[#515A6E]">
        <ArrowClockwise size={24} className="animate-spin mr-2" />
        Laden...
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-[#515A6E]">
        <ChartLine size={48} className="text-[#D4A373] mb-4" weight="duotone" />
        <p className="text-center">Keine Sensordaten für den ausgewählten Zeitraum vorhanden</p>
        <p className="text-sm text-center mt-1">Fügen Sie Messwerte hinzu oder starten Sie den MQTT-Listener</p>
      </div>
    );
  }

  return (
    <div className="space-y-4" data-testid="sensor-chart">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-32 border-[#EAE6DF]" data-testid="time-range-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-white">
              <SelectItem value="1h">1 Stunde</SelectItem>
              <SelectItem value="24h">24 Stunden</SelectItem>
              <SelectItem value="7d">7 Tage</SelectItem>
              <SelectItem value="all">Alle</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={chartType} onValueChange={setChartType}>
            <SelectTrigger className="w-40 border-[#EAE6DF]" data-testid="chart-type-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-white">
              <SelectItem value="both">Beide Werte</SelectItem>
              <SelectItem value="temperature">Nur Temperatur</SelectItem>
              <SelectItem value="humidity">Nur Luftfeuchte</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <Button
          variant="outline"
          size="sm"
          onClick={fetchData}
          className="border-[#EAE6DF]"
          data-testid="refresh-chart"
        >
          <ArrowClockwise size={16} className="mr-1" />
          Aktualisieren
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {(chartType === "both" || chartType === "temperature") && stats.tempAvg && (
          <>
            <div className="bg-[#FBF9F6] rounded-lg p-3">
              <div className="flex items-center gap-2 text-xs text-[#515A6E] mb-1">
                <Thermometer size={14} className="text-[#D4A373]" />
                Durchschnitt
              </div>
              <p className="text-lg font-bold text-[#2D3748]">{stats.tempAvg}°C</p>
            </div>
            <div className="bg-[#FBF9F6] rounded-lg p-3">
              <div className="flex items-center gap-2 text-xs text-[#515A6E] mb-1">
                <Thermometer size={14} className="text-[#D4A373]" />
                Min / Max
              </div>
              <p className="text-lg font-bold text-[#2D3748]">{stats.tempMin}° - {stats.tempMax}°C</p>
            </div>
          </>
        )}
        {(chartType === "both" || chartType === "humidity") && stats.humAvg && (
          <>
            <div className="bg-[#FBF9F6] rounded-lg p-3">
              <div className="flex items-center gap-2 text-xs text-[#515A6E] mb-1">
                <Drop size={14} className="text-[#7B8B6F]" />
                Durchschnitt
              </div>
              <p className="text-lg font-bold text-[#2D3748]">{stats.humAvg}%</p>
            </div>
            <div className="bg-[#FBF9F6] rounded-lg p-3">
              <div className="flex items-center gap-2 text-xs text-[#515A6E] mb-1">
                <Drop size={14} className="text-[#7B8B6F]" />
                Min / Max
              </div>
              <p className="text-lg font-bold text-[#2D3748]">{stats.humMin}% - {stats.humMax}%</p>
            </div>
          </>
        )}
      </div>

      {/* Chart */}
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#D4A373" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#D4A373" stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="colorHumidity" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#7B8B6F" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#7B8B6F" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#EAE6DF" />
            <XAxis 
              dataKey="time" 
              tick={{ fontSize: 11, fill: '#515A6E' }}
              tickLine={{ stroke: '#EAE6DF' }}
              axisLine={{ stroke: '#EAE6DF' }}
            />
            <YAxis 
              yAxisId="left"
              tick={{ fontSize: 11, fill: '#515A6E' }}
              tickLine={{ stroke: '#EAE6DF' }}
              axisLine={{ stroke: '#EAE6DF' }}
              domain={['auto', 'auto']}
              hide={chartType === "humidity"}
            />
            <YAxis 
              yAxisId="right" 
              orientation="right"
              tick={{ fontSize: 11, fill: '#515A6E' }}
              tickLine={{ stroke: '#EAE6DF' }}
              axisLine={{ stroke: '#EAE6DF' }}
              domain={[0, 100]}
              hide={chartType === "temperature"}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend 
              wrapperStyle={{ paddingTop: '10px' }}
              iconType="circle"
            />
            {(chartType === "both" || chartType === "temperature") && (
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="temperature"
                name="Temperatur"
                stroke="#D4A373"
                strokeWidth={2}
                fill="url(#colorTemp)"
                dot={false}
                activeDot={{ r: 4, fill: '#D4A373' }}
                connectNulls
              />
            )}
            {(chartType === "both" || chartType === "humidity") && (
              <Area
                yAxisId="right"
                type="monotone"
                dataKey="humidity"
                name="Luftfeuchtigkeit"
                stroke="#7B8B6F"
                strokeWidth={2}
                fill="url(#colorHumidity)"
                dot={false}
                activeDot={{ r: 4, fill: '#7B8B6F' }}
                connectNulls
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Data points info */}
      <p className="text-xs text-[#515A6E] text-center">
        {data.length} Messpunkte im ausgewählten Zeitraum
      </p>
    </div>
  );
};

export default SensorChart;
