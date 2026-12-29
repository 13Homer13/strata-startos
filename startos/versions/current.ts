import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

const upstreamReleaseNotes = 'https://github.com/Niko1221/Strata/releases'

export const current = VersionInfo.of({
  version: '0.2.45:0',
  releaseNotes: {
    en_US: `Updates Strata to 0.2.45.

Adds DeepSeek-V4.1-Flash to Set Model, in three builds: IQ1_S, IQ1_M and IQ2_XXS. It needs a graphics card with at least 12 GB of video memory, at least 64 GB of RAM, and 225 to 260 GB of disk space.

Includes upstream's speed and stability work on Qwen4-35B-A3B, NemoChonk-Nano-95B-A7B and Muse-Glimmer-1.5-30B. It fixes Muse-Glimmer mixing up the answers of requests sent at the same time, a Muse-Glimmer crash on a very short first prompt, and NemoChonk crashes at 128K context on cards with little video memory.

Strata's web app has a new look.

[Upstream release notes for 0.2.39 to 0.2.45](${upstreamReleaseNotes})`,
    es_ES: `Actualiza Strata a 0.2.45.

Añade DeepSeek-V4.1-Flash a «Establecer modelo», en tres versiones: IQ1_S, IQ1_M e IQ2_XXS. Necesita una tarjeta gráfica con al menos 12 GB de memoria de vídeo, al menos 64 GB de RAM y entre 225 y 260 GB de espacio en disco.

Incluye las mejoras de velocidad y estabilidad de sus desarrolladores para Qwen4-35B-A3B, NemoChonk-Nano-95B-A7B y Muse-Glimmer-1.5-30B. Corrige que Muse-Glimmer mezclara las respuestas de peticiones simultáneas, un fallo de Muse-Glimmer cuando el primer mensaje era muy corto y los fallos de NemoChonk con 128K de contexto en tarjetas con poca memoria de vídeo.

La aplicación web de Strata tiene un nuevo aspecto.

[Notas de las versiones 0.2.39 a 0.2.45 de Strata](${upstreamReleaseNotes})`,
    de_DE: `Aktualisiert Strata auf 0.2.45.

Fügt DeepSeek-V4.1-Flash zu „Modell festlegen“ hinzu, in drei Varianten: IQ1_S, IQ1_M und IQ2_XXS. Es braucht eine Grafikkarte mit mindestens 12 GB Grafikspeicher, mindestens 64 GB RAM und 225 bis 260 GB Speicherplatz.

Enthält die Verbesserungen der Entwickler bei Tempo und Stabilität von Qwen4-35B-A3B, NemoChonk-Nano-95B-A7B und Muse-Glimmer-1.5-30B. Behoben ist, dass Muse-Glimmer die Antworten gleichzeitiger Anfragen vermischte, ein Absturz von Muse-Glimmer bei einer sehr kurzen ersten Eingabe und Abstürze von NemoChonk bei 128K Kontext auf Karten mit wenig Grafikspeicher.

Die Web-App von Strata hat ein neues Aussehen.

[Versionshinweise von Strata 0.2.39 bis 0.2.45](${upstreamReleaseNotes})`,
    pl_PL: `Aktualizuje Stratę do 0.2.45.

Dodaje DeepSeek-V4.1-Flash do akcji „Ustaw model” w trzech wersjach: IQ1_S, IQ1_M i IQ2_XXS. Wymaga karty graficznej z co najmniej 12 GB pamięci wideo, co najmniej 64 GB RAM oraz od 225 do 260 GB miejsca na dysku.

Zawiera ulepszenia szybkości i stabilności Qwen4-35B-A3B, NemoChonk-Nano-95B-A7B i Muse-Glimmer-1.5-30B wprowadzone przez twórców. Naprawiono mieszanie przez Muse-Glimmer odpowiedzi na równoczesne zapytania, awarię Muse-Glimmer przy bardzo krótkiej pierwszej wiadomości oraz awarie NemoChonk przy kontekście 128K na kartach z małą ilością pamięci wideo.

Aplikacja webowa Straty ma nowy wygląd.

[Informacje o wydaniach Straty od 0.2.39 do 0.2.45](${upstreamReleaseNotes})`,
    fr_FR: `Met à jour Strata vers 0.2.45.

Ajoute DeepSeek-V4.1-Flash à « Définir le modèle », en trois versions : IQ1_S, IQ1_M et IQ2_XXS. Il faut une carte graphique avec au moins 12 Go de mémoire vidéo, au moins 64 Go de RAM et de 225 à 260 Go d’espace disque.

Inclut les améliorations de vitesse et de stabilité apportées par ses développeurs à Qwen4-35B-A3B, NemoChonk-Nano-95B-A7B et Muse-Glimmer-1.5-30B. Sont corrigés : Muse-Glimmer qui mélangeait les réponses de requêtes simultanées, un plantage de Muse-Glimmer quand le premier message était très court, et des plantages de NemoChonk avec 128K de contexte sur les cartes ayant peu de mémoire vidéo.

L’application web de Strata a une nouvelle apparence.

[Notes de version de Strata 0.2.39 à 0.2.45](${upstreamReleaseNotes})`,
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
