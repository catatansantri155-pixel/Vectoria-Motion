# V7 SVG and Loop

SVG Studio imports static paths and basic shapes (rect without corner radius, circle, ellipse, line, polygon/polyline), groups with inherited solid HEX colors and numeric geometry. Each shape becomes an editable layer. No original markup is executed. Input is limited to 200 KB and 12 shapes. Unsupported constructs such as text, transforms, CSS, filters, external assets and original gradients are rejected. Imported paths support static, stroke draw/reveal and compatible path morph (absolute M/L/C/Q/Z with matching tokens). A single editable layer color is used for fill/stroke.

Loop Studio provides repeat and ping-pong mode, first/last preview, and raster analysis of four boundary-adjacent frames. It compares boundary pixel delta with neighboring deltas and an approximate motion continuity delta, not a guarantee of seamless perception. Open the loop version in the editor to save or render it. Ping-pong maps source time to a forward/reverse sequence within the original output duration; keyframe editing uses source-frame timing.

The same evaluator is used by SVG preview, SVG frame export and the Chromium/FFmpeg worker.
