# Käserei - Rezepteverwaltung & Protokollierung

## Original Problem Statement
Web-App für Rezepteverwaltung und Protokollierung für Käseherstellung mit automatischer Mengenumrechnung, PDF-Export, Timer/Benachrichtigungen, MQTT-Integration und Rezept-Import/Export.

## User Choices
- Helles Theme (Light mode)
- PDF im Hochformat
- Deutsche Sprache
- MQTT für Sensordaten
- Service Worker für Push-Benachrichtigungen
- Rezept-Import/Export (JSON)

## Core Requirements - ALL COMPLETED
- [x] Rezepteverwaltung (CRUD)
- [x] Automatische Mengenumrechnung (bidirektional)
- [x] Käse-Herstellungsprotokolle
- [x] PDF-Export für Rezepte und Protokolle
- [x] Timer/Benachrichtigungen für Reifungsschritte
- [x] MQTT-Integration für Sensordaten
- [x] Service Worker für Push-Benachrichtigungen
- [x] Rezept-Import/Export (JSON)

## Architecture
- **Frontend**: React 19 + Tailwind CSS + Shadcn/UI
- **Backend**: FastAPI (Python) + paho-mqtt
- **Database**: MongoDB
- **PDF Generation**: ReportLab
- **Notifications**: Service Worker + Browser Notifications API
- **Sensors**: MQTT Protocol

## Implementation Status (22.03.2026)

### Completed Features
- ✅ Dashboard mit Statistiken
- ✅ Rezepte CRUD mit bidirektionalem Mengenrechner
- ✅ Produktionsprotokolle mit Schritt-für-Schritt Logging
- ✅ PDF-Export (Hochformat)
- ✅ Timer/Benachrichtigungen mit Browser Notifications
- ✅ Service Worker für Offline-Support und Push
- ✅ **MQTT-Integration**:
  - Konfigurationsdialog (Broker, Port, Topics, Auth)
  - Manuelle Messwert-Eingabe
  - Automatische Sensordaten-Empfang
  - Verlaufsanzeige der letzten Messungen
- ✅ **Rezept-Import/Export**:
  - Export einzelner Rezepte oder aller Rezepte als JSON
  - Import von JSON-Dateien mit Vorschau
  - Automatische ID-Generierung beim Import

## Prioritized Backlog

### P1 - Next Phase
- MQTT-Listener als Background-Service
- Grafische Auswertung der Sensordaten (Charts)
- Bildupload für Rezepte

### P2 - Future
- Mehrbenutzer-Support mit Authentifizierung
- Mobile App Version (PWA)
- Cloud-Sync für Rezepte

## Next Tasks
1. MQTT Background-Listener implementieren
2. Chart-Visualisierung für Sensordaten
3. Bildupload für Rezeptfotos
