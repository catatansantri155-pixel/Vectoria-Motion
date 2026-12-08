# V9 Stock Creator Studio

Open /app/stock from the dashboard. Pick a project and review the title, description, category and English keywords suggested from the composition. The optional AI title button sends the description to the configured provider when clicked.

The Adobe CSV checks exact video filename, title up to 70 characters, ordered unique keywords up to 50, optional numeric category and JPEG release filenames. Match the filename to the downloaded video. See the [Adobe CSV requirements](https://helpx.adobe.com/stock/contributor/manage-your-portfolio/csv-requirements-content.html).

The composition score provides a planning preview. Select a completed render to check the actual file's resolution, frame rate, duration, codec and size. Sampled frames indicate near-uniform screens, luminance jumps, near-black or near-white pixels, and loop discontinuity. A second render can be compared at three points. Review compression, banding, framing and rights manually with the submission checklist. Marketplace decisions remain manual.

The asset tracker is a local catalog (localStorage key `vectoria-motion-stock-assets-v1`). Each asset records file name, project, format, resolution, optional metadata link, timestamps, and a status that follows draft → rendered → qc-passed → submitted → approved, with rejected assets able to return to draft/rendered. Illegal transitions are rejected. The catalog can be exported and imported as validated JSON (max 1 MB). There is no automatic submission to Adobe Stock or any other marketplace.
