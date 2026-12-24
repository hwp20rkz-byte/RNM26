# claude-red for Android

An offline, native Android reference app for the
[claude-red](https://github.com/SnailSploit/Claude-Red) offensive-security skill
library. It packages all **79 skills across 23 categories** into a fast,
searchable field companion for **authorized** red-team engagements, scoped bug
bounties, CTFs, labs, and operator training.

> ⚠️ **Authorized use only.** This app is a *reference* — it documents real
> attack methodology but executes nothing against any target. Using these
> techniques against systems you do not own or are not explicitly authorized to
> test is illegal in most jurisdictions. You are responsible for staying in
> scope and within the law.

---

## What it is (and what it is not)

The upstream `claude-red` project is a collection of `SKILL.md` methodology
documents that prime Claude to act as a domain specialist. This app is the
**mobile, offline embodiment of that corpus** — a reader/organizer, not a
weapon:

- ✅ Browse, search, and read the full methodology text offline.
- ✅ Save favorites and keep private, per-engagement notes on-device.
- ✅ Copy payloads/commands straight from rendered code blocks.
- ❌ It does **not** run scans, send packets, launch exploits, or automate any
  attack. There is no offensive capability compiled in.

## Features

- **Full corpus, offline** — the entire library ships in `assets/skills.json`
  (~3.6 MB). No network, no account, no sign-in.
- **Zero permissions** — the app declares **no** Android permissions at all
  (`AndroidManifest.xml`). No network, location, storage, or telemetry.
- **Category browser** — 23 categories with per-category skill lists.
- **Ranked full-text search** — title/description/body search with context
  snippets and relevance ordering.
- **Rich Markdown renderer** — headings, lists, tables, blockquotes, inline
  styles, links, and fenced **code blocks with one-tap copy**.
- **Favorites** — pin skills for quick field access (Room-backed).
- **Engagement notes** — free-form or skill-attached notes, stored locally and
  included in on-device backup rules only.
- **First-run authorization gate** — explicit legal/authorization acknowledgment.
- **Operator engagements** — manage **authorized** engagements end to end:
  scope + out-of-scope, a **required written authorization basis**, assets/hosts
  with status, and findings with severity/CVSS/evidence/remediation. Generates a
  **Markdown assessment report** (share/export) — and refuses to generate one if
  no authorization is recorded. Tracks the work; executes no attacks.
- **Material 3**, dark-first "operator" theme with light mode, edge-to-edge,
  dynamic status bar.

## Tech stack

| Concern | Choice |
|---|---|
| Language | Kotlin 2.0 |
| UI | Jetpack Compose + Material 3 |
| Navigation | Navigation-Compose |
| Async | Coroutines + Flow |
| Persistence | Room (favorites/notes/recents) + DataStore (prefs) |
| Serialization | kotlinx.serialization |
| DI | Manual `AppContainer` (no framework) |
| Markdown | Custom dependency-free parser + Compose renderer |
| Min / Target SDK | 26 / 35 |

## Architecture

```
ClaudeRedApp (AppContainer: SkillRepository + UserRepository)
 └── MainActivity
      └── ClaudeRedRoot (disclaimer gate)
           └── ClaudeRedNavGraph
                ├── Home        (categories, stats, recents, search entry)
                ├── Category    (skills in a category)
                ├── Detail      (markdown render, favorite, share, notes)
                ├── Search      (debounced ranked search)
                ├── Favorites
                ├── Notes / NoteEdit
                └── About
```

- `data/SkillRepository` loads the bundled JSON once and serves categories,
  lookups, and ranked search on a background dispatcher.
- `data/UserRepository` wraps Room DAOs and a DataStore preference.
- Each screen has a lightweight `ViewModel` built via a `viewModelFactory` that
  reads the `AppContainer` from `CreationExtras` — no Hilt.

## Build

Requires Android Studio (Ladybug or newer) **or** a configured Android SDK.

```bash
# Android Studio: File ▸ Open ▸ select this folder, then Run.

# Command line (with a local Android SDK + local.properties sdk.dir set):
./gradlew :app:assembleDebug
# APK → app/build/outputs/apk/debug/app-debug.apk
```

> The Gradle wrapper is pinned to 8.14.3. AGP 8.7.3 requires JDK 17+.

## Regenerating the data asset

The offline corpus is produced from the upstream `SKILL.md` files:

```bash
python3 tools/gen_skills.py /path/to/Claude-Red app/src/main/assets/skills.json
```

(The generator used to build the bundled asset is included under `tools/`.)

## Attribution & license

Skill **content** © the `claude-red` contributors, distributed under the
**MIT License**. This app packages that content for offline mobile reference
and is **not affiliated with or endorsed by** the upstream authors. The app
source itself is provided for the same authorized-use context as the corpus.
