#!/bin/sh
# The website shows the real panel. This copies the files it needs from the extension.
cd "$(dirname "$0")/.." && mkdir -p docs/app/fonts && cp extension/ui.js extension/ui.css extension/icons.js extension/chart.svg docs/app/ && cp extension/fonts/* docs/app/fonts/ && cp extension/logo.svg docs/logo.svg
