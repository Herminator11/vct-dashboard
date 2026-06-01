# Issue 1
Merge duplicate routes in server.ts - Remove the duplicate /api/teams/:id/matches definitions, keeping only one implementation

## Solution 1
Remove duplicate routes

# Issue 2
Environment-aware API configuration - Create an api.ts utility:
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

# Issue 3
Add proper TypeScript interfaces for API responses

# Issue 4
Hardcoded URL

## Solution 4
Removed hardcoded URL where it was no longer necessary and used the correct API call


TODO:
- Die Matches auf dem Home Screen sollen von der horizontalen Ansicht auf eine vertikale geändert werden
- Layout der Anzeige der Ergebnisse verbessern
- Team Details Seite das Team und Spieler anzeigen lassen
- Demnächst anstehend ändern auf die Stunden und Minuten Anzeige
- "zurück zur Team Übersicht" anpassen


Known Bugs die mir aufgefallen sind (nicht Layout bezogen)
- FNATIC wird nicht gefunden (id ist korrekt aber)
- NRG anstehende Matches werden geladen aber Match Historie nicht
- Full Sense wird Anstehende Matches geladen und Match Historie ebenso