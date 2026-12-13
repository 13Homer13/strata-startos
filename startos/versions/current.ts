import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.2.29:0',
  releaseNotes: {
    en_US:
      "Strata 0.2.29. When MTP is enabled, Strata refreshes the old draft layer it installed for Qwen4-35B-A3B and keeps it if the refresh fails. Fixes empty answers from a model that opened a code block right after thinking. Delete Models also removes the new draft layer's temporary files.",
    es_ES:
      'Strata 0.2.29. Si MTP está activado, Strata actualiza la capa de borrador antigua que instaló para Qwen4-35B-A3B y la conserva si la actualización falla. Corrige las respuestas vacías de un modelo que abría un bloque de código justo después de pensar. Eliminar modelos también borra los archivos temporales de la nueva capa de borrador.',
    de_DE:
      'Strata 0.2.29. Wenn MTP aktiviert ist, aktualisiert Strata die alte Entwurfsschicht, die es für Qwen4-35B-A3B installiert hat, und behält sie, wenn die Aktualisierung fehlschlägt. Behebt leere Antworten eines Modells, das direkt nach dem Nachdenken einen Codeblock öffnete. „Modelle löschen“ entfernt auch die temporären Dateien der neuen Entwurfsschicht.',
    pl_PL:
      'Strata 0.2.29. Gdy MTP jest włączone, Strata aktualizuje starszą warstwę szkicu zainstalowaną dla Qwen4-35B-A3B i zachowuje ją, jeśli aktualizacja się nie powiedzie. Naprawia puste odpowiedzi modelu, który zaraz po myśleniu otwierał blok kodu. „Usuń modele” usuwa też pliki tymczasowe nowej warstwy szkicu.',
    fr_FR:
      'Strata 0.2.29. Quand MTP est activé, Strata actualise l’ancienne couche de brouillon qu’il a installée pour Qwen4-35B-A3B et la conserve si l’actualisation échoue. Corrige les réponses vides d’un modèle qui ouvrait un bloc de code juste après sa réflexion. « Supprimer des modèles » efface aussi les fichiers temporaires de la nouvelle couche de brouillon.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
