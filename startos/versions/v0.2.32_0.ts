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

const upstreamReleaseNotes =
  'https://github.com/Niko1221/Strata/releases/tag/v0.2.32'

export const v_0_2_32_0 = VersionInfo.of({
  version: '0.2.32:0',
  releaseNotes: {
    en_US: `Fixes Strata failing to start after Set Model picks a different model. Each model now has its own Web UI model settings. Existing settings stay with the model they were saved for.

Updates Strata to 0.2.32. If you already use Qwen4-35B-A3B Compact, free at least 10 GB where you store models before updating. The first start takes a few minutes to prepare Compact for the main engine. The resulting files use about 6.5 GB. New Compact downloads get v3; an installed v2 is kept.

[Upstream release notes](${upstreamReleaseNotes})`,
    es_ES: `Corrige que Strata no arrancara después de elegir otro modelo con «Establecer modelo». Cada modelo tiene sus propios ajustes en la interfaz web. Los ajustes existentes se conservan en el modelo para el que se guardaron.

Actualiza Strata a 0.2.32. Si ya usas Qwen4-35B-A3B Compact, libera al menos 10 GB donde guardas los modelos antes de actualizar. El primer inicio tarda unos minutos en preparar Compact para el motor principal. Los archivos resultantes ocupan unos 6,5 GB. Las descargas nuevas de Compact reciben la versión v3; si ya tienes la v2, se conserva.

[Notas de la versión de Strata](${upstreamReleaseNotes})`,
    de_DE: `Behebt, dass Strata nach der Auswahl eines anderen Modells mit „Modell festlegen“ nicht mehr startete. Jedes Modell hat jetzt eigene Einstellungen in der Weboberfläche. Vorhandene Einstellungen bleiben beim Modell, für das sie gespeichert wurden.

Aktualisiert Strata auf 0.2.32. Wenn Qwen4-35B-A3B Compact bereits in Gebrauch ist, vor dem Update am Speicherort der Modelle mindestens 10 GB freigeben. Beim ersten Start dauert es einige Minuten, bis Compact für die Haupt-Engine vorbereitet ist. Die erzeugten Dateien belegen etwa 6,5 GB. Neue Compact-Downloads erhalten Version v3; eine installierte v2 bleibt erhalten.

[Versionshinweise von Strata](${upstreamReleaseNotes})`,
    pl_PL: `Naprawia błąd, przez który Strata nie uruchamiała się po wybraniu innego modelu w akcji „Ustaw model”. Każdy model ma teraz własne ustawienia w interfejsie webowym. Dotychczasowe ustawienia pozostają przypisane do modelu, dla którego je zapisano.

Aktualizuje Stratę do 0.2.32. Jeśli używasz już Qwen4-35B-A3B Compact, przed aktualizacją zwolnij co najmniej 10 GB w miejscu przechowywania modeli. Pierwsze uruchomienie trwa kilka minut, ponieważ Compact musi zostać przygotowany do pracy z głównym silnikiem. Utworzone pliki zajmują około 6,5 GB. Nowe pobrania Compact otrzymują wersję v3; zainstalowana wersja v2 pozostaje na dysku.

[Informacje o wydaniu Straty](${upstreamReleaseNotes})`,
    fr_FR: `Corrige l’échec du démarrage de Strata après le choix d’un autre modèle avec « Définir le modèle ». Chaque modèle dispose désormais de ses propres réglages dans l’interface web. Les réglages existants restent associés au modèle pour lequel ils ont été enregistrés.

Met à jour Strata vers 0.2.32. Si vous utilisez déjà Qwen4-35B-A3B Compact, libérez au moins 10 Go sur le volume qui stocke les modèles avant la mise à jour. Le premier démarrage prend quelques minutes pour préparer Compact au moteur principal. Les fichiers générés occupent environ 6,5 Go. Les nouveaux téléchargements de Compact reçoivent la version v3 ; une version v2 déjà installée est conservée.

[Notes de version de Strata](${upstreamReleaseNotes})`,
  },
  migrations: {
    up: migrateDockerLaunch,
    down: IMPOSSIBLE,
  },
})
