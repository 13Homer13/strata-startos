import { VersionGraph } from '@start9labs/start-sdk'
import { current } from './current'
import { v_0_2_32_0 } from './v0.2.32_0'

export const versionGraph = VersionGraph.of({
  current,
  other: [v_0_2_32_0],
})
