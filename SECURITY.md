# Security

**Never commit `.env`.** It holds your keys, and `.gitignore` keeps it out. If a key ever reaches GitHub, delete it at the provider first, then clean up the repository.

- The engine listens on `127.0.0.1` only and accepts requests only from a Chrome extension.
- Keys are written to `.env` on your computer and never sent back to the browser.
- Leads and results stay in `data/` on your computer.
- To accept only your own copy of the extension, put its ID in `.env` as `SARVALENS_EXTENSION_ID`.

To report a problem, open an issue that says you found one, without the details, and a private way to share them will be arranged.
