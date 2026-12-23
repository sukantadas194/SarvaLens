# Security

- Keys, leads and results are kept in Chrome's storage for this extension. Websites can't read it, but anyone who can use your computer and Chrome profile can.
- Keys are sent only to the service they belong to. After saving, only the last four characters are shown, and they are left out of backups.
- Research opens only public `https` addresses, without your sign-ins.
- Automatic updates are off until you choose a folder. They install what is released in this repository, over https, and each file is checked against GitHub's record of it.
- Text from pages and AI is always shown as plain text, never run as code.
- Never commit a `.env` file or a key. If one ever reaches GitHub, delete it at the provider first, then clean up the repository.

To report a problem, open an issue that says you found one, without the details, and a private way to share them will be arranged.
