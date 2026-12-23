<p align="center">
  <img src="docs/images/banner.webp" alt="SarvāLens side panel showing a scored inbound email and an outbound LinkedIn prospect" width="100%">
</p>

<p align="center">
  <a href="https://github.com/sukantadas194/SarvaLens/actions/workflows/test.yml"><img src="https://github.com/sukantadas194/SarvaLens/actions/workflows/test.yml/badge.svg" alt="Tests"></a>
  <a href="https://github.com/sukantadas194/SarvaLens/releases/latest"><img src="https://img.shields.io/github/v/release/sukantadas194/SarvaLens?label=download&color=0B7A62" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-0B7A62" alt="MIT license"></a>
</p>

<p align="center">
  <b><a href="https://github.com/sukantadas194/SarvaLens/releases/latest/download/SarvaLens.zip">Download</a></b> &nbsp;·&nbsp;
  <a href="#install">Install</a> &nbsp;·&nbsp;
  <a href="https://sukantadas194.github.io/SarvaLens/">Website</a> &nbsp;·&nbsp;
  <a href="#privacy">Privacy</a>
</p>

**SarvāLens** is a free Chrome side panel for salespeople. Open an email, a LinkedIn profile or a company website and press Analyse. It tells you who they are, what they need, how well they fit your ideal customer, and what to do next.

![A demo email with the SarvāLens panel open on the right](docs/images/overview.webp)

## What it does

<table>
<tr>
<td width="50%" valign="top"><img src="docs/images/inbound-outbound.webp" alt="Inbound and outbound views side by side"><br><b>Adjusts to inbound and outbound</b><br>An enquiry is scored on fit, revenue and engagement. A prospect is scored on fit and position.</td>
<td width="50%" valign="top"><img src="docs/images/icp.webp" alt="Ideal customer profile page"><br><b>Knows who you sell to</b><br>Sign in with your work email. SarvāLens researches your company and prepares an ideal customer profile you can edit.</td>
</tr>
<tr>
<td valign="top"><img src="docs/images/enrichment.webp" alt="Enrichment settings with eight services"><br><b>Enriches contacts</b><br>Add your own key for Apollo.io, Lusha, Selling.com, Hunter, People Data Labs, Prospeo, RocketReach or ContactOut, or connect another service.</td>
<td valign="top"><img src="docs/images/enrichment-result.webp" alt="A lead with enriched details"><br><b>Shows where facts come from</b><br>Company facts link to their source. Facts no source supports are left out.</td>
</tr>
<tr>
<td valign="top"><img src="docs/images/arrangement.webp" alt="Arrangement page with drag handles"><br><b>Fits your way of working</b><br>Drag sections into any order, and add your own buttons.</td>
<td valign="top"><img src="docs/images/usage.webp" alt="Usage and health page"><br><b>Keeps an eye on usage</b><br>See which keys work, how many calls you made, and what is left when the provider shares it.</td>
</tr>
</table>

![Five themes: Globe, Midnight, Marigold, Orchid and Graphite](docs/images/themes.webp)

## Install

You need Chrome 116 or later and [Python 3.10 or later](https://www.python.org/downloads/).

1. [Download SarvaLens.zip](https://github.com/sukantadas194/SarvaLens/releases/latest/download/SarvaLens.zip) and unzip it.
2. Start the engine and leave its window open. On Windows, double-click `start.bat`. On Mac or Linux, run `./start.sh`.
3. In Chrome, open `chrome://extensions`, turn on **Developer mode**, press **Load unpacked** and choose the `extension` folder.
4. Press **Alt+S** to open the panel, then the gear icon. Under **Usage and health**, add one AI key and one search key.
5. Sign in with your work email. You're ready to analyse your first page.

| Key | What for | Where to get it |
|---|---|---|
| Groq | Fast AI answers | [console.groq.com](https://console.groq.com/keys) |
| Gemini | AI backup, and reading images | [aistudio.google.com](https://aistudio.google.com/apikey) |
| Tavily | Web research | [app.tavily.com](https://app.tavily.com) |

Groq, Gemini and Tavily offer free plans, each with its own limits. Cohere, Serper and all enrichment keys are optional.

## Privacy

SarvāLens reads a page only when you press Analyse. The text of that page goes to the AI and search services whose keys you added, and contact details go to an enrichment service only when you use one. Your keys, leads and results stay on your computer. There is no SarvāLens server and no tracking.

You are responsible for having a lawful reason to look up and contact people, and for following each service's terms.

## For developers

```bash
git clone https://github.com/sukantadas194/SarvaLens
cd SarvaLens
pip install -r requirements.txt
python -m pytest -q      # needs no keys
python app.py            # http://127.0.0.1:5000/health
```

| Folder | What is inside |
|---|---|
| `extension/` | The Chrome side panel and settings page, with no build step |
| `engine/` | Reading, research, AI with fallback, scoring, enrichment and storage |
| `apps-script/` | Optional copy of your leads to a Google Sheet |
| `docs/` | The website and images |

You can also run the engine in [GitHub Codespaces](https://codespaces.new/sukantadas194/SarvaLens). Save your keys as [Codespaces secrets](https://github.com/settings/codespaces), run `python app.py` there, then run `gh codespace ports forward 5000:5000` on your computer so the extension can reach it.

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE). The names of other products belong to their owners, and SarvāLens isn't affiliated with them. The people and companies in the screenshots are made up.
