# Updating the upstream version

Upstream is the [Niko1221/Strata](https://github.com/Niko1221/Strata) repository. Since 0.2.1 it publishes container
images to `ghcr.io/niko1221/strata:<version>-<flavor>`; this package runs the `cuda13` flavor unmodified, pinned by
`dockerTag` in `startos/manifest/index.ts`.

## Determining the upstream version

```bash
gh release view -R Niko1221/Strata --json tagName -q .tagName       # e.g. v0.2.3
docker manifest inspect ghcr.io/niko1221/strata:<version>-cuda13    # the image is published (not every release has one)
```

Upstream tags several releases a day. Bump to a release that has been out long enough for its issues to surface,
and read its release notes first.

**Not every release has an image, and the newest release is usually not the newest image.** Upstream publishes images
only when the app or an engine package changes: 0.2.3.1 and 0.2.4 changed only the Terminal's Control and the new
DeepSeek engine packages and published nothing, so `latest-cuda13` stayed on 0.2.3 and this package stayed there too.
Take the highest version that `ghcr.io/niko1221/strata` actually lists (the image's
`org.opencontainers.image.version` label names the app inside it), not the highest release tag.

## Applying the bump

1. Set the tag in `startos/manifest/index.ts` (`ghcr.io/niko1221/strata:<version>-cuda13`).
2. Diff upstream's container contract between the two tags: `tools/docker/entrypoint.sh` (`docker/entrypoint.sh` before
   0.2.16; env vars, the `/data` layout, the legacy-volume moves) and `docs/DOCKER.md` (Settings, the minimum driver).
   Carry any change into `startos/main.ts`, and `dataDir`/`installDir` in `startos/utils.ts`.
3. Check `MODELS` and `FAMILIES` in the image's `setup.py` (`terminal/setup.py` in the source, `setup.py` before
   0.2.16), and the pins in `strata_control/qwen4_family.py`, `inkling_family.py`, `nemochonk_family.py` (`FILES`, `TOKENIZER_NEEDED`),
   `glimmer_family.py` (`GSQ_FILES`), and `dsv41_family.py` (`FILE_BYTES`), against `presets` in `startos/utils.ts`:
   sizes, RAM floors, download sizes, shard counts and tags. NemoChonk, Muse-Glimmer and DeepSeek use
   `MIN_RAM_GIB` from their respective `*_fit.py` modules, not the size of the weights. One way to print the main catalog
   from the image is:
   `docker run --rm --entrypoint /opt/strata/terminal/python/bin/python3 -w /opt/strata/terminal <image> -c 'import setup; print(setup.MODELS)'`.
   Diff `HF_REVISIONS` and the associated hash tables too. Check the download and `.done` handling before claiming
   in the release notes that an update re-downloads an existing model. For presets that share a family folder, also
   check the file pins, alternative downloads and prepared paths in the family's installer against `namedFiles`.
4. Check that the nginx `sub_filter` targets in `startos/main.ts` still exist in the image's
   `/opt/strata/terminal/serve/web/` (`</head>`, the `strata.apikey` localStorage key, the `#api-key` field).
   Check whether Glimmer still needs the `STRATA_SET` override in `startos/main.ts` to honor Images off with a cached projector.
   Check that DeepSeek's `VISION=off` reaches the engine as `--vision off`.
5. If an engine program is gone from the image, check how an installed model that names it in its run settings gets
   moved: `strata launch` does not do it. Test it by updating a package that already has the model, as a fresh
   download is set up for the new engine. `move-to-main-engine` in `startos/main.ts` does this for Compact.
6. Set `version` in `startos/versions/current.ts` to the tag without its `v` (`0.2.3` → `0.2.3:0`) and update
   the release notes.
7. `make`, then install and confirm a model still starts and answers on `/v1`. When the model layout changes, download
   two builds that share files, switch to a model in another family, and delete the two builds one at a time. Check
   that per-build files go with their build and that shared files survive the first deletion but not the last.
   Also check the stopped service: select an undownloaded sibling, delete its last downloaded sibling, then select a
   model in another family. The shared files must become selectable as **Unused shared files**. For DeepSeek, switch
   Images from CPU to Off and back with a cached picture reader. Switch to storage with a partial copy of the same
   DeepSeek build while keeping its generated run settings; Strata must resume the missing shards.
