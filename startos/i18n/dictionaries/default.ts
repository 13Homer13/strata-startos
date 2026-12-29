export const DEFAULT_LANG = 'en_US'

const dict = {
  // main.ts
  'No API key. Run the "API Key" action.': 0,
  'No model chosen. Run the "Set Model" action.': 1,
  'Strata API': 2,
  'The model is loaded and the API is ready': 3,
  'The model is loading': 4,

  // interfaces.ts

  // actions/apiKey.ts
  'Replaces the current API key. Strata restarts to apply it, and every app using the old key needs the new one.': 11,
  'API Key Set': 12,
  'API Key': 14,

  // actions/setModel.ts
  'Set Model': 15,
  'Choose which size of the model Strata runs, how much context it keeps and whether it reads pictures. A new size is downloaded on the next start.': 16,
  'Changing the model or its settings can restart Strata. A new model takes time to download and prepare, and stays on disk.': 17,
  Model: 18,
  'A model may run more slowly from disk when RAM is low. Sizes this server has far too little RAM for are greyed out. If a model does not load, try a smaller model or a shorter context. Download sizes exclude extra files and preparation space.': 19,
  '${ram} GB RAM, ${download} GB download': 20,
  'Qwen3.8-Flash-Next IQ2_XS (recommended)': 21,
  'Qwen3.8-Flash-Next Q2_0 (fastest)': 22,
  'Qwen3.8-Flash-Next IQ3_XXS (better quality, slower)': 23,
  'Qwen3.8-Flash-Next IQ3_S (best quality, slowest)': 24,
  'Coder (for coding; fits 32 GB of RAM)': 25,
  'Swift 1.5 IQ2_XS (shorter thinking)': 26,
  'Swift 1.5 IQ3_XXS (shorter thinking)': 27,
  Context: 28,
  'How much text the model keeps in mind at once. Coding agents such as opencode need 128K. Longer contexts use more memory, and 256K needs much more again.': 29,
  Images: 30,
  'Let the model read pictures. On the GPU it needs more video memory; on the CPU it is slower but uses none. Qwen4 GGUF always downloads a 0.9 GB picture reader and uses the CPU for either On setting. Qwen4 Compact does not read pictures.': 31,
  Off: 32,
  'On (GPU)': 33,
  'On (CPU)': 34,
  'Unknown model size.': 35,

  // init/watchSetup.ts
  'Set an API key so only your apps can use Strata': 36,
  'Choose a model before the first start': 37,

  // main.ts
  'No Web UI password. Run the "Set Web UI Password" action.': 38,
  'The model weights are on disk. Finishing setup.': 39,
  'Downloading the model: ${done} of ${total} GB (${percent}%)': 40,
  'The Web UI is ready': 42,
  'Strata is not ready yet: it is downloading, preparing or loading the model. The Strata API health check in StartOS shows how far it is.': 44,
  'This page reloads by itself.': 45,

  // interfaces.ts
  'Web UI and API': 46,
  'The chat page, behind the Web UI password, and the OpenAI- and Anthropic-compatible API at /v1, which needs the API key.': 47,

  // actions/setUiPassword.ts
  'Set Web UI Password': 49,
  'Reset Web UI Password': 50,
  'Generate the password your browser asks for on the Web UI. The username is always "admin".': 51,
  'Replaces the current password. Browsers logged in with the old one are asked to log in again.': 52,
  'Web UI Password Set': 53,
  'Log in to the Web UI with these credentials. Save the password now: running this action again replaces it.': 54,
  Username: 55,
  Password: 56,

  // actions/deleteModels.ts
  '${shared} GB shared with another size': 57,
  'in use': 58,
  'Models to delete': 59,
  'The configured model cannot be deleted. Switch to another one with "Set Model" first. Shared files stay while a downloaded or configured model uses them.': 60,
  'No model is downloaded.': 61,
  'Delete Models': 62,
  'Free disk space by removing downloaded model sizes you no longer use.': 63,
  'The files are deleted permanently. Choosing a deleted model again downloads it on the next start.': 64,
  'The model in use cannot be deleted. Switch to another one with "Set Model" first.': 65,
  'That selection is no longer available to delete.': 66,
  'Could not delete: ${models}': 67,
  'Models Deleted': 68,
  'Deleted ${models}.': 69,
  'Unused shared files': 94,

  'Apps on other devices use this key with the Web UI and API interface address followed by /v1.': 73,
  'Base URL for services on this server': 74,
  'For Open WebUI and other services on this StartOS server, which cannot use the interface addresses.': 76,

  // init/watchSetup.ts
  'Set a password for the Web UI so only you can open the chat page': 75,
  // actions/apiKey.ts
  'See and copy the key that apps, coding agents and Open WebUI send to use Strata, or make a new one.': 77,
  'Click the eye to show the key and copy it. The refresh button makes a new key; Submit saves it.': 84,
  'Letters and digits only.': 85,

  // actions/setModel.ts
  '${ram} GB RAM, downloaded': 80,
  'more RAM than this server has': 86,
  'Qwen4-35B-A3B Compact (smallest build)': 87,
  'Qwen4-35B-A3B UD-Q4_K_XL (Unsloth GGUF, the default pick)': 88,
  'Qwen4-35B-A3B UD-Q5_K_XL (Unsloth GGUF, higher quality)': 95,
  'Qwen4-35B-A3B UD-Q6_K_XL (Unsloth GGUF, near-lossless)': 96,
  'Qwen4-35B-A3B UD-Q8_K_XL (Unsloth GGUF, highest quality)': 97,
  '256K (needs much more memory)': 98,
  'Qwen4-35B-A3B UD-IQ4_XS (Unsloth GGUF)': 89,
  'Qwen4-35B-A3B UD-IQ3_XXS (smallest Unsloth GGUF)': 90,
  'Inkling-2-Mini SQ-20 (best quality)': 91,
  'Inkling-2-Mini SQ-15': 92,
  'Inkling-2-Mini SQ-10 (smallest)': 93,
  'NemoChonk-Nano-95B-A7B Compact (smaller build)': 112,
  'NemoChonk-Nano-95B-A7B Ultra (best quality)': 113,
  'Muse-Glimmer-1.5-30B IQ2_XS (smallest, for 8–12 GB cards)': 114,
  'Muse-Glimmer-1.5-30B IQ2_S': 115,
  'Muse-Glimmer-1.5-30B IQ3_XXS': 116,
  'Muse-Glimmer-1.5-30B IQ3_S (Strata’s default, for 16–24 GB cards)': 117,
  'DeepSeek-V4.1-Flash-1214 IQ1_S (smallest, for 12 GB cards and up)': 118,
  'DeepSeek-V4.1-Flash-1214 IQ1_M (better quality, for 16 GB cards and up)': 119,
  'DeepSeek-V4.1-Flash-1214 IQ2_XXS (best quality, for 24 GB cards and up)': 120,

  // main.ts
  'The web server in front of Strata is not answering, so the Web UI and the API are unreachable. Restart Strata; if it happens again, check the logs.': 81,
  'Web UI': 82,
  'Waiting for the Strata API': 83,

  // actions/modelStorage.ts, modelFiles.ts
  'Model Storage': 99,
  'Choose where Strata keeps its model files: on this server, or on a shared volume such as an attached drive.': 100,
  'A new location restarts Strata, which downloads the chosen model there if it is missing. Models already downloaded are not moved; remove old ones with "Delete Models".': 101,
  Location: 102,
  'A shared volume appears here once you give Strata access to it under Shared Volumes in StartOS. Strata needs read/write access.': 103,
  'This server': 104,
  'Shared volume: ${volume}': 105,
  'Shared volume: ${volume} (network, loads slowly)': 106,
  'Strata needs read/write access to that shared volume. Change its access under Shared Volumes in StartOS, then run this action again.': 107,
  'Strata no longer has access to the shared volume that holds its models. Give it access under Shared Volumes in StartOS, or run "Model Storage" to choose another place.': 108,
  'Strata has read-only access to ${volume}, which holds its models. Change the access to read/write in StartOS, or run "Model Storage" to choose another place.': 109,
  'The shared volume ${volume}, which holds the models, is not available. Reconnect it, then restart Strata if it does not start by itself.': 110,
  'Old model files on this server': 111,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict
