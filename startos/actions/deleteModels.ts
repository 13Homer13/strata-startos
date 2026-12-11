import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import {
  deleteModelFiles,
  DeletionTarget,
  formatGB,
  modelFileInventory,
  serverCopy,
  unusedSharedFiles,
  withModels,
} from '../modelFiles'
import { sdk } from '../sdk'
import { isPresetId } from '../utils'
import { presetLabels } from './setModel'

const { InputSpec, Value } = sdk

const deletionLabel = (id: DeletionTarget) =>
  id === unusedSharedFiles
    ? i18n('Unused shared files')
    : id === serverCopy
      ? i18n('Old model files on this server')
      : presetLabels[id]

const currentInventory = async (models: string) => {
  const configured = await storeJson.read((s) => s.preset).once()
  return { configured, ...(await modelFileInventory(configured, models)) }
}

const modelVolume = () => storeJson.read((s) => s.modelVolume).once()

const inputSpec = InputSpec.of({
  models: Value.dynamicMultiselect(async ({ effects }) => {
    const { configured, entries } = await withModels(
      effects,
      await modelVolume(),
      currentInventory,
    )
    const values: Record<string, string> = {}
    for (const { id, bytes, sharedBytes } of entries) {
      values[id] =
        `${deletionLabel(id)} · ${formatGB(bytes)} GB` +
        (sharedBytes > 0
          ? ` (${i18n('${shared} GB shared with another size', { shared: formatGB(sharedBytes) })})`
          : '') +
        (id === configured ? ` · ${i18n('in use')}` : '')
    }
    return {
      name: i18n('Models to delete'),
      description:
        entries.length > 0
          ? i18n(
              'The configured model cannot be deleted. Switch to another one with "Set Model" first. Shared files stay while a downloaded or configured model uses them.',
            )
          : i18n('No model is downloaded.'),
      default: [],
      values,
      minLength: 1,
      disabled: configured && configured in values ? [configured] : false,
    }
  }),
})

export const deleteModels = sdk.Action.withInput(
  'delete-models',

  async ({ effects }) => ({
    name: i18n('Delete Models'),
    description: i18n(
      'Free disk space by removing downloaded model sizes you no longer use.',
    ),
    warning: i18n(
      'The files are deleted permanently. Choosing a deleted model again downloads it on the next start.',
    ),
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),

  inputSpec,

  async ({ effects }) => {},

  async ({ effects, input }) =>
    withModels(effects, await modelVolume(), async (models) => {
      const { configured, entries, ownedBy } = await currentInventory(models)
      const available = new Set(entries.map((entry) => entry.id))
      const chosen = input.models.filter(
        (id): id is DeletionTarget =>
          id === unusedSharedFiles || id === serverCopy || isPresetId(id),
      )
      if (configured && chosen.includes(configured)) {
        throw new Error(
          i18n(
            'The model in use cannot be deleted. Switch to another one with "Set Model" first.',
          ),
        )
      }
      if (chosen.length === 0 || chosen.some((id) => !available.has(id))) {
        throw new Error(
          i18n('That selection is no longer available to delete.'),
        )
      }

      const retained = [...ownedBy].filter((id) => !chosen.includes(id))
      await deleteModelFiles(chosen, retained, models)

      const left = new Set(
        (await currentInventory(models)).entries.map((entry) => entry.id),
      )
      const failed = chosen.filter((id) => left.has(id))
      if (failed.length > 0) {
        throw new Error(
          i18n('Could not delete: ${models}', {
            models: failed.map(deletionLabel).join(', '),
          }),
        )
      }
      return {
        version: '1' as const,
        title: i18n('Models Deleted'),
        message: i18n('Deleted ${models}.', {
          models: chosen.map(deletionLabel).join(', '),
        }),
        result: null,
      }
    }),
)
