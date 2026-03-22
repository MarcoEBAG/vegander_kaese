# Käserei - Rezepteverwaltung & Protokollierung

## Original Problem Statement
Web-App für Rezepteverwaltung und Protokollierung für Käseherstellung. Die Mengenangaben sollten automatisch umgerechnet werden (Basis 200g Mandeln). Bei dem Erstellen eines neuen Käses sollte die Auswahl des Rezeptes kommen und beim Wählen direkt die Daten ausfüllen, dann kann die Menge gewählt werden. Die Rezepte wie die Protokolle sollten als PDF ausgedruckt werden können. Timer/Benachrichtigungen für Reifungsschritte.

## User Choices
- Helles Theme (Light mode)
- PDF im Hochformat
- Deutsche Sprache
- Protokollierung: Datum, Start-/Endzeit, Temperatur, Luftfeuchtigkeit, Schritte
- Timer/Benachrichtigungen für Reifungsschritte
- Vorbereitet für spätere MQTT-Integration

## User Personas
1. **Hobby-Käser**: Nutzt App für persönliche Käserezepte und Dokumentation
2. **Kleine Käserei**: Professionelle Protokollierung für Qualitätskontrolle

## Core Requirements
- [x] Rezepteverwaltung (CRUD)
- [x] Automatische Mengenumrechnung (bidirektional)
- [x] Käse-Herstellungsprotokolle
- [x] PDF-Export für Rezepte und Protokolle
- [x] Bei neuer Produktion: Rezeptauswahl → Auto-Fill → Mengenwahl
- [x] Timer/Benachrichtigungen für Reifungsschritte

## Architecture
- **Frontend**: React 19 + Tailwind CSS + Shadcn/UI
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **PDF Generation**: ReportLab (Backend)
- **Notifications**: Browser Notifications API

## Implementation Status (22.03.2026)

### Completed Features
- ✅ Dashboard mit Statistiken (Rezepte, Produktionen, Status, Erinnerungen)
- ✅ Rezepte CRUD mit Zutaten und Zubereitungsschritten
- ✅ Mengenrechner mit bidirektionaler Umrechnung
- ✅ Neue Produktion mit Rezeptauswahl und Auto-Fill
- ✅ Produktionsprotokolle mit Schritt-für-Schritt Logging
- ✅ Protokoll-Einträge: Datum, Start-/Endzeit, Temperatur, Luftfeuchtigkeit
- ✅ PDF-Export (Hochformat) für Rezepte und Protokolle
- ✅ Status-Verwaltung (In Bearbeitung, Abgeschlossen, Abgebrochen)
- ✅ Timer/Benachrichtigungen für Reifungsschritte
  - Schnellauswahl aus Rezept-Schritten mit Zeitangaben
  - Browser-Benachrichtigungen wenn Timer abläuft
  - Übersicht im Dashboard und Produktions-Detail
  - Glocken-Icon in der Sidebar für schnellen Zugriff
- ✅ Beispiel-Rezept: Mandel-Koji-Camembert

### Tech Stack
- @phosphor-icons/react für Icons
- Cormorant Garamond + Manrope Fonts
- Sage Green (#7B8B6F) + Ochre (#D4A373) Farbschema

## Prioritized Backlog

### P0 - Done
- All core features implemented
- Timer/Benachrichtigungen implementiert

### P1 - Next Phase
- MQTT-Integration für automatische Sensordaten
- Rezept-Import/Export (JSON)
- Bildupload für Rezepte
- Push-Benachrichtigungen (Service Worker)

### P2 - Future
- Mehrbenutzer-Support mit Authentifizierung
- Wiederkehrende Erinnerungen
- Statistiken und Auswertungen
- Mobile App Version

## Next Tasks
1. MQTT-Integration für Temperatur-/Feuchtigkeitssensoren
2. Service Worker für Push-Benachrichtigungen (auch bei geschlossenem Browser)
3. Rezept-Kategorien und Tags
