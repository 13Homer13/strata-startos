import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.2.27:0',
  releaseNotes: {
    en_US:
      'Strata is updated to 0.2.27 (the Linux Qwen engine moves from 0.1.69 to 0.1.73). Set Model now also offers Qwen4-35B-A3B (Compact and the Unsloth GGUF builds UD-Q4_K_XL, UD-IQ4_XS and UD-IQ3_XXS) and Inkling-2-Mini (SQ-20, SQ-15 and SQ-10). Qwen4 cannot read pictures yet, so Images is ignored for it. The first start after the update may regenerate run settings for the new engine. Existing model files and prepared packs are reused when available. Full release notes: https://github.com/Niko1221/Strata/releases/tag/v0.2.27',
    es_ES:
      'Strata se actualiza a 0.2.27 (el motor Qwen de Linux pasa de 0.1.69 a 0.1.73). Establecer modelo ahora también ofrece Qwen4-35B-A3B (Compact y las versiones GGUF de Unsloth UD-Q4_K_XL, UD-IQ4_XS y UD-IQ3_XXS) e Inkling-2-Mini (SQ-20, SQ-15 y SQ-10). Qwen4 todavía no puede leer imágenes, así que el ajuste Imágenes se ignora para él. El primer inicio tras la actualización puede volver a generar los ajustes de ejecución para el nuevo motor. Se reutilizan los archivos del modelo y los paquetes preparados cuando están disponibles. Notas completas de la versión: https://github.com/Niko1221/Strata/releases/tag/v0.2.27',
    de_DE:
      'Strata wird auf 0.2.27 aktualisiert (die Linux-Qwen-Engine geht von 0.1.69 auf 0.1.73). „Modell festlegen“ bietet jetzt auch Qwen4-35B-A3B (Compact und die Unsloth-GGUF-Varianten UD-Q4_K_XL, UD-IQ4_XS und UD-IQ3_XXS) und Inkling-2-Mini (SQ-20, SQ-15 und SQ-10) an. Qwen4 kann noch keine Bilder lesen, daher wird die Einstellung „Bilder“ dafür ignoriert. Beim ersten Start nach der Aktualisierung können die Einstellungen für die neue Engine neu erzeugt werden. Vorhandene Modelldateien und vorbereitete Pakete werden wiederverwendet. Vollständige Versionshinweise: https://github.com/Niko1221/Strata/releases/tag/v0.2.27',
    pl_PL:
      'Strata zaktualizowana do 0.2.27 (silnik Qwen dla Linuksa przechodzi z 0.1.69 na 0.1.73). „Ustaw model” oferuje teraz także Qwen4-35B-A3B (Compact oraz kompilacje GGUF od Unsloth: UD-Q4_K_XL, UD-IQ4_XS i UD-IQ3_XXS) i Inkling-2-Mini (SQ-20, SQ-15 i SQ-10). Qwen4 nie czyta jeszcze obrazów, więc ustawienie Obrazy jest dla niego ignorowane. Przy pierwszym uruchomieniu po aktualizacji ustawienia uruchomieniowe mogą zostać odtworzone dla nowego silnika. Dostępne pliki modeli i przygotowane pakiety są używane ponownie. Pełne informacje o wydaniu: https://github.com/Niko1221/Strata/releases/tag/v0.2.27',
    fr_FR:
      "Strata passe en 0.2.27 (le moteur Qwen pour Linux passe de 0.1.69 à 0.1.73). « Définir le modèle » propose maintenant aussi Qwen4-35B-A3B (Compact et les versions GGUF d'Unsloth UD-Q4_K_XL, UD-IQ4_XS et UD-IQ3_XXS) et Inkling-2-Mini (SQ-20, SQ-15 et SQ-10). Qwen4 ne lit pas encore les images, le réglage Images est donc ignoré pour lui. Le premier démarrage après la mise à jour peut régénérer les réglages pour le nouveau moteur. Les fichiers du modèle et les paquets préparés sont réutilisés s’ils sont disponibles. Notes de version complètes : https://github.com/Niko1221/Strata/releases/tag/v0.2.27",
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
