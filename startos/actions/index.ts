import { sdk } from '../sdk'
import { apiKey } from './apiKey'
import { deleteModels } from './deleteModels'
import { modelStorage } from './modelStorage'
import { setModel } from './setModel'
import { setUiPassword } from './setUiPassword'

export const actions = sdk.Actions.of()
  .addAction(apiKey)
  .addAction(setUiPassword)
  .addAction(setModel)
  .addAction(modelStorage)
  .addAction(deleteModels)
