import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.2.27:0',
  releaseNotes: {
    en_US:
      'Strata is updated to 0.2.27. The bundled Qwen (Flash-Next) engine goes from 0.1.69 to 0.1.73; the offered model sizes and presets are unchanged. The new models upstream added in these releases (Qwen4-35B-A3B, Ling-3.2-Air, Hy4-Flash GGUF) are not offered by this package. The first start after the update runs the model setup again with the new engine: the downloaded model files are reused, but the prepared pack is rebuilt, so it takes longer than usual. Full release notes: https://github.com/Niko1221/Strata/releases/tag/v0.2.27',
    es_ES:
      'Strata se actualiza a 0.2.27. El motor Qwen (Flash-Next) incluido pasa de 0.1.69 a 0.1.73; los tamaños de modelo y los preajustes ofrecidos no cambian. Los nuevos modelos que upstream añadió en estas versiones (Qwen4-35B-A3B, Ling-3.2-Air, Hy4-Flash GGUF) no se ofrecen en este paquete. El primer inicio tras la actualización vuelve a ejecutar la configuración del modelo con el motor nuevo: los archivos del modelo descargados se reutilizan, pero el paquete preparado se vuelve a construir, así que tarda más de lo habitual. Notas completas de la versión: https://github.com/Niko1221/Strata/releases/tag/v0.2.27',
    de_DE:
      'Strata wird auf 0.2.27 aktualisiert. Die mitgelieferte Qwen-(Flash-Next-)-Engine geht von 0.1.69 auf 0.1.73; die angebotenen Modellgrößen und Presets bleiben unverändert. Die neuen Modelle, die Upstream in diesen Versionen hinzugefügt hat (Qwen4-35B-A3B, Ling-3.2-Air, Hy4-Flash GGUF), bietet dieses Paket nicht an. Der erste Start nach dem Aktualisierung läuft die Modell-Einrichtung mit der neuen Engine erneut: Die heruntergeladenen Modelldateien werden wiederverwendet, das vorbereitete Paket wird aber neu aufgebaut, daher dauert es länger als üblich. Vollständige Versionshinweise: https://github.com/Niko1221/Strata/releases/tag/v0.2.27',
    pl_PL:
      'Strata zaktualizowana do 0.2.27. Dołączony silnik Qwen (Flash-Next) przechodzi z 0.1.69 na 0.1.73; offerowane rozmiary modeli i presety bez zmian. Nowych modeli, które upstream dodał w tych wydaniach (Qwen4-35B-A3B, Ling-3.2-Air, Hy4-Flash GGUF), ten pakiet nie oferuje. Pierwszy start po aktualizacji ponownie uruchamia konfigurację modelu z nowym silnikiem: pobrane pliki modeli są używane ponownie, ale przygotowany pakiet zostaje odbudowany, więc trwa to dłużej niż zwykle. Pełne informacje o wydaniu: https://github.com/Niko1221/Strata/releases/tag/v0.2.27',
    fr_FR:
      "Strata passe en 0.2.27. Le moteur Qwen (Flash-Next) fourni passe de 0.1.69 à 0.1.73 ; les tailles de modèles et les préréglages proposés ne changent pas. Les nouveaux modèles qu'upstream a ajoutés dans ces versions (Qwen4-35B-A3B, Ling-3.2-Air, Hy4-Flash GGUF) ne sont pas proposés par ce paquet. Le premier démarrage après la mise à jour relance la configuration du modèle avec le nouveau moteur : les fichiers du modèle téléchargés sont réutilisés, mais le paquet préparé est reconstruit, donc cela prend plus de temps qu'à l'ordinaire. Notes de version complètes : https://github.com/Niko1221/Strata/releases/tag/v0.2.27",
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
