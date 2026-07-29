'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('clearX', {
  // Traiter un fichier Excel — reçoit le nom + le contenu en ArrayBuffer + settings
  processFile: (fileName, arrayBuffer, settings) =>
    ipcRenderer.invoke('process-excel', fileName, arrayBuffer, settings),

  // Créer un zip pour le batch
  createBatchZip: (entries) => ipcRenderer.invoke('create-batch-zip', entries),

  // Générer un fichier Excel vierge depuis un modèle
  generateTemplate: (columns) => ipcRenderer.invoke('generate-template', columns),

  // Ouvrir le sélecteur de fichier Electron natif (bypass XDG portal) — multi-fichiers
  openFileDialog: () => ipcRenderer.invoke('open-file-dialog'),

  // Obtenir les données d'un fichier par son chemin (D&D Linux fallback)
  getFileData: (filePath) => ipcRenderer.invoke('get-file-data', filePath),

  // Sauvegarder le résultat via dialog
  saveFile: (sourcePath, errorSourcePath) => ipcRenderer.invoke('save-file', sourcePath, errorSourcePath),

  // Ouvrir le fichier dans l'application système
  openFile: (filePath) => ipcRenderer.invoke('open-file', filePath),

  // Définir la langue courante dans le main process
  setLang: (lang) => ipcRenderer.send('set-lang', lang),

  // Contrôles fenêtre custom
  minimize: () => ipcRenderer.send('window-minimize'),
  maximize: () => ipcRenderer.send('window-maximize'),
  close:    () => ipcRenderer.send('window-close'),

  // Chatbot Gemini
  chat: {
    send: (message, history, apiKey) => ipcRenderer.invoke('chat-send', { message, history, apiKey }),
    export: (history) => ipcRenderer.invoke('chat-export', history),
  },
});
