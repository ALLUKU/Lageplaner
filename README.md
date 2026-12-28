# Lagerplaner 3D

Web-App, um Zeltlager, Feldküchen und Veranstaltungen maßstäblich in 3D zu planen: Koordinate eingeben, Umgebung laden, Zelte, Bodenplatten, Küche, Wasser und Strom platzieren. Sie lässt sich auf Handy und Rechner installieren und läuft danach offline.

## Lokal starten

Node.js ab Version 20 genügt, es wird nichts installiert.

```sh
npm start      # http://localhost:8080
npm test
```

## Veröffentlichen mit GitHub Pages

Einmalig im Repository unter **Settings → Pages → Source** „GitHub Actions“ wählen. Ist der erste Lauf vor dieser Einstellung fehlgeschlagen, ihn unter **Actions** neu starten.

Danach testet und veröffentlicht jeder Push auf `main` automatisch nach https://alluku.github.io/Lageplaner/. GitHub Pages ist bei kostenlosen Konten nur für öffentliche Repositories verfügbar. Der Ordner `public/` läuft auch auf jedem anderen Webspace mit HTTPS.

## Installieren

- **Android, Chrome, Edge:** „Ort & Plan → Auf dem Gerät installieren“ oder über das Browsermenü.
- **iPhone, iPad:** in Safari „Teilen → Zum Home-Bildschirm“.

## Tastatur am Rechner

| Taste | Wirkung |
| --- | --- |
| W, A, S, D | über das Gelände bewegen, mit Umschalttaste schneller |
| Pfeiltasten | gewähltes Objekt verschieben |
| R | gewähltes Objekt um 15° drehen |
| Entf | gewähltes Objekt löschen |
| Strg + Z, Strg + Umschalt + Z | rückgängig, wiederholen |

## Leitungen an Objekte anschließen

Trinkwasser, Warmwasser, Abwasser, Strom und Gas lassen sich mit Objekten verbinden: beim Zeichnen das Objekt antippen oder später einen Punkt der Leitung darauf ziehen. Der Punkt sitzt dann am Rand des Objekts und geht beim Verschieben und Drehen mit. Lösen: Punkt wegziehen oder „Lösen“ wählen. „Andocken“ schaltet das Ganze ab. An Zelte selbst wird nicht angedockt.

Bei Trinkwasser, Warmwasser und Abwasser gibt es dazu Y-Stücke und Absperrhähne. Ein Y-Stück entsteht, wenn ein Punkt einer Leitung auf einer anderen Leitung gleicher Art sitzt, oder über „Y-Stück“ an der gewählten Leitung. Absperrhähne setzt du beim Zeichnen am letzten Punkt oder später an jeder Stelle; ziehen verschiebt sie. Beides steht in der Materialliste und im PDF.

Strom gibt es einphasig (230 V) und als Drehstrom (400 V), umstellbar unter „Stromart“. Kabel aus älteren Plänen bleiben „ohne Angabe“, bis du sie zuordnest. Mehrfachstecker sitzen wie Absperrhähne auf dem Kabel; von einem Stecker können mehrere Kabel gleicher Art abgehen. Den Übergang von Drehstrom auf 230 V bildet das Objekt Stromverteiler.

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `public/js/scene.js` | 3D-Szene, Himmel und Sonnenstand, alle Objekte |
| `public/js/app.js` | Bedienung, Plan, Rückgängig |
| `public/js/osm.js` | Koordinaten und OpenStreetMap-Daten |
| `public/js/haus.js` | Gebäude der Umgebung: Dächer, Fassaden, Türen und Tore aus Grundriss und Kartenangaben |
| `public/js/helfer.js` | Zeltvorlagen, Einpassen, Magnet, Kochertypen mit Leistung und Töpfen |
| `public/js/pdf.js` | Aufbauplan als PDF |
| `public/js/store.js` | Speicher auf dem Gerät (IndexedDB) |
| `public/standard.lagerplan.json` | Plan, den neue Besucher sehen. Zum Ändern in der App „Als Datei sichern“ und die Datei unter diesem Namen ersetzen |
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
- Gebäude der Umgebung: Grundriss und Lage stammen aus OpenStreetMap, ebenso Höhe, Stockwerke, Dachform, Farben und Gebäudeteile, soweit dort eingetragen. Alles andere (Dach, Fenster, Türen, Farben) ist nach Gebäudeart und Grundfläche geschätzt.
- Aufbauplan: Blatt 1 zeigt nur Zelte und Fahrzeuge. Reichen Leitungen oder Objekte weit hinaus, folgt ein Umgebungsblatt. Auf den Zeltblättern teilen sich gleich benannte Objekte eine Nummer, die Legende nennt jede Bezeichnung einmal mit Anzahl. Symbole für die Zeltblätter stehen in `pdf.js` unter `SYM`.
- Maße und Gerüst der Lanco-Zelte folgen den Angaben und Stücklisten des Herstellers. Der MAN M90 und sein Anhänger sind nach einem Foto geschätzt. Alle anderen Objekte haben Richtmaße.
- Das Gelände ist eben. Der Plan ersetzt keine Statik-, Brandschutz- oder Trinkwasserplanung.

## Rechte

Kartendaten © OpenStreetMap-Mitwirkende, ODbL. three.js: MIT (`public/vendor/three-LICENSE.txt`). Schrift Barlow: SIL OFL (`public/fonts/OFL.txt`). Für den übrigen Code ist noch keine Lizenz festgelegt.
