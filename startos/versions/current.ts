import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.2.27:0',
  releaseNotes: {
    en_US:
      'Strata is updated to 0.2.27 (the Linux Qwen engine moves from 0.1.69 to 0.1.73). Set Model now also offers Qwen4-35B-A3B (Compact and the Unsloth GGUF builds UD-Q4_K_XL, UD-IQ4_XS and UD-IQ3_XXS) and Inkling-2-Mini (SQ-20, SQ-15 and SQ-10). Qwen4 cannot read pictures yet, so Images is ignored for it. The first start after the update runs the model setup again with the new engine: downloaded model files are reused, but the prepared pack is rebuilt, so it takes longer than usual. Full release notes: https://github.com/Niko1221/Strata/releases/tag/v0.2.27',
    es_ES:
      'Strata se actualiza a 0.2.27 (el motor Qwen de Linux pasa de 0.1.69 a 0.1.73). Establecer modelo ahora también ofrece Qwen4-35B-A3B (Compact y las versiones GGUF de Unsloth UD-Q4_K_XL, UD-IQ4_XS y UD-IQ3_XXS) e Inkling-2-Mini (SQ-20, SQ-15 y SQ-10). Qwen4 todavía no puede leer imágenes, así que el ajuste Imágenes se ignora para él. El primer inicio tras la actualización vuelve a ejecutar la configuración del modelo con el motor nuevo: los archivos del modelo descargados se reutilizan, pero el paquete preparado se vuelve a construir, así que tarda más de lo habitual. Notas completas de la versión: https://github.com/Niko1221/Strata/releases/tag/v0.2.27',
    de_DE:
      'Strata wird auf 0.2.27 aktualisiert (die Linux-Qwen-Engine geht von 0.1.69 auf 0.1.73). „Modell festlegen“ bietet jetzt auch Qwen4-35B-A3B (Compact und die Unsloth-GGUF-Varianten UD-Q4_K_XL, UD-IQ4_XS und UD-IQ3_XXS) und Inkling-2-Mini (SQ-20, SQ-15 und SQ-10) an. Qwen4 kann noch keine Bilder lesen, daher wird die Einstellung „Bilder“ dafür ignoriert. Beim ersten Start nach der Aktualisierung läuft die Modelleinrichtung mit der neuen Engine erneut: Heruntergeladene Modelldateien werden wiederverwendet, das vorbereitete Paket wird aber neu aufgebaut, daher dauert es länger als üblich. Vollständige Versionshinweise: https://github.com/Niko1221/Strata/releases/tag/v0.2.27',
    pl_PL:
      'Strata zaktualizowana do 0.2.27 (silnik Qwen dla Linuksa przechodzi z 0.1.69 na 0.1.73). „Ustaw model” oferuje teraz także Qwen4-35B-A3B (Compact oraz kompilacje GGUF od Unsloth: UD-Q4_K_XL, UD-IQ4_XS i UD-IQ3_XXS) i Inkling-2-Mini (SQ-20, SQ-15 i SQ-10). Qwen4 nie czyta jeszcze obrazów, więc ustawienie Obrazy jest dla niego ignorowane. Pierwszy start po aktualizacji ponownie uruchamia konfigurację modelu z nowym silnikiem: pobrane pliki modeli są używane ponownie, ale przygotowany pakiet zostaje odbudowany, więc trwa to dłużej niż zwykle. Pełne informacje o wydaniu: https://github.com/Niko1221/Strata/releases/tag/v0.2.27',
    fr_FR:
      "Strata passe en 0.2.27 (le moteur Qwen pour Linux passe de 0.1.69 à 0.1.73). « Définir le modèle » propose maintenant aussi Qwen4-35B-A3B (Compact et les versions GGUF d'Unsloth UD-Q4_K_XL, UD-IQ4_XS et UD-IQ3_XXS) et Inkling-2-Mini (SQ-20, SQ-15 et SQ-10). Qwen4 ne lit pas encore les images, le réglage Images est donc ignoré pour lui. Le premier démarrage après la mise à jour relance la configuration du modèle avec le nouveau moteur : les fichiers du modèle téléchargés sont réutilisés, mais le paquet préparé est reconstruit, donc cela prend plus de temps qu'à l'ordinaire. Notes de version complètes : https://github.com/Niko1221/Strata/releases/tag/v0.2.27",
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
