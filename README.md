# Gartenplaner

Native App für Android-Tablet und iPhone: Grundstück zeichnen, Beete anlegen und bepflanzen,
gute und schlechte Beetnachbarn erkennen, jedes Jahr neu planen.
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
| `.github/workflows/` | Builds für Android (APK) und iPhone (IPA) |

`android/` wird beim Build aus `app.json` erzeugt und nicht eingecheckt.

## Daten und Abgleich

Alles wird zuerst auf dem Gerät gespeichert und läuft deshalb auch ohne Netz. Sind die
Supabase-Werte gesetzt, gleichen sich die Geräte ab; bei Konflikten gewinnt die neuere Änderung.
Es gibt keine Anmeldung: Die App weist sich mit einem geheimen Garten-Schlüssel aus. Wer die APK
oder IPA hat, kann ihn auslesen. Das Repo ist öffentlich; deshalb werden die Builds nie als
Release veröffentlicht, sondern nur als Artefakt (Download nur für angemeldete GitHub-Nutzer).

Einrichten:

1. `supabase/migrations/20261218120000_garten.sql` im Supabase-Dashboard (SQL Editor) ausführen.
2. URL und Publishable Key in `.env` eintragen (Vorlage: `.env.example`).
3. Alle drei Werte aus `.env` als Repository-Secrets bei GitHub anlegen.

## Entwickeln

```bash
npm install
npx expo start
npm test
npx expo lint
npx tsc --noEmit
```

## APK bauen

Auf GitHub unter **Actions → Android-Build (APK) → Run workflow** starten. Die fertige APK
liegt im Lauf unter **Artifacts** (Download nur angemeldet, 30 Tage) und lässt sich direkt auf
dem Tablet installieren. Bewusst kein öffentliches Release, siehe unten.

## iPhone

**Actions → iOS-Build (Sideloadly)** erzeugt eine unsignierte IPA als Artefakt, die mit Sideloadly
installiert wird. Auch hier bewusst kein öffentliches Release.
