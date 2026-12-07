# V6 Motion Generation

Open /app/generate or /app/image-motion. Local template mode parses Indonesian/English keywords, colors and exclusions into bounded generator parameters. Image mode samples raster colors locally and uses them to synthesize a new composition; it does not animate the original bitmap or infer exact object masks. SVG import is reserved for V7.

Optional OpenAI Responses API: set OPENAI_API_KEY and VECTORIA_AI_MODEL in the terminal environment before running npm run dev or npm run preview. Choose API mode explicitly; prompt and palette are transmitted and provider billing may apply. No key is exposed to the browser; no real provider requests were made during automated testing. Model output is normalized into an allowlisted scene plan, not executed as code. Local mode is available without credentials.

Refinement changes color, movement, duration, or layer count without replacing other properties. Session history supports reviewing prior results. Generated scenes open in the normal editor and render pipeline.
