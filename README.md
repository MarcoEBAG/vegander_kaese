# 🧀 Käserei - Rezepteverwaltung & Protokollierung

Eine vollständige Web-Anwendung für die Verwaltung von Käserezepten und Produktionsprotokollen.

![Dashboard](https://img.shields.io/badge/Status-Production%20Ready-green)
![React](https://img.shields.io/badge/React-19-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-Python-green)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-green)

## ✨ Features

### Rezepteverwaltung
- ✅ Rezepte erstellen, bearbeiten, löschen
- ✅ **Automatische Mengenumrechnung** (bidirektional)
- ✅ Zutaten und Zubereitungsschritte
- ✅ **PDF-Export** im Hochformat
- ✅ **Import/Export** als JSON

### Produktionsprotokolle
- ✅ Neue Produktion: Rezeptauswahl → Auto-Fill → Mengenwahl
- ✅ Schritt-für-Schritt Protokollierung
- ✅ Datum, Start-/Endzeit, Temperatur, Luftfeuchtigkeit
- ✅ Status-Verwaltung (In Bearbeitung, Abgeschlossen)

### Sensordaten & MQTT
- ✅ **MQTT Background-Listener** für automatische Sensordaten
- ✅ Manuelle Messwert-Eingabe
- ✅ **Verlaufs-Chart** (Temperatur & Luftfeuchtigkeit)
- ✅ Statistiken (Durchschnitt, Min, Max)

### Benachrichtigungen
- ✅ **Timer/Erinnerungen** für Reifungsschritte
- ✅ Browser Push-Benachrichtigungen
- ✅ Service Worker für Offline-Support

## 🛠 Tech Stack

- **Frontend:** React 19, Tailwind CSS, Shadcn/UI, Recharts
- **Backend:** FastAPI (Python), paho-mqtt
- **Database:** MongoDB
- **PDF:** ReportLab

## 📦 Installation

### Backend

```bash
cd backend
pip install -r requirements.txt
```

Erstellen Sie eine `.env` Datei:
```env
MONGO_URL=mongodb://localhost:27017
DB_NAME=kaeserei
```

Starten:
```bash
uvicorn server:app --host 0.0.0.0 --port 8001
```

### Frontend

```bash
cd frontend
yarn install
```

Erstellen Sie eine `.env` Datei:
```env
REACT_APP_BACKEND_URL=http://localhost:8001
```

Starten:
```bash
yarn start
```

## 📁 Projektstruktur

```
├── backend/
│   ├── server.py          # FastAPI Server
│   ├── requirements.txt   # Python Dependencies
│   └── .env              # Umgebungsvariablen
├── frontend/
│   ├── src/
│   │   ├── App.js        # Haupt-App
│   │   ├── pages/        # Seiten-Komponenten
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Recipes.jsx
│   │   │   ├── RecipeDetail.jsx
│   │   │   ├── NewProduction.jsx
│   │   │   ├── Productions.jsx
│   │   │   └── ProductionDetail.jsx
│   │   ├── components/   # Wiederverwendbare Komponenten
│   │   │   ├── Reminders.jsx
│   │   │   ├── SensorData.jsx
│   │   │   ├── SensorChart.jsx
│   │   │   └── ImportExport.jsx
│   │   └── utils/
│   │       └── serviceWorker.js
│   ├── public/
│   │   ├── service-worker.js
│   │   └── manifest.json
│   └── package.json
└── README.md
```

## 🔌 MQTT Konfiguration

Sensoren sollten Daten im JSON-Format senden:

```json
{ "value": 25.5, "production_id": "abc123" }
```

**Topics:**
- `kaeserei/temperature` - Temperatur
- `kaeserei/humidity` - Luftfeuchtigkeit
- `kaeserei/{production_id}/temperature` - Produktions-spezifisch

## 📄 API Endpunkte

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | `/api/recipes` | Alle Rezepte |
| POST | `/api/recipes` | Rezept erstellen |
| GET | `/api/recipes/{id}` | Einzelnes Rezept |
| GET | `/api/recipes/{id}/scale?target_amount=400` | Mengen umrechnen |
| GET | `/api/recipes/{id}/pdf` | PDF exportieren |
| POST | `/api/recipes/import` | Rezepte importieren |
| GET | `/api/recipes/export/all` | Alle exportieren |
| GET | `/api/productions` | Alle Produktionen |
| POST | `/api/productions` | Produktion starten |
| POST | `/api/productions/{id}/logs` | Protokoll hinzufügen |
| GET | `/api/sensors/data/{production_id}` | Sensordaten |
| POST | `/api/mqtt/start` | MQTT-Listener starten |
| GET | `/api/reminders` | Erinnerungen |

## 📝 Lizenz

MIT License

## 👤 Autor

Erstellt mit [Emergent](https://emergentagent.com)
