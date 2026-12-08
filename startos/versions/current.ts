import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.2.28:0',
  releaseNotes: {
    en_US:
      'Strata is updated to 0.2.28 (Control 0.1.75.0; the Linux engines are the ones from 0.2.27). Set Model now also offers Qwen4-35B-A3B UD-Q5_K_XL, UD-Q6_K_XL and UD-Q8_K_XL, and Context goes to 256K. Sizes this server has far too little RAM for are greyed out instead of being offered. Delete Models now also removes the picture reader Strata downloads with a Qwen4 GGUF model. Images now works on Qwen4: 0.2.28 fetches the picture reader with every GGUF build, so the package no longer forces pictures off for it. Existing model files and prepared packs are reused when available. Full release notes: https://github.com/Niko1221/Strata/releases/tag/v0.2.28',
    es_ES:
      'Strata se actualiza a 0.2.28 (Control 0.1.75.0; los motores de Linux son los de 0.2.27). Establecer modelo ahora también ofrece Qwen4-35B-A3B UD-Q5_K_XL, UD-Q6_K_XL y UD-Q8_K_XL, y el contexto llega a 256K. Los tamaños para los que este servidor tiene mucha menos RAM aparecen atenuados en lugar de ofrecerse. Eliminar modelos también elimina el lector de imágenes que Strata descarga con un modelo GGUF de Qwen4. Las imágenes ya funcionan en Qwen4: 0.2.28 descarga el lector de imágenes con cada build GGUF, así que el paquete ya no las deja desactivadas a la fuerza. Se reutilizan los archivos del modelo y los paquetes preparados cuando están disponibles. Notas completas de la versión: https://github.com/Niko1221/Strata/releases/tag/v0.2.28',
    de_DE:
      'Strata wird auf 0.2.28 aktualisiert (Control 0.1.75.0; die Linux-Engines sind die von 0.2.27). „Modell festlegen“ bietet jetzt auch Qwen4-35B-A3B UD-Q5_K_XL, UD-Q6_K_XL und UD-Q8_K_XL an, und der Kontext geht bis 256K. Größen, für die dieser Server viel zu wenig RAM hat, werden ausgegraut statt angeboten. „Modelle löschen“ entfernt jetzt auch den Bildleser, den Strata mit einem Qwen4-GGUF-Modell lädt. Bilder funktionieren jetzt auch bei Qwen4: 0.2.28 lädt den Bildleser mit jedem GGUF-Build, daher erzwingt das Paket dafür nicht länger ausgeblendete Bilder. Vorhandene Modelldateien und vorbereitete Pakete werden wiederverwendet. Vollständige Versionshinweise: https://github.com/Niko1221/Strata/releases/tag/v0.2.28',
    pl_PL:
      'Strata zaktualizowana do 0.2.28 (Control 0.1.75.0; silniki linuksowe są takie same jak w 0.2.27). „Ustaw model” oferuje teraz także Qwen4-35B-A3B UD-Q5_K_XL, UD-Q6_K_XL i UD-Q8_K_XL, a kontekst sięga do 256K. Rozmiary, do których ten serwer ma znacznie za mało pamięci RAM, są wyszarzane zamiast być oferowane. „Usuń modele” usuwa teraz także czytnik obrazów, który Strata pobiera razem z modelem GGUF Qwen4. Obrazy działają teraz także w Qwen4: 0.2.28 pobiera czytnik obrazów z każdym buildem GGUF, więc pakiet nie wymusza już dla tego modelu wyłączonych obrazów. Dostępne pliki modeli i przygotowane pakiety są używane ponownie. Pełne informacje o wydaniu: https://github.com/Niko1221/Strata/releases/tag/v0.2.28',
    fr_FR:
      'Strata passe en 0.2.28 (Control 0.1.75.0 ; les moteurs Linux sont ceux de 0.2.27). « Définir le modèle » propose maintenant aussi Qwen4-35B-A3B UD-Q5_K_XL, UD-Q6_K_XL et UD-Q8_K_XL, et le contexte va jusqu’à 256K. Les tailles pour lesquelles ce serveur a beaucoup trop peu de RAM sont grisées au lieu d’être proposées. « Supprimer des modèles » supprime aussi le lecteur d’images que Strata télécharge avec un modèle GGUF Qwen4. Les images fonctionnent désormais sur Qwen4 : 0.2.28 télécharge le lecteur d’images avec chaque build GGUF, le paquet ne force donc plus les images à l’arrêt pour ce modèle. Les fichiers du modèle et les paquets préparés sont réutilisés s’ils sont disponibles. Notes de version complètes : https://github.com/Niko1221/Strata/releases/tag/v0.2.28',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
