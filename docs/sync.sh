#!/bin/sh
# The website shows the real panel. This copies the files it needs from the extension.
cd "$(dirname "$0")/.." && mkdir -p docs/app/fonts docs/app/img && cp extension/ui.js extension/ui.css extension/icons.js extension/sky.js extension/fire.js extension/scenes.js extension/live.js extension/motion.js extension/chart.svg docs/app/ && cp extension/fonts/* docs/app/fonts/ && cp extension/img/* docs/app/img/ && cp extension/logo.svg docs/logo.svg
