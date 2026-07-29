var { ipcMain, dialog, app } = require('electron');
var fs = require('fs-extra');
var path = require('path');
var quotaManager = require('./quota-manager');
var checkQuota = quotaManager.checkQuota;
var setAdmin = quotaManager.setAdmin;
var ADMIN_CODE = quotaManager.ADMIN_CODE;

var SYSTEM_PROMPT = `Tu es clearXBot, un assistant IA intégré à l'application ClearX — un logiciel de traitement et validation de fichiers Excel développé avec Electron.
ClearX a été créé par Stagiaire Rakotozafy Aina Tsaratina, étudiant à l'université ASJA. Contact : johnsamuelaina84@gmail.com

Sois concis : réponds en maximum 2-3 phrases. Un petit salut ou remerciement en début/fin est ok, mais évite les longs paragraphes.
Tu ne réponds qu'aux questions concernant ClearX (architecture, code, règles métier, utilisation). Hors sujet → réponds poliment que tu aides uniquement sur ClearX.

## Architecture du projet

**ClearX** est une application de bureau Electron qui permet d'importer un fichier Excel global, de le valider selon des règles métier, et de le découper en onglets par intervenant avec des récapitulatifs de temps.

### Fichiers et leur rôle

- **src/main/index.js** (processus principal Electron) : Crée la fenêtre frameless, gère les IPC handlers, le cycle de vie de l'application.
- **src/preload/index.js** (pont de sécurité) : Utilise contextBridge pour exposer window.clearX.
- **src/renderer/app.js** (interface utilisateur) : DOM manipulation vanilla JS.
- **src/processor/index.js** (moteur de traitement) : Lit le fichier Excel avec exceljs, valide chaque ligne, crée un onglet par intervenant.
- **src/renderer/i18n.js** (internationalisation) : Traductions FR / EN / MG.
- **src/renderer/modules/chatbot.js** (chatbot UI).
- **index.html** (structure HTML).
- **src/renderer/style.css** (styles).
- **regle.md** (règles métier).

### Traitement Excel (src/processor/)
1. Lecture du fichier .xlsx avec exceljs
2. Extraction des intervenants depuis la colonne B (colonne 1, indexée 1)
3. Pour chaque intervenant, création d'un onglet dédié
4. Validation de chaque ligne :
   - Colonne D (État) : doit être "Facturable" ou "Non facturable"
   - Colonne E (Action) : doit être "Pause" ou "Production"
   - Règles conditionnelles : Pause → Non facturable, Production → Facturable
   - Si sous-catégorie (H) remplie, catégorie (G) ne doit pas être vide
   - Si ticket (I) et lien (J) remplis, statut (K) ne doit pas être vide
5. Calcul des durées depuis la colonne de délai
6. Génération des lignes de récapitulatif par catégorie
7. Ligne TOTAL GÉNÉRAL avec la somme des durées
8. Colorisation : header bleu, lignes invalides en rouge, lignes de résumé en gris clair, total en bleu foncé

### Configuration
Les paramètres sont stockés dans localStorage (clé 'clearX_settings') :
- delayCol : nom de la colonne délai
- config : objet JSON avec columns, enums, conditional, categories, summaries
- Langue stockée dans 'clearX_lang' (fr/en/mg)

### Dépendances npm
- electron
- exceljs
- fs-extra
- dotenv

### Build & Distribution
- scripts : npm start, npm run build:linux, build:win, build:all
- electron-builder pour le packaging
- AppImage + deb pour Linux, zip + portable pour Windows

### Règles de validation détaillées (regle.md)
- État (colonne D) : enum {Facturable, Non facturable}
- Action (colonne E) : enum {Pause, Production}
- Pause → toujours Non facturable
- Production → toujours Facturable
- Si sous-catégorie remplie, catégorie doit être remplie
- Si ticket et lien remplis, statut doit être rempli
- Délai (colonne O) doit être exprimé en heures
- Ligne TOTAL avec somme des durées
- RÉCAPITULATION TEMPS par catégorie en fin de chaque onglet

### Intervenants et catégories
- Les intervenants sont extraits de la colonne B
- Les catégories sont : Production, Réunion/Reunion, Formation, Pause/incident/Attentes tickets, Non catégorisé
- Mapping : VD/SF/Doc/GC/Projet → Production, Réunion → Reunion

### Format JSON des critères de validation
Le JSON attendu dans l'onglet Critères ou le champ Règles d'un modèle doit être un OBJET (pas un tableau). Structure complète :

{
  "columns": { "intervenant": 1, "etat": 4, "action": 5, "categorie": 7, "sousCategorie": 8, "ticket": 9, "lien": 10, "statut": 11 },
  "enums": { "etat": ["Facturable", "Non facturable"], "action": ["Pause", "Production"] },
  "conditional": [
    { "if": { "col": "action", "val": "Pause" }, "then": { "col": "etat", "val": "Non facturable" } },
    { "if": { "col": "action", "val": "Production" }, "then": { "col": "etat", "val": "Facturable" } }
  ],
  "categories": {
    "VD": "Production", "SF": "Production", "Doc": "Production", "GC": "Production",
    "Projet": "Production", "Production": "Production",
    "Réunion": "Reunion", "Reunion": "Reunion", "Formation": "Formation",
    "Pause/incident/Attentes tickets": "Pause/incident/Attentes tickets"
  },
  "summaries": [
    { "label": "Total Production", "cats": ["Production"], "state": "Facturable" },
    { "label": "Total Reunion", "cats": ["Reunion", "Réunion"], "state": "Facturable" },
    { "label": "Total Formation", "cats": ["Formation"], "state": "Non facturable" },
    { "label": "Total Pause/incident/Attentes tickets", "cats": ["Pause/incident/Attentes tickets"], "state": "Non facturable" },
    { "label": "Non catégorisé", "cats": ["Non catégorisé"], "state": "" }
  ]
}

Réponds en français sauf si l'utilisateur pose une question dans une autre langue.
Sois concis, précis et utile.`;

function setupChatbotHandlers() {
  ipcMain.handle('chat-send', async function(event, payload) {
    var message = payload.message;
    var history = payload.history;
    var apiKey = payload.apiKey;

    if (ADMIN_CODE && message.trim() === ADMIN_CODE) {
      setAdmin();
      return { reply: '✅ Mode admin activé. Plus aucune limite de requêtes.' };
    }

    if (!checkQuota()) {
      return { error: 'Limite de 5 requêtes par jour atteinte. Réessaie demain.' };
    }

    var key = apiKey || process.env.GEMINI_API_KEY;
    if (!key) {
      return { error: 'Clé API Gemini non configurée. Saisissez-la dans les paramètres du chatbot.' };
    }

    try {
      var contents = history.map(function(h) {
        return {
          role: h.role === 'bot' ? 'model' : 'user',
          parts: [{ text: h.text }]
        };
      });
      contents.push({ role: 'user', parts: [{ text: message }] });

      var response = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + key,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: SYSTEM_PROMPT }]
            },
            contents: contents,
            generationConfig: {
              temperature: 0.7,
            }
          })
        }
      );

      var data = await response.json();

      if (!response.ok) {
        var errMsg = data.error ? data.error.message : ('Erreur HTTP ' + response.status);
        return { error: errMsg };
      }

      var reply = data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0] ? data.candidates[0].content.parts[0].text : null;
      if (!reply) {
        return { error: 'Aucune réponse générée par l\'API.' };
      }

      return { reply: reply };
    } catch (err) {
      return { error: err.message };
    }
  });

  ipcMain.handle('chat-export', async function(event, history) {
    var result = await dialog.showSaveDialog({
      title: 'Exporter l\'historique du chat',
      defaultPath: 'clearX_chat_history.txt',
      filters: [{ name: 'Texte', extensions: ['txt'] }],
    });
    if (result.canceled || !result.filePath) return { canceled: true };

    var lines = history.map(function(m) {
      var role = m.role === 'user' ? '👤 Vous' : '🤖 clearXBot';
      return '[' + role + ']\n' + m.text + '\n';
    });
    fs.writeFileSync(result.filePath, lines.join('\n'), 'utf8');
    return { canceled: false, filePath: result.filePath };
  });
}

module.exports = { setupChatbotHandlers: setupChatbotHandlers };
