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

It takes a few minutes and needs nothing but Chrome 120 or later.

![Download the zip, drop it on the Extensions page, paste your AI key](docs/images/install.webp)

1. [Download SarvaLens.zip](https://github.com/sukantadas194/SarvaLens/releases/latest/download/SarvaLens.zip). Don't unzip it, and don't use the green **Code** button, which downloads the source code instead.
2. Type `chrome://extensions` in Chrome's address bar, turn on **Developer mode** at the top right, then drag the zip from your downloads onto the page.
3. The setup page opens by itself. Choose an AI service, paste its key ([Groq](https://console.groq.com/keys) is free and quick to set up), enter your work email and press **Start**.

That's it. Open an email, a LinkedIn profile or a company website, press **Alt+S**, then press **Analyse**.

<details>
<summary>If the drop doesn't work</summary>

Unzip the file into a folder you'll keep. On the Extensions page, press **Load unpacked** and choose that folder.

</details>

<details>
<summary>How to update</summary>

Download the new zip and drop it on the Extensions page again. Your keys, leads and settings stay. Don't press Remove first, because that deletes them.

</details>

### Keys

Use any one AI service. With several, the next one steps in when one is busy. Pick the service on the setup page, or add keys later under Settings, **Usage and health**. You can paste a whole `.env` file in either place.

| AI service | Good to know |
|---|---|
| [Groq](https://console.groq.com/keys) (recommended) | Fast, and includes web research |
| [Gemini](https://aistudio.google.com/apikey) | Also reads images and PDFs, and includes web research where Google offers it |
| [Mistral](https://console.mistral.ai/api-keys) | Add a search key for research beyond company websites |
| [Cohere](https://dashboard.cohere.com/api-keys) | Same as above |
| [Hugging Face](https://huggingface.co/settings/tokens) | Same as above. The token needs permission to call Inference Providers |
| [Cloudflare](https://developers.cloudflare.com/workers-ai/) | Same as above. Needs your Account ID and a token |

A [Tavily](https://app.tavily.com) or [Serper](https://serper.dev/api-keys) key makes company research better with any of them. Each service sets its own free limits. Enrichment keys are optional.

## Privacy

SarvāLens reads a page only when you press Analyse. The text of that page goes to the AI service whose key you added, search services receive names and domains to look up, and contact details go to an enrichment service only when you use one. Your keys, leads and results stay in your browser. There is no SarvāLens server and no tracking.

Each service has its own terms. [Groq says](https://console.groq.com/docs/your-data) it doesn't keep requests by default. [Google may use](https://ai.google.dev/gemini-api/docs/pricing) text sent on Gemini's free plan to improve its products, and Mistral may train on free-plan text unless you opt out. Think about that before using them for customer emails.

You are responsible for having a lawful reason to look up and contact people, and for following each service's terms. See the full [privacy policy](https://sukantadas194.github.io/SarvaLens/privacy.html).

## For developers

Plain JavaScript, with no packages and no build step.

```bash
git clone https://github.com/sukantadas194/SarvaLens
cd SarvaLens
node --test tests/engine.test.js      # needs no keys
```

To try your changes, press **Load unpacked** on the Extensions page and choose the `extension` folder.

| File | What is inside |
|---|---|
| `extension/core.js` | Reading, research, AI with fallback, scoring and storage |
| `extension/enrich.js` | The contact services |
| `extension/prompts.js` | Instructions for the AI |
| `extension/panel.js`, `settings.js`, `ui.js` | The side panel, the settings page and what they share |
| `apps-script/` | Optional copy of your leads to a Google Sheet |
| `docs/` | The website and images |

The Python version is still available as [release 2.2](https://github.com/sukantadas194/SarvaLens/releases/tag/v2.2.0).

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE). The names of other products belong to their owners, and SarvāLens isn't affiliated with them. The people and companies in the screenshots are made up.
