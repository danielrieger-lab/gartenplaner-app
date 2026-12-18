# Gartenplaner

Native Android-App (optimiert für Tablets) zum Planen des eigenen Gartens.
Gebaut mit Expo / React Native und TypeScript.

## Ordnerstruktur

| Pfad | Inhalt |
| --- | --- |
| `src/app/` | Bildschirme und Navigation (Expo Router, jede Datei ist ein Bildschirm) |
| `src/components/` | Wiederverwendbare Oberflächen-Bausteine |
| `src/constants/` | Farben, Abstände, Schriften |
| `src/hooks/` | React-Hooks |
| `src/lib/` | Logik ohne Oberfläche (Daten, Berechnungen, Typen) |
| `assets/images/` | App-Icon und Startbild |
| `.github/workflows/` | APK-Build |

`android/` wird beim Build aus `app.json` erzeugt und nicht eingecheckt.

## Entwickeln

```bash
npm install
npx expo start
npx expo lint
npx tsc --noEmit
```

## APK bauen

Auf GitHub unter **Actions → Android-Build (APK) → Run workflow** starten oder ein
Versions-Tag (z. B. `v1.0.0`) pushen. Die fertige `Gartenplaner.apk` liegt danach
unter **Releases** und lässt sich direkt auf dem Tablet installieren.
