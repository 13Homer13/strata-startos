import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

const { InputSpec, Value } = sdk

const thisServer = 'server'

const inputSpec = InputSpec.of({
  location: Value.dynamicSelect(async ({ effects }) => {
    const grants = await sdk.getSharedVolumes(effects).once()
    return {
      name: i18n('Location'),
      description: i18n(
        'A shared volume appears here once you give Strata access to it under Shared Volumes in StartOS. Strata needs read/write access.',
      ),
      default: null,
      values: Object.fromEntries([
        [thisServer, i18n('This server')],
        ...grants.map(({ id, name, kind }) => [
          id,
          kind === 'network'
            ? i18n('Shared volume: ${volume} (network, loads slowly)', {
                volume: name,
              })
            : i18n('Shared volume: ${volume}', { volume: name }),
        ]),
      ]),
      disabled: grants.filter((g) => g.readonly).map((g) => g.id),
    }
  }),
})

export const modelStorage = sdk.Action.withInput(
  'model-storage',

  async ({ effects }) => ({
    name: i18n('Model Storage'),
    description: i18n(
      'Choose where Strata keeps its model files: on this server, or on a shared volume such as an attached drive.',
    ),
    warning: i18n(
      'A new location restarts Strata, which downloads the chosen model there if it is missing. Models already downloaded are not moved; remove old ones with "Delete Models".',
    ),
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),

  inputSpec,

  async ({ effects }) => {
    const saved = await storeJson.read((s) => s.modelVolume).once()
    if (!saved) return { location: thisServer }
    // A volume that is no longer granted is not on the list to preselect.
    const grants = await sdk.getSharedVolumes(effects).once()
    return grants.some((g) => g.id === saved) ? { location: saved } : {}
  },

  async ({ effects, input }) => {
    if (input.location === thisServer) {
      await storeJson.merge(effects, { modelVolume: null })
      return null
    }
    const grant = (await sdk.getSharedVolumes(effects).once()).find(
      (g) => g.id === input.location,
    )
    if (!grant || grant.readonly) {
      throw new Error(
        i18n(
          'Strata needs read/write access to that shared volume. Change its access under Shared Volumes in StartOS, then run this action again.',
        ),
      )
    }
    await storeJson.merge(effects, { modelVolume: grant.id })
    return null
  },
)
