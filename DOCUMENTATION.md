# Documentation du Projet : ClearX

ClearX est une application de bureau conçue pour le traitement, la validation et la réorganisation de fichiers Excel de suivi d'interventions. Elle permet de segmenter un fichier maître en plusieurs onglets par intervenant tout en appliquant des règles de validation métier strictes.

## 1. Architecture Globale

L'application est basée sur **Electron**, avec une architecture modulaire séparée en dossiers selon le principe de **Clean Code** et **Clean Architecture** :

```
/ (racine)
├── src/
│   ├── main/               # Processus principal Electron (Node.js)
│   │   ├── index.js        # Point d'entrée (app lifecycle)
│   │   ├── window.js       # Création de la fenêtre
│   │   ├── ipc/
│   │   │   ├── index.js            # Enregistrement des handlers
│   │   │   ├── file-handlers.js    # Dialog ouverture/sauvegarde
│   │   │   ├── process-handlers.js # Traitement Excel, ZIP, modèles
│   │   │   └── window-controls.js  # Contrôles fenêtre (minimize/maximize/close)
│   │   └── services/
│   │       ├── chatbot-service.js  # API Gemini + SYSTEM_PROMPT
│   │       └── quota-manager.js    # Quota journalier
│   ├── preload/
│   │   └── index.js        # Pont sécurisé (contextBridge)
│   ├── renderer/            # Interface utilisateur (navigateur)
│   │   ├── index.html      # Structure HTML
│   │   ├── style.css       # Styles (thème sombre/clair)
│   │   ├── i18n.js         # Internationalisation (t, translateDOM)
│   │   ├── app.js          # Point d'entrée UI (init, setLanguage, resetAll)
│   │   ├── locales/        # Traductions par langue
│   │   │   ├── fr.js
│   │   │   ├── en.js
│   │   │   └── mg.js
│   │   ├── modules/        # Modules fonctionnels
│   │   │   ├── theme.js         # Thème dark/light
│   │   │   ├── file-handling.js # Drag & drop, sélection fichiers
│   │   │   ├── settings.js      # Paramètres utilisateur
│   │   │   ├── templates.js     # Gestion des modèles
│   │   │   ├── history.js       # Historique sidebar
│   │   │   ├── processing.js    # Traitement, progression, résultats
│   │   │   └── chatbot.js       # Chatbot clearXBot
│   │   └── utils/          # Utilitaires
│   │       ├── dom.js      # showSection, hideSection, setStatus, showModal
│   │       └── format.js   # formatBytes, formatDateTime, animateValue
│   └── processor/           # Moteur de traitement Excel
│       ├── index.js        # processExcel (point d'entrée)
│       ├── config.js       # buildConfig, getDefaultConfig
│       ├── validation.js   # validate, toSheetName, colIdxToLetter
│       ├── styles.js       # applyStyles, colorRow, COLORS
│       └── duration.js     # parseDuration, formatDuration
├── assets/                  # Images, fonts
├── .env                     # Clés API
└── package.json
```

L'architecture suit le modèle de sécurité d'Electron avec une séparation stricte :
*   **Main Process** (`src/main/`) : Gère le cycle de vie de l'application et les opérations système lourdes.
*   **Preload Script** (`src/preload/`) : Agit comme un pont sécurisé (Bridge) entre le système et l'interface.
*   **Renderer Process** (`src/renderer/`) : Gère l'interface utilisateur (UI) et les interactions.
*   **Processor** (`src/processor/`) : Module dédié au traitement pur des données Excel.

---

## 2. Rôle des Modules

### `src/main/index.js` (Processus Principal)
Point d'entrée de l'application :
*   Création et configuration de la fenêtre principale (`BrowserWindow`).
*   Gestion des événements de cycle de vie (ouverture, fermeture).
*   Appel à `setupAllHandlers()` pour enregistrer tous les IPC handlers.

### `src/main/ipc/` (Handlers IPC)
Décomposé par responsabilité :
*   `file-handlers.js` : `open-file-dialog`, `save-file`, `open-file`, `get-file-data`
*   `process-handlers.js` : `process-excel`, `create-batch-zip`, `generate-template`
*   `window-controls.js` : `window-minimize`, `window-maximize`, `window-close`, `set-lang`

### `src/main/services/` (Services)
*   `chatbot-service.js` : Gère l'appel à l'API Gemini (`chat-send`) et l'export d'historique (`chat-export`). Contient le `SYSTEM_PROMPT`.
*   `quota-manager.js` : Limite à 5 requêtes/jour pour le chatbot, mode admin.

### `src/preload/index.js` (Pont de Sécurité)
Utilise `contextBridge` pour exposer `window.clearX` avec des méthodes limitées et sécurisées.

### `src/renderer/` (Interface Utilisateur)
Modules découpés par fonctionnalité :
*   `app.js` : Initialisation, changement de langue, reset global.
*   `modules/file-handling.js` : Drag & drop, clic pour parcourir, fallback URI pour Linux Wayland.
*   `modules/processing.js` : Bouton Traiter, barre de progression, affichage des résultats modaux.
*   `modules/settings.js` : Sauvegarde/chargement des paramètres JSON.
*   `modules/templates.js` : CRUD de modèles, téléchargement de fichiers vierges.
*   `modules/history.js` : Sidebar d'historique avec recherche.
*   `modules/chatbot.js` : Interface complète du chatbot clearXBot.
*   `modules/theme.js` : Bascule thème sombre/clair.
*   `utils/dom.js` : Helpers DOM (showSection, hideSection, setStatus, showModal).
*   `utils/format.js` : Formatage (bytes, dates, animations, delay).

### `src/processor/` (Moteur de Traitement)
Décomposé par responsabilité technique :
*   `index.js` : Fonction `processExcel()` orchestrant la lecture, validation, génération du classeur.
*   `config.js` : Construction de la configuration à partir des settings utilisateur.
*   `validation.js` : Validation d'une ligne selon les règles métier.
*   `styles.js` : Application des couleurs et bordures Excel.
*   `duration.js` : Parsing et formatage des durées (heures/minutes).

---

## 3. Communication entre Modules (IPC)

La communication repose sur le protocole **IPC (Inter-Process Communication)** d'Electron :

1.  **Renderer → Main** : L'interface demande une action (ex: `clearX.processFile(...)`).
2.  **Invoke / Handle** : Le Renderer utilise `ipcRenderer.invoke` (asynchrone), et le Main répond via `ipcMain.handle`.
3.  **Transmission de données** : Les fichiers sont transmis sous forme d'**ArrayBuffer** pour la performance.

---

## 4. Logiques Métier et Validation

### Règles de Validation
Le module `src/processor/validation.js` vérifie plusieurs points critiques :
*   **Colonne D (État)** : Doit être "Facturable" ou "Non facturable".
*   **Colonne E (Action)** : Doit être "Pause" ou "Production".
*   **Cohérence** : Si l'action est "Pause", l'état doit être "Non facturable". Inversement pour "Production".
*   **Dépendances** : Vérification que certaines colonnes ne sont pas vides si d'autres sont remplies (ex: colonnes G/H et I/J/K).
*   **Format du Délai** : Vérifie que la colonne de délai contient une durée valide.

### Calcul des Totaux
À la fin de chaque onglet intervenant, l'application génère automatiquement des lignes de résumé :
*   Cumul des heures par type d'activité.
*   Calcul d'un **Total Général**.
*   Formatage des durées en format décimal européen (ex: `1,50 h`).

---

## 5. Interface (Frontend)

L'interface est construite en HTML5/CSS3 pur avec des modules JavaScript vanilla :
*   **Design** : Thème sombre/clair (Dark/Light Mode) avec variables CSS.
*   **Zone de Dépôt** : Drag & drop avec fallback URI pour linux.
*   **Modale de Résultats** : Statistiques animées, liste des intervenants.
*   **Paramètres** : Éditeur JSON pour les règles de validation personnalisées.
*   **Modèles** : CRUD de modèles réutilisables avec colonnes configurables.
*   **Chatbot** : Interface flottante avec IA Gemini, quota journalier.

---

## 6. Dépendances Clés

*   **electron** : Framework principal (v41).
*   **exceljs** : Lecture, manipulation et écriture de fichiers XLSX.
*   **fs-extra** : Manipulation simplifiée du système de fichiers.
*   **archiver** : Création d'archives ZIP pour le traitement par lots.
*   **dotenv** : Gestion des variables d'environnement (clé API Gemini).

---

## 7. Build & Distribution

Les builds sont gérés par electron-builder :

```bash
npm start                    # Lancement en développement
npm run build:linux          # Build AppImage + deb
npm run build:win            # Build zip + portable (Windows)
npm run build:all            # Build Linux + Windows
```

La configuration de build se trouve dans `package.json` (champ `"build"`).
