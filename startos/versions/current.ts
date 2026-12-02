import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.2.23:0',
  releaseNotes: {
    en_US:
      'Strata is updated to 0.2.23 (the Linux Qwen engine stays at 0.1.69). The Turing (RTX 20) kernels and the 4-row CPU expert kernels are now on by default when two or more tokens share an expert. The new Inkling-2-Mini models in this release are not offered by this package. Full release notes: https://github.com/Niko1221/Strata/releases/tag/v0.2.23',
    es_ES:
      'Strata se actualiza a 0.2.23 (el motor Qwen de Linux sigue en 0.1.69). Los kernels Turing (RTX 20) y los kernels de expertos de 4 filas en CPU ahora están activados por defecto cuando dos o más tokens comparten un experto. Los nuevos modelos Inkling-2-Mini de esta versión no se ofrecen en este paquete. Notas completas de la versión: https://github.com/Niko1221/Strata/releases/tag/v0.2.23',
    de_DE:
      'Strata wird auf 0.2.23 aktualisiert (die Linux-Qwen-Engine bleibt bei 0.1.69). Die Turing-Kernels (RTX 20) und die 4-Zeilen-CPU-Expertenkernels sind jetzt standardmäßig aktiv, wenn sich zwei oder mehr Tokens einen Experten teilen. Die neuen Inkling-2-Mini-Modelle dieser Version bietet dieses Paket nicht an. Vollständige Versionshinweise: https://github.com/Niko1221/Strata/releases/tag/v0.2.23',
    pl_PL:
      'Strata zaktualizowana do 0.2.23 (silnik Qwen dla Linuksa pozostaje w wersji 0.1.69). Jądra Turing (RTX 20) i 4-wierszowe jądra ekspertów CPU są teraz domyślnie włączone, gdy co najmniej dwa tokeny współdzielą eksperta. Nowych modeli Inkling-2-Mini z tego wydania ten pakiet nie oferuje. Pełne informacje o wydaniu: https://github.com/Niko1221/Strata/releases/tag/v0.2.23',
    fr_FR:
      "Strata passe en 0.2.23 (le moteur Qwen pour Linux reste en 0.1.69). Les noyaux Turing (RTX 20) et les noyaux d'experts CPU à 4 lignes sont désormais activés par défaut lorsque deux jetons ou plus partagent un expert. Les nouveaux modèles Inkling-2-Mini de cette version ne sont pas proposés par ce paquet. Notes de version complètes : https://github.com/Niko1221/Strata/releases/tag/v0.2.23",
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
