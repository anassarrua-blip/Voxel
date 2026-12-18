# Voxel

Ein kompaktes Minecraft-ähnliches Browserspiel mit isometrischer Voxel-Welt, prozedural erzeugtem Terrain, Bäumen, Blockabbau und Blockplatzierung. Die Implementierung verwendet vanilla JavaScript und Canvas 2D ohne Abhängigkeiten oder Build-Schritt.

## Start

```bash
npm start
```

Dann [http://127.0.0.1:8080](http://127.0.0.1:8080) öffnen. Der Server bindet ausschließlich an `127.0.0.1`. Ein anderer Port kann über `PORT` gesetzt werden.

## Steuerung

- `WASD` oder Pfeiltasten: Bewegen
- `Shift`: Sprint
- `Leertaste`: Springen
- Linksklick: Block abbauen
- Rechtsklick: Ausgewählten Block an der getroffenen Seite platzieren
- `1` bis `8`: Blockauswahl
- `R`: Zurück zur Spawn

## Tests

```bash
npm test
```
