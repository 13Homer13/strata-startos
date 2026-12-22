import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'
import { constants } from 'node:fs'
import { copyFile, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { sdk } from '../sdk'
import { type Preset, presets } from '../utils'

const legacyModelNamePrefixes: Partial<Record<Preset['family'], string>> = {
  qwen: 'qwen3.8-flash-next',
  coder: 'qwen3.8-flash-next-coder',
  swift: 'swift-1.5',
}

async function migrateDockerLaunch() {
  const dir = sdk.volumes.main.subpath('state/strata/launch')
  const source = join(dir, 'docker.json')
  const contents = await readFile(source, 'utf8').catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error
      return null
    },
  )
  if (contents === null) return

  let modelName: unknown
  try {
    modelName = JSON.parse(contents.replace(/^\uFEFF/, ''))?.model_name
  } catch {
    return
  }

  // A failed model switch can leave the configured preset ahead of the launch.
  const owner = Object.entries(presets).find(([, { family, model }]) => {
    const prefix = legacyModelNamePrefixes[family] ?? family
    return modelName === `${prefix}-${model.toLowerCase()}`
  })
  if (!owner) return

  await copyFile(
    source,
    join(dir, `${owner[0]}.json`),
    constants.COPYFILE_EXCL,
  ).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'EEXIST') throw error
  })
}

const upstreamReleaseNotes = 'https://github.com/Niko1221/Strata/releases'

export const current = VersionInfo.of({
  version: '0.2.38:0',
  releaseNotes: {
    en_US: `Updates Strata to 0.2.38.

Adds NemoChonk-Nano-95B-A7B to Set Model, in two builds: Compact (38 GB download) and Ultra (51 GB). The engine keeps the parts of the model that do not fit the graphics card in RAM, so it also runs on cards with 8 GB of video memory when the server has enough RAM.

Adds Muse-Glimmer-1.5-30B in four sizes, from IQ2_XS (11 GB download) to IQ3_S (13.4 GB). On cards under 12 GB part of it runs on the CPU, which is slower.

[Upstream release notes for 0.2.33 to 0.2.38](${upstreamReleaseNotes})`,
    es_ES: `Actualiza Strata a 0.2.38.

Añade NemoChonk-Nano-95B-A7B a «Establecer modelo», en dos versiones: Compact (descarga de 38 GB) y Ultra (51 GB). El motor guarda en la RAM las partes del modelo que no caben en la tarjeta gráfica, así que también funciona con tarjetas de 8 GB de memoria de vídeo si el servidor tiene suficiente RAM.

Añade Muse-Glimmer-1.5-30B en cuatro tamaños, desde IQ2_XS (descarga de 11 GB) hasta IQ3_S (13,4 GB). En tarjetas de menos de 12 GB, una parte se ejecuta en la CPU, que es más lenta.

[Notas de las versiones 0.2.33 a 0.2.38 de Strata](${upstreamReleaseNotes})`,
    de_DE: `Aktualisiert Strata auf 0.2.38.

Fügt NemoChonk-Nano-95B-A7B zu „Modell festlegen“ hinzu, in zwei Varianten: Compact (38 GB Download) und Ultra (51 GB). Die Engine hält die Teile des Modells, die nicht in die Grafikkarte passen, im RAM. Daher läuft es auch auf Karten mit 8 GB Grafikspeicher, wenn der Server genug RAM hat.

Fügt Muse-Glimmer-1.5-30B in vier Größen hinzu, von IQ2_XS (11 GB Download) bis IQ3_S (13,4 GB). Auf Karten unter 12 GB läuft ein Teil auf der CPU, was langsamer ist.

[Versionshinweise von Strata 0.2.33 bis 0.2.38](${upstreamReleaseNotes})`,
    pl_PL: `Aktualizuje Stratę do 0.2.38.

Dodaje NemoChonk-Nano-95B-A7B do akcji „Ustaw model” w dwóch wersjach: Compact (38 GB do pobrania) i Ultra (51 GB). Silnik trzyma w RAM te części modelu, które nie mieszczą się na karcie graficznej, więc model działa też na kartach z 8 GB pamięci wideo, jeśli serwer ma dość RAM.

Dodaje Muse-Glimmer-1.5-30B w czterech rozmiarach, od IQ2_XS (11 GB do pobrania) do IQ3_S (13,4 GB). Na kartach poniżej 12 GB część modelu działa na CPU, co jest wolniejsze.

[Informacje o wydaniach Straty od 0.2.33 do 0.2.38](${upstreamReleaseNotes})`,
    fr_FR: `Met à jour Strata vers 0.2.38.

Ajoute NemoChonk-Nano-95B-A7B à « Définir le modèle », en deux versions : Compact (38 Go à télécharger) et Ultra (51 Go). Le moteur garde en RAM les parties du modèle qui ne tiennent pas sur la carte graphique : il fonctionne donc aussi avec 8 Go de mémoire vidéo si le serveur a assez de RAM.

Ajoute Muse-Glimmer-1.5-30B en quatre tailles, d’IQ2_XS (11 Go à télécharger) à IQ3_S (13,4 Go). Sur les cartes de moins de 12 Go, une partie tourne sur le CPU, ce qui est plus lent.

[Notes de version de Strata 0.2.33 à 0.2.38](${upstreamReleaseNotes})`,
  },
  migrations: {
    up: migrateDockerLaunch,
    down: IMPOSSIBLE,
  },
})
