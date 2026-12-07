# V9 Stock Creator Studio

Open /app/stock from the dashboard. Pick a project, generate deterministic metadata locally, edit it, review validation, run the quality check, and track the finished asset. No AI or external API is used: titles, descriptions, categories and keyword suggestions are derived from the generators, presets, colors, orientation and loop mode actually used in the scene.

Metadata rules (Adobe Stock style): title 5–200 characters, description 10–1000 characters, category required, 5–49 keywords, no duplicate keywords, and no trademarked brand or marketplace terms (for example "adobe" or "shutterstock") in the title or keywords. Issues are reported with error/warning severity; errors block marking metadata as ready.

The quality check combines signals that already exist in the studio: resolution/FPS/duration against stock video expectations (standard stock sizes, 5–60 seconds), the V7 loop boundary analysis when available, the V8 batch similarity result when available, hidden or zero-opacity layers, and metadata validation. It produces a 0–100 score and an A–D grade. It is a local heuristic, not a marketplace acceptance guarantee.

The asset tracker is a local catalog (localStorage key `vectoria-motion-stock-assets-v1`). Each asset records file name, project, format, resolution, optional metadata link, timestamps, and a status that follows draft → rendered → qc-passed → submitted → approved, with rejected assets able to return to draft/rendered. Illegal transitions are rejected. The catalog can be exported and imported as validated JSON (max 1 MB). There is no automatic submission to Adobe Stock or any other marketplace.
