# Lagerplaner 3D

Web-App, um Zeltlager, Feldküchen und Veranstaltungen maßstäblich in 3D zu planen: Koordinate eingeben, Umgebung laden, Zelte, Bodenplatten, Küche, Wasser und Strom platzieren. Sie lässt sich auf Handy und Rechner installieren und läuft danach offline.

## Lokal starten

Node.js ab Version 20 genügt, es wird nichts installiert.

```sh
npm start      # http://localhost:8080
npm test
```

## Veröffentlichen mit GitHub Pages

1. Auf GitHub ein leeres Repository anlegen, ohne README.
2. Im Projektordner:

   ```sh
   git remote add origin https://github.com/DEIN-NAME/lagerplaner.git
   git push -u origin main
   ```

3. Auf GitHub unter **Settings → Pages → Source** „GitHub Actions“ wählen. Danach unter **Actions** den Ablauf einmal neu starten, falls der erste Lauf vor dieser Einstellung fehlgeschlagen ist.

Jeder weitere Push auf `main` testet und veröffentlicht automatisch. GitHub Pages ist bei kostenlosen Konten nur für öffentliche Repositories verfügbar. Der Ordner `public/` läuft auch auf jedem anderen Webspace mit HTTPS.

## Installieren

- **Android, Chrome, Edge:** „Ort & Plan → Auf dem Gerät installieren“ oder über das Browsermenü.
- **iPhone, iPad:** in Safari „Teilen → Zum Home-Bildschirm“.

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `public/js/scene.js` | 3D-Szene, Himmel und Sonnenstand, alle Objekte |
| `public/js/app.js` | Bedienung, Plan, Rückgängig |
| `public/js/osm.js` | Koordinaten und OpenStreetMap-Daten |
| `public/js/store.js` | Speicher auf dem Gerät (IndexedDB) |
| `public/js/koeln.js` | eingebaute Umgebung in Köln |
| `public/sw.js` | Offline-Betrieb |

### Neues Objekt anlegen

In `scene.js` steht die Liste `C`. Ein Eintrag enthält Gruppe, Kürzel, Name, Breite, Länge, Höhe in Metern und eine Funktion, die das Objekt aus einfachen Körpern baut:

```js
['Küche','regal','Regal',1,.5,1.8,p=>{legs(p,steel,1,1.8,.5);for(const y of[.2,.8,1.4])box(p,steel,1,.03,.5,0,y,0)}],
```

Das Kürzel steht in gespeicherten Plänen und darf sich später nicht ändern.

## Daten und Grenzen

- Pläne liegen nur auf dem Gerät. Zum Weitergeben „Als Datei sichern“ und auf dem anderen Gerät „Aus Datei öffnen“ verwenden.
- Beim Laden der Umgebung geht die Koordinate an overpass-api.de oder ersatzweise an api.openstreetmap.org. Sonst werden keine Daten übertragen.
- Die Maße der Lanco-Zelte sind Hersteller- oder Katalogangaben. Bogenabstände, Abspannung und alle anderen Objekte sind Richtmaße.
- Das Gelände ist eben. Der Plan ersetzt keine Statik-, Brandschutz- oder Trinkwasserplanung.

## Rechte

Kartendaten © OpenStreetMap-Mitwirkende, ODbL. three.js: MIT (`public/vendor/three-LICENSE.txt`). Schrift Barlow: SIL OFL (`public/fonts/OFL.txt`). Für den übrigen Code ist noch keine Lizenz festgelegt.
