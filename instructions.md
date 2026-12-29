# Strata

## Documentation

- [Which model?](https://github.com/Niko1221/Strata/blob/main/docs/MODELS.md) — the sizes, what each needs and how fast it is
- [Details](https://github.com/Niko1221/Strata/blob/main/docs/DETAILS.md) — the API, thinking levels, images and the Responses API
- [Troubleshooting](https://github.com/Niko1221/Strata/blob/main/docs/TROUBLESHOOTING.md) — slow starts, out-of-memory stops and other problems

## What you get on StartOS

One interface, **Web UI and API**, serves both:

- **In a browser**, Strata's own web app: **Chat**, a live **Monitor** of the model and your GPU, CPU and RAM, and
  **About**. Your browser asks for a username and password: the username is `admin`, the password comes from
  **Set Web UI Password**. Nothing else to enter: the page uses Strata's API key for you.
- **For your apps**, the API, protected by the key that the **API Key** action shows:
  - OpenAI-compatible: the interface address followed by `/v1`
  - Anthropic-compatible: the interface address itself (apps add `/v1/messages`)

Any model name works.

## Getting set up

1. Run **API Key**. The field already holds a new key: click the eye to see it, save it somewhere safe, and Submit.
2. Run **Set Web UI Password** and save the password.
3. Run **Set Model**. The sizes of Qwen3.8-Flash-Next trade speed for quality; if you're not sure, take **IQ2_XS**
   with images off. **Swift 1.5** thinks for less time before it answers. The **Coder** fits 32 GB of RAM and is good
   at code, but weaker at everything else. Pick the context by what you'll use it for: 32K is enough for chatting, but
   coding agents such as opencode need **128K** (their instructions alone take about 10K tokens). 256K is there for
   very long sessions and needs much more memory.
   **Qwen4-35B-A3B** (Compact or an Unsloth GGUF build), **Inkling-2-Mini** (SQ-20, SQ-15, SQ-10) and
   **NemoChonk-Nano-95B-A7B** (Compact or Ultra) are also on the list. NemoChonk keeps what does not fit the graphics
   card in RAM, so Compact wants about 40 GB of video memory and RAM together, Ultra about 51 GB.
   **Muse-Glimmer-1.5-30B** (IQ2_XS, IQ2_S, IQ3_XXS, IQ3_S) is an 11–13 GB download; on a card under 12 GB part of
   it runs on the CPU and answers more slowly, so take IQ2_XS there.
   **DeepSeek-V4.1-Flash** (IQ1_S, IQ1_M, IQ2_XXS) is by far the largest: a 225–260 GB download, for a graphics card
   with 12 GB or more and at least 64 GB of RAM. With less than about 128 GB of RAM, part of the model may be read
   from disk while it answers, which is slow. If you're not sure, take IQ1_S. For NemoChonk, Muse-Glimmer and DeepSeek,
   the RAM figure in Set Model is the minimum for the server itself. Whether a build fits also depends on the graphics
   card and context. Sizes this server has far too little RAM for are greyed out. Qwen4 Compact is designed for a
   12–16 GB graphics card. If a model does not load, try a smaller model or shorter context.
4. Start Strata. The first start downloads and prepares the model, which can take hours. Most models need roughly
   11–84 GB of weights plus extra files. DeepSeek needs about 225–260 GB including the extra files. The **Strata API**
   check shows how much is downloaded, then that the model is being prepared, then that it is loading.
   The logs print the download's progress every 10%.
5. When the check turns green, open the **Web UI and API** interface, log in, and send a chat to make sure it answers.

Every later start skips the download and takes 1–3 minutes to load the model. The first start after an update
can take longer while Strata prepares the model again.

Strata downloads models from Hugging Face, which sees your server's IP address. If you publish Strata through a tunnel to keep your home IP private, send its outbound traffic through that tunnel too.

## Connecting apps

Apps on other devices use the address of the **Web UI and API** interface plus `/v1`, for example
`https://192.168.1.50:49321/v1`, and the key from **API Key**. Those addresses use HTTPS with your server's own
certificate, so the device running the app needs to trust your server's root CA.

### Open WebUI (and other services on this server)

Services running on the same StartOS server don't trust that certificate, so the LAN address fails with a network
error. Use the internal address instead:

1. Run **API Key** in Strata and Submit without changing the key. Below the key, it shows a **Base URL for services on this server** like
   `http://startos.internal:<port>/v1`. The Interfaces page doesn't list this address.
2. In Open WebUI, open **Admin Panel → Settings → Connections**.
3. Under **OpenAI API**, add a connection with that Base URL and the API key, and save. Strata must be running and
   its health check green for the model to appear in Open WebUI's model list.

### opencode

Add a provider to `~/.config/opencode/opencode.json`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "provider": {
    "strata": {
      "npm": "@ai-sdk/openai-compatible",
      "name": "Strata",
      "options": {
        "baseURL": "https://192.168.1.50:49321/v1",
        "apiKey": "{env:STRATA_API_KEY}"
      },
      "models": {
        "strata": {
          "name": "Strata",
          "limit": { "context": 131072, "output": 16384 }
        }
      }
    }
  }
}
```

Set `context` to exactly the context you chose in **Set Model** (32768, 65536, 131072 or 262144): opencode shortens the
conversation before it reaches that limit. If it is larger than Strata's, a long session fails with "prompt plus max
tokens exceeds the context". opencode sends its instructions and tool list with every message, so even "Hi" uses
about 10K tokens, which is why 128K is the context to pick for it.

Then start it with your key and your server's root CA:

```bash
STRATA_API_KEY=<your key> NODE_EXTRA_CA_CERTS=/path/to/your-server-root-ca.crt opencode
```

### Desktop chat apps

Choose an "OpenAI-compatible" provider, enter the base URL and the API key, and type any model name. Strata
shortens a reply whose maximum output would not fit in the context (**fit_max_tokens** in the **Model settings** card
on the Web UI's **About** tab, on by default). That only helps when the prompt itself still fits: a conversation
longer than the context needs a larger context.

### Claude Code and other Anthropic-API apps

Set `ANTHROPIC_BASE_URL` to the interface address without `/v1`, and `ANTHROPIC_API_KEY` to your key.

## Changing the model

Run **Set Model** again. Strata restarts if you change the model, its context or how it reads images. Qwen4 GGUF
reads pictures on the CPU with either On setting; Compact cannot read pictures. Your image preference is kept for
other models. A size you haven't used before is downloaded on the next start. Each model keeps the
settings you saved for it in the Web UI's **Model settings** card.

Each size stays on disk. To free space, run **Delete Models** and pick the sizes you no longer use; the configured
size can't be deleted. Files those sizes share with another downloaded or configured size remain on disk. If
switching models leaves them unused, select **Unused shared files** in **Delete Models** to reclaim the space.

## Keeping models on another drive

Models can live on a shared volume, such as an attached drive, instead of the server's own drive.

1. In StartOS, open **System → Shared Volumes**, add the drive, and give Strata **read/write** access to it.
2. Run **Model Storage** and choose the volume. Strata restarts and downloads your model there.
3. Once it works, run **Delete Models** and choose **Old model files on this server** to free the space on the server.

Use a fast drive: Strata reads the model from it. A network share works but loads slowly. If the drive is disconnected,
Strata stops and the **Model Storage** check says why. Strata's other files, up to tens of GB, stay on the server.

## Changing the API key or password

Run **API Key** to see your key: click the eye next to it to show it and copy it. To replace it, click the refresh
button in the same field, then Submit. Strata restarts, and every app, including Open WebUI, needs the new key. The
Web UI needs nothing: it always uses the current key. Running **Set Web UI Password** again makes a new password
without restarting anything.

## Backups

A backup holds your API key, Web UI password and model choice, not the downloaded model files. After a restore,
the first start downloads the model again.

## If the page won't open

If your browser says **Secure Connection Failed** (in Firefox, `SSL_ERROR_UNRECOGNIZED_NAME_ALERT`) and your apps
can't connect either, Strata's web server is most likely not answering. The **Web UI** health check says so.
Restart Strata. If it keeps happening, check Strata's logs.

## Limitations

- Strata needs an NVIDIA graphics card (RTX 20 series or newer with driver 580 or newer, 12 GB of video memory recommended), at least 32 GB of
  RAM and an AVX2 processor. While the model loads, the whole server can be slow for a few minutes.
