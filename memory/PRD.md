# Käserei - Rezepteverwaltung & Protokollierung

## Original Problem Statement
Web-App für Rezepteverwaltung und Protokollierung für Käseherstellung mit automatischer Mengenumrechnung, PDF-Export, Timer/Benachrichtigungen, MQTT-Integration und Rezept-Import/Export.

## ALL FEATURES COMPLETED ✅

### Core Features
- [x] Rezepteverwaltung (CRUD)
- [x] Automatische Mengenumrechnung (bidirektional)
- [x] Käse-Herstellungsprotokolle
- [x] PDF-Export für Rezepte und Protokolle
- [x] Timer/Benachrichtigungen für Reifungsschritte
- [x] Service Worker für Push-Benachrichtigungen
- [x] Rezept-Import/Export (JSON)

### MQTT Integration
- [x] MQTT-Konfiguration (Broker, Port, Topics, Auth)
- [x] **MQTT Background-Listener**
  - Start/Stop über UI
  - Automatischer Empfang von Sensordaten
  - Speicherung in MongoDB
  - Live-Update der Produktions-Werte
  - Status-Anzeige (aktiv/gestoppt)
- [x] Manuelle Messwert-Eingabe
- [x] Verlaufsanzeige der Messungen

## Architecture
- **Frontend**: React 19 + Tailwind CSS + Shadcn/UI
- **Backend**: FastAPI (Python) + paho-mqtt
- **Database**: MongoDB
- **MQTT**: paho-mqtt mit Background-Thread
- **Notifications**: Service Worker + Browser Notifications

## MQTT Topics Format
Sensoren sollten Daten im JSON-Format senden:
```json
{ "value": 25.5, "production_id": "..." }
```

Topics:
- `kaeserei/temperature` - Temperatur
- `kaeserei/humidity` - Luftfeuchtigkeit
- `kaeserei/{production_id}/temperature` - Produktions-spezifisch
- `kaeserei/{production_id}/humidity` - Produktions-spezifisch

## Next Tasks (P2)
1. Chart-Visualisierung der Sensordaten
2. Bildupload für Rezeptfotos
3. Mehrbenutzer-Support mit Authentifizierung
