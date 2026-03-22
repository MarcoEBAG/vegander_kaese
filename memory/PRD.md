# Käserei - Rezepteverwaltung & Protokollierung

## Original Problem Statement
Web-App für Rezepteverwaltung und Protokollierung für Käseherstellung. Die Mengenangaben sollten automatisch umgerechnet werden (Basis 200g Mandeln). Bei dem Erstellen eines neuen Käses sollte die Auswahl des Rezeptes kommen und beim Wählen direkt die Daten ausfüllen, dann kann die Menge gewählt werden. Die Rezepte wie die Protokolle sollten als PDF ausgedruckt werden können.

## User Choices
- Helles Theme (Light mode)
- PDF im Hochformat
- Deutsche Sprache
- Protokollierung: Datum, Start-/Endzeit, Temperatur, Luftfeuchtigkeit, Schritte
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

## Architecture
- **Frontend**: React 19 + Tailwind CSS + Shadcn/UI
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **PDF Generation**: ReportLab (Backend)

## Implementation Status (22.03.2026)

### Completed Features
- ✅ Dashboard mit Statistiken (Rezepte, Produktionen, Status)
- ✅ Rezepte CRUD mit Zutaten und Zubereitungsschritten
- ✅ Mengenrechner mit bidirektionaler Umrechnung
- ✅ Neue Produktion mit Rezeptauswahl und Auto-Fill
- ✅ Produktionsprotokolle mit Schritt-für-Schritt Logging
- ✅ Protokoll-Einträge: Datum, Start-/Endzeit, Temperatur, Luftfeuchtigkeit
- ✅ PDF-Export (Hochformat) für Rezepte und Protokolle
- ✅ Status-Verwaltung (In Bearbeitung, Abgeschlossen, Abgebrochen)
- ✅ Beispiel-Rezept: Mandel-Koji-Camembert

### Tech Stack
- @phosphor-icons/react für Icons
- Cormorant Garamond + Manrope Fonts
- Sage Green (#7B8B6F) + Ochre (#D4A373) Farbschema

## Prioritized Backlog

### P0 - Done
- All core features implemented

### P1 - Next Phase
- MQTT-Integration für automatische Sensordaten
- Rezept-Import/Export (JSON)
- Bildupload für Rezepte

### P2 - Future
- Mehrbenutzer-Support mit Authentifizierung
- Benachrichtigungen für Reifungsschritte
- Statistiken und Auswertungen
- Mobile App Version

## Next Tasks
1. MQTT-Integration für Temperatur-/Feuchtigkeitssensoren
2. Batch-Produktion (mehrere Produktionen gleichzeitig)
3. Rezept-Kategorien und Tags
