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

**SarvāLens** is a free Chrome side panel for salespeople. Open an email, a LinkedIn profile or a company website, and it tells you who they are, what they need, how well they fit your ideal customer, and what to do next. [Try the panel on the website](https://sukantadas194.github.io/SarvaLens/).

![A demo email with the SarvāLens panel open on the right](docs/images/overview.webp)

## What it does

- **Works by itself.** Open a page and the research starts. Switch **Auto** off if you'd rather decide each time.
- **Remembers.** Every person and company is kept in your history, so nobody is researched twice. Press Refresh for a new look.
- **Prepares your company profile and ideal customer** from your work email. You can edit everything, and your edits are never overwritten.
- **Adjusts to inbound and outbound.** An enquiry is scored on fit and on interest in buying. A prospect is scored on fit.
- **Scores with reasons.** Industry, position, need, size, place, kind of company and buying signals are each checked against your ideal customer. You decide which ones must match. What isn't known counts neither for nor against.
- **Profiles the company.** Full name, kind of organisation, industry, products, headquarters, size and social profiles. In India it looks for the GSTIN, elsewhere for the local tax number, and links to the official register when it isn't public.
- **Finds people to talk to,** with their position, LinkedIn, email and phone where these are public or your contact services have them.
- **Finds what you could offer.** It reads their website and news for what *you* sell, whatever that is, and names what it found behind every idea.
- **Shows where facts come from.** Every card lists its sources.
- **Uses the AI you choose.** Groq, Gemini, Mistral, Cohere, Hugging Face or Cloudflare, with as many keys as you like for each.
- **Fills in missing contact details** from Apollo.io, Lusha, Selling.com, Hunter, People Data Labs, Prospeo, RocketReach or ContactOut, with your own keys.

| | |
|---|---|
| ![Inbound and outbound results](docs/images/inbound-outbound.webp) | ![Ideal customer page](docs/images/icp.webp) |
| ![AI and search keys](docs/images/keys.webp) | ![Arrangement page](docs/images/arrangement.webp) |

![Five themes: Marine, Midnight, Ember, Plum and Graphite](docs/images/themes.webp)

## Install

It takes a few minutes and needs nothing but Chrome 122 or later.

![Download the zip, drop it on the Extensions page, paste your AI key](docs/images/install.webp)

1. [Download SarvaLens.zip](https://github.com/sukantadas194/SarvaLens/releases/latest/download/SarvaLens.zip). Don't unzip it, and don't use the green **Code** button, which downloads the source code instead.
2. Type `chrome://extensions` in Chrome's address bar, turn on **Developer mode** at the top right, then drag the zip from your downloads onto the page.
3. The setup page opens by itself. Choose an AI service, paste its key ([Groq](https://console.groq.com/keys) is free and quick to set up), enter your work email and press **Start**.

That's it. Open an email, a LinkedIn profile or a company website, and press **Alt+S**.

<details>
<summary>If the drop doesn't work</summary>

Unzip the file into a folder you'll keep. On the Extensions page, press **Load unpacked** and choose that folder.

</details>

<details>
<summary>How to get updates by themselves</summary>

Open Settings, **Updates**, press **Choose a folder** and follow the steps. You do this once, and choose **Allow on every visit** when Chrome asks. After that, new versions install when you close the panel.

To update by hand, drop the new zip on the Extensions page. Your keys, leads and settings stay. Don't press Remove first, because that deletes them.

</details>

### Keys

Use any one AI service. With several, the next one steps in when one is busy. Pick the service on the setup page, or add keys later under Settings, **AI and search**. You can paste a whole `.env` file in either place.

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

With the panel open and **Auto** on, SarvāLens reads the email or LinkedIn profile you have open, and the public website of the company you're visiting. It sends that text to the AI service whose key you added. Search services receive names and domains to look up, and contact details go to an enrichment service only when you use one. It is built to leave banks, government sites, social networks and web apps alone. Emails between colleagues and emails with one-time codes are skipped too, unless you change that under Settings, **Your data**. Switch Auto off to decide each time.

Your keys, leads and results stay in your browser. There is no SarvāLens server and no tracking.

Each service has its own terms. [Groq says](https://console.groq.com/docs/your-data) it doesn't keep requests by default. [Google may use](https://ai.google.dev/gemini-api/docs/pricing) text sent on Gemini's free plan to improve its products, and Mistral may train on free-plan text unless you opt out. Think about that before using them for customer emails.

You are responsible for having a lawful reason to look up and contact people, and for following each service's terms. See the full [privacy policy](https://sukantadas194.github.io/SarvaLens/privacy.html).

## For developers

Plain JavaScript, with no packages and no build step.

```bash
git clone https://github.com/sukantadas194/SarvaLens
cd SarvaLens
node --test tests/*.test.js      # needs no keys
```

To try your changes, press **Load unpacked** on the Extensions page and choose the `extension` folder.

| File | What is inside |
|---|---|
| `extension/core.js` | Reading, research, AI with fallback, scoring and storage |
| `extension/facts.js` | Tax numbers, full names, kinds of organisation, places, sizes and website checks |
| `extension/enrich.js` | The contact services |
| `extension/prompts.js` | Instructions for the AI |
| `extension/panel.js`, `settings.js`, `ui.js` | The side panel, the settings page and what they share |
| `extension/sky.js`, `fire.js`, `scenes.js`, `live.js`, `motion.js`, `img/` | The moving backgrounds and small movements |
| `apps-script/` | Optional copy of your leads to a Google Sheet |
| `extension/updates.js` | Automatic updates without a store |
| `docs/` | The website. Run `docs/sync.sh` after changing the panel, because the website shows the real one |

The Python version is still available as [release 2.2](https://github.com/sukantadas194/SarvaLens/releases/tag/v2.2.0).

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE). The names of other products belong to their owners, and SarvāLens isn't affiliated with them. The people and companies in the pictures are made up. Icons are by [Phosphor](https://phosphoricons.com) (MIT) and the typeface is [Schibsted Grotesk](https://github.com/schibsted/schibsted-grotesk) (OFL).
