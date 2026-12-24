# Biggi im Garten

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
| `assets/icon.svg` | Vorlage für App-Icon und Startbild |
| `assets/images/` | App-Icon und Startbild |
| `.github/workflows/` | Builds für Android (APK) und iPhone (IPA) |

`android/` wird beim Build aus `app.json` erzeugt und nicht eingecheckt.

## Grundstück

Grundlage ist Flurstück 1508, ausgemessen aus der amtlichen Liegenschaftskarte, Genauigkeit etwa ±0,2 m (`src/lib/parcel.ts`).
Quelle: LGL-BW (2026) Datenlizenz Deutschland – Namensnennung – Version 2.0, www.lgl-bw.de

## Pflanzenwissen

200 Pflanzen in `src/lib/plants.ts` mit Familie, Standort, Wasser- und Nährstoffbedarf sowie
Reihen- und Pflanzabstand. Eine Tilde kennzeichnet Erfahrungswerte ohne Beleg, die App schreibt
dort „ca.“. Die Beetnachbarn stehen je Quelle getrennt in `src/lib/companions.ts`; widersprechen
sich Quellen, gilt das Paar als strittig. Alle Quellen sind dort und in der App verlinkt (am Ende
der Pflanzenauswahl).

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

## Live testen mit Expo Go

1. Expo Go aus dem Play Store bzw. App Store installieren.
2. Auf dem PC `npm run go` starten.
3. Den QR-Code scannen: auf Android in Expo Go, auf dem iPhone mit der Kamera.

Tablet, iPhone und PC müssen im selben WLAN sein. Klappt das nicht, etwa wegen der Windows-Firewall
oder eines Gäste-WLANs, hilft `npx expo start --go --tunnel`. Änderungen am Code erscheinen
sofort auf allen Geräten. Die Daten aus Expo Go gleichen sich wie gewohnt über Supabase ab.

## APK bauen

Auf GitHub unter **Actions → Android-Build (APK) → Run workflow** starten. Die fertige APK
liegt im Lauf unter **Artifacts** (Download nur angemeldet, 30 Tage) und lässt sich direkt auf
dem Tablet installieren. Bewusst kein öffentliches Release, siehe unten.

## iPhone

**Actions → iOS-Build (Sideloadly)** erzeugt eine unsignierte IPA als Artefakt, die mit Sideloadly
installiert wird. Auch hier bewusst kein öffentliches Release.
