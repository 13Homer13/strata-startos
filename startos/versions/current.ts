import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.2.29:0',
  releaseNotes: {
    en_US:
      "Strata 0.2.29. Qwen4-35B-A3B gets Qwen's new draft layer (MTP): a model you already have fetches it once, the next time it starts, and keeps the old one if that fails. Fixes empty answers from a model that opened a code block right after thinking. Delete Models also removes the new draft layer's temporary files.",
    es_ES:
      'Strata 0.2.29. Qwen4-35B-A3B recibe la nueva capa de borrador (MTP) de Qwen: un modelo que ya tienes la descarga una vez, la próxima vez que se inicia, y conserva la anterior si falla. Corrige las respuestas vacías de un modelo que abría un bloque de código justo después de pensar. Eliminar modelos también borra los archivos temporales de la nueva capa de borrador.',
    de_DE:
      'Strata 0.2.29. Qwen4-35B-A3B erhält Qwens neue Entwurfsschicht (MTP): Ein bereits vorhandenes Modell lädt sie beim nächsten Start einmal herunter und behält bei einem Fehler die alte. Behebt leere Antworten eines Modells, das direkt nach dem Nachdenken einen Codeblock öffnete. „Modelle löschen“ entfernt auch die temporären Dateien der neuen Entwurfsschicht.',
    pl_PL:
      'Strata 0.2.29. Qwen4-35B-A3B dostaje nową warstwę szkicu (MTP) od Qwen: model, który już masz, pobiera ją raz, przy następnym uruchomieniu, a jeśli się nie uda, zostaje przy starej. Naprawia puste odpowiedzi modelu, który zaraz po myśleniu otwierał blok kodu. „Usuń modele” usuwa też pliki tymczasowe nowej warstwy szkicu.',
    fr_FR:
      'Strata 0.2.29. Qwen4-35B-A3B reçoit la nouvelle couche de brouillon (MTP) de Qwen : un modèle déjà présent la télécharge une fois, au prochain démarrage, et garde l’ancienne en cas d’échec. Corrige les réponses vides d’un modèle qui ouvrait un bloc de code juste après sa réflexion. « Supprimer des modèles » efface aussi les fichiers temporaires de la nouvelle couche de brouillon.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
