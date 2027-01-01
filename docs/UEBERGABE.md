# Übergabe – Workspace-Manager

## Hier weitermachen (Stand 2026-12-31)

**Oberfläche vereinfachen: alle 7 Schritte fertig**, Plan und Befunde in
`docs/superpowers/plans/2026-12-31-ui-vereinfachung.md`. Auf `origin/main` gepusht, noch kein Release (Version bleibt V2.2.2).
**Nächster Schritt:** Release nur auf Wunsch des Users (Version in `__init__.py` hochziehen, volle Tests vorher).

| Fertig | Wo |
|---|---|
| 1–3: Totes entfernt, einheitliche Texte, ein Menü „Datei“, sicheres Erkennen von Änderungen | `topbar/FileMenu.tsx`, `utils/unsavedChanges.ts`, `leaveCurrent()`/`watchLoad()` in `App.tsx` |
| 4: „In Workflow einfügen“, „Workflow öffnen“ | `model-manager/insertModel.ts`, `gallery/components/OpenWorkflowButton.tsx`, `loadFilePath()` in `App.tsx` |
| 5: Werkzeugzeilen mit „Mehr“, LoRAs in einer Abfrage | `library/MoreMenu.tsx`, `library/workflowFilter.ts`, `install-models/util/modelTypes.ts` |
| 6: angedockte Leiste, vorübergehendes Fenster | `library/dockNavigation.ts`, `library/useLibraryJump.ts`, `library/libraryState.ts` |
| 7: Bildansicht, Galerie ohne Workflow, Prompt-Formular, Einstellungen | `gallery/`, `prompt-library/PromptEditor.tsx`, `settings/SettingsSection.tsx` |

**Fallen:** Die Workflow-Kennung nie am lebenden Graphen ändern, immer mit richtiger Kennung neu laden. Gewürfelte
Seeds, Ansicht und Knoten-Reihenfolge zählen nicht als Änderung. Gesperrte Workflows fragen nie nach. Menüs und
Popover bekommen Aussehen und Ebene aus `library/menuTheme.ts`, in Karten gehören sie in ein `Portal` (sonst
abgeschnitten). Auswahlfelder nur als `library/LibSelect.tsx`, nie natives `<select>`. Aus Bereichen heraus schließen mit
`closeAll` (LibraryContext), nicht `resetRoutes`, sonst geht das Dock mit zu.

**Danach (2027-01-01, lokal committet):** alle Menüs und Auswahllisten im neuen Stil; Kartenmenü und Löschfrage waren
abgeschnitten; Workflow-Raster fehlte nach dem Neuladen (`models.css` lädt jetzt mit der Bibliothek).

**Bewusst anders / offen:** Galerie startet auch über die Seitenleiste mit „Dieser Workflow“, wenn einer offen ist
(galerie-8). README-Bilder zeigen noch die alte Oberfläche.

**Geprüft:** im Browser mit ComfyUI 0.27.0, Frontend 1.45.20 (Testordner per `--base-directory`), 193 Frontend-Tests.
**Nicht geprüft:** Ziehen aus der angedockten Leiste, Frontend 1.55 und neuer, RunPod, schwebende Leiste. Backend unverändert.

### Stand v2.2.2 (2026-12-30)

**Release `v2.2.2` auf GitHub (`origin`, breiti35).**
Anlass: auf Runpod blieb „Checkpoints“ leer.

| Behoben | Ursache |
|---|---|
| „Checkpoints“ leer | Krea-2-/Z-Image-Modelle liegen in `diffusion_models`, der Startfilter zeigte nur `checkpoints` → `modelFolders.ts` |
| Checkpoint-Download im falschen Ordner | ohne Text-Encoder/VAE (Safetensors-Kopf vorab gelesen) oder `.gguf` → jetzt `diffusion_models`; selbst gewählter Ordner gilt immer |
| Karte dauerhaft ohne Name/Bild | halb geladene Datei gehasht, Hash nie erneuert → Cache merkt sich Größe/Zeit (`stat:`-Einträge), alte Einträge gelten weiter |
| Workflow „SD1.5 x“ wurde „SD1“; verbotene Zeichen unter Windows | `create_workflow_file_sync` |
| Datenverlust beim Speichern | erst Datei, dann indexdb; atomar geschrieben (`ReplaceFileW` erhält die Erstellzeit) |
| Galerie „In neuem Workflow laden“ | lief parallel, falsche Workflow-ID |
| Download hing nach Verbindungsabriss | neue Route `/model_manager/download_status` |
| Prompt-Bibliothek, Sperre/Titelbild, ZIP-Export mit mehreren Browsern | alte Browser-Kopien |
| Sprache nach F5 englisch; Civitai-Key an fremde Hosts; Drag & Drop; Notiz bei Esc; WebP/Video-Metadaten; Kopieren über http | siehe Commits |

**Im Browser geprüft (ComfyUI 0.27.0, Port 8189):** Checkpoint-Anzeige, Drag & Drop, Name mit Punkt, Galerie-Laden,
Speichern nach 502, Sprache. **Nicht geprüft:** echter Pod (0.45.6/0.49.0), Modell-Download über die Oberfläche.

**Nächste Schritte:** im Runpod-Image `WORKSPACE_MANAGER_REF=v2.2.2`
(macht nur die Runpod-Instanz; `runpod-sdxl` steht noch auf v2.1.0).

**Offen (mit User klären):** alte falsche Hashes heilen nur, wenn sich die Datei ändert (sonst Ordner
`node_data/workspace-manager-hash` löschen → hasht alles neu); Client-Hash beim Install ungeprüft;
`/workspace/get_settings` liefert den Civitai-Key; `.zip`-Downloads; Notiz-Symbol auf Modellkarte.
Fahrplan: nur noch Nr. 13 Recipe-System (groß, erst Plan vorlegen).

## Vorheriger Stand (2026-12-18, v2.2.1)

**Release `v2.2.1` auf GitHub (`origin`, breiti35).** Anlass: auf Runpod (ComfyUI v0.45.6,
Frontend 1.58.5) „funktioniert der Manager nicht mehr“; genaues Fehlerbild ist noch nicht bekannt.

| Behoben | Ursache |
|---|---|
| Vorhandene Workflows ließen sich in einem neuen Browser/Pod nicht öffnen („Workflow not found!“) | seit dem Redesign (v2.1.0) liest die Liste nur die Platte, `get()` aber nur die indexdb; neue Pod-URL = leere indexdb → `scanAllWorkflows()` spiegelt jetzt |
| Ordner fehlten, Namen mit „.json“ | `FoldersTable.listAll()` las nur die indexdb; Scan liefert jetzt `relPath` |
| Nach F5 immer „ungespeichert“ | eigene Felder in `workspace_info` → `utils/sameWorkflow.ts` |
| Discover-Filter veraltet (z. B. „Krea 2 Turbo“ fehlte) | Civitai `/enums` ohne CORS → Route `/model_manager/civitai_base_models` |
| Log meldete V2.1.0 | `version` in `__init__.py` (bei jedem Release mitziehen!) |
| Frontend-Tests liefen unter Node 26 nicht | Schalter entfernt → esbuild im Load-Hook (`ts-resolver.mjs`) |

**Im Browser geprüft (Testinstanz ComfyUI 0.27.0 + Frontend 1.58.5):** Leiste, alle Bereiche, Workflow neu/öffnen/
ändern/speichern/F5, Unterordner, Galerie-Suche/Favorit/Auswahl, Modell-Notiz, Modell löschen, Discover, Dock.
Frontend 1.62.3 (neuestes): nur Leiste + Bereiche, mit v2.2.0. **Nicht geprüft:** Backend 0.45.6, Runpod-Proxy, andere Nodes.

**Nächste Schritte:** im Runpod-Image `WORKSPACE_MANAGER_REF=v2.2.1`
(macht nur die Runpod-Instanz; v2.2.0 enthält den Öffnen-Fehler noch).

**Offen (mit User klären):** Hash-Cache ohne mtime/Größe (Umstellung hasht auf Runpod alles neu); Client-Hash beim
Install ungeprüft; `/workspace/get_settings` liefert den Civitai-Key; `.zip`-Downloads; Notiz-Symbol auf Modellkarte.
Fahrplan: nur noch Nr. 13 Recipe-System (groß, erst Plan vorlegen).

## Vorheriger Stand (2026-10-24, gepusht)

**UI-Redesign Schritte 1–7 fertig** (Brief `docs/superpowers/specs/2026-10-18-navigation-redesign-brief.md`,
Richtung `.impeccable/surfaces/ui-src.md`, `DESIGN.md`): Bibliotheksfenster mit Schrank-Seitenleiste, alle Bereiche im
Karteistil, Kompaktleiste im Dock (`ui/src/library/compact/`), Dock-Bereiche in den Einstellungen wählbar (`dockSections`).
README neu (DE + kurzer EN-Teil, Screenshots `docs/images/`).

**Topbar-Einhängen (v2.1.1):** `ui/src/topbar/Topbar.tsx` hängt sich über `app.menu.settingsGroup.element.before(...)`
ein – wie Crystools/ComfyUI-Manager, stabil über Frontend-Updates. Fallback: alter Selektor `.actionbar …`, dann
schwebende Leiste. Geprüft mit Frontend 1.45.20 und 1.55.18.

**Offene Review-Punkte:** Hell-Theme-Werte (nur gerechnet), Kürzel für die Bibliothek, farbiger border-left >1px im
alten Inhalt (WorkflowListItem, ModelDetailView, InstallDetailView, GallerySidebar), Fokus-Trap im Fenster, Kartentitel
einzeilig abgeschnitten, Workflows-Screenshot fehlt in der README.

**Test:** `G:\Weiterentwicklung\ComfyUI` → `venv/Scripts/python.exe main.py --port 8189 --cpu` (Frontend 1.45); mit
`--front-end-root "G:/ComfyUI/venv_windows/Lib/site-packages/comfyui_frontend_package/static"` gegen 1.55. Chrome-
Erweiterung war zuletzt nicht verbunden → puppeteer-core im Scratchpad. Keine Frontend-Tests per `npm test`;
`pwsh scripts/run_tests.ps1` für alles.

**Produktiv-Installation:** `G:\ComfyUI` existiert nicht mehr (Stand 2026-12-18); Test nur in `G:\Weiterentwicklung\ComfyUI`.

## Release-Stand

**Release:** `v2.1.1` auf GitHub (`main` = `d07a2ff`). `v2.1.0` = Redesign, `v2.1.1` = Topbar über `app.menu`.
`upstream` (11cafe) nie pushen, nur `origin` (breiti35).

**Runpod-Images** (Repos, Dockerfiles und **Docker-Builds** macht ausschließlich die Runpod-Instanz – hier nicht bauen,
pushen oder abbrechen; GitHub-Actions-Minuten sind aufgebraucht, daher baut sie lokal):
| Image | Repo | Manager |
|---|---|---|
| `breiti185261/comfyui-minimax-h3` (Git-Tag `v13`) | `G:\Entwicklungsordnung
unpod` | `ARG WORKSPACE_MANAGER_REF=v2.1.0`, Auftrag für `v2.1.1` übergeben |
| `ghcr.io/breiti35/comfyui-krea2` (Git-Tag `v6`) | `G:\Entwicklungsordnung
unpod-krea2` | dto. |

Beide `start.sh`: `is_default: true` in extra_model_paths, `WORKSPACE_MANAGER_HASH_DIR` und
`WORKSPACE_MANAGER_MODEL_ROOT` aufs Volume. `WORKSPACE_MANAGER_BROWSE_ROOTS` bewusst NICHT gesetzt.

**Offen**
1. Pod-Test durch den User: `git describe --tags` = v2.1.1, Topbar in der Aktionsleiste, Modell-Panel vollständig, LoRA landet
   unter `/workspace/ComfyUI/models/loras`, nach Neustart kein Re-Hash. Bei Fehler: Log
   `/workspace/comfyui_<pod-id>_nohup.log` → Fix als `v2.1.2`.
2. Bekannte Restpunkte: `.zip` als Download-Endung abgelehnt (bei Bedarf freigeben);
   `/workspace/get_settings` liefert den Civitai-Key an jeden mit Pod-URL (ComfyUI hat keine Auth);
   `ui/src/components/Overlay.tsx` unbenutzt.
3. Fahrplan offen (`docs/superpowers/2026-07-14-modernization-roadmap.md`): Nr. 4 Galerie-Suche/
   Favoriten, 6 Modell-Notizen, 7 Galerie-Mehrfachauswahl, 13 Recipe-System.

**Manager-Update ausrollen:** neues Tag (v2.1.x) pushen → in beiden Dockerfiles
`WORKSPACE_MANAGER_REF` anheben → Image bauen/pushen (macht die Runpod-Instanz lokal). Ohne ARG-Änderung nimmt der
Registry-Cache den alten Klon!
