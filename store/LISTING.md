# Chrome Web Store kit

Everything needed to publish SarvāLens on the Chrome Web Store, where people install it with one click.

1. Open the [developer dashboard](https://chrome.google.com/webstore/devconsole), sign in and pay Google's one-time $5 registration fee.
2. Press **New item** and upload `SarvaLens-web-store.zip` from the [latest release](https://github.com/sukantadas194/SarvaLens/releases/latest).
3. Copy the texts below and add the pictures from this folder. The icon is `extension/icons/128.png`.
4. Press **Submit for review**.

## Store listing

- **Summary:** Turns any email, LinkedIn profile or company website into a researched, scored sales lead.
- **Category:** Workflow & Planning
- **Language:** English
- **Pictures:** `overview.png`, `inbound-outbound.png`, `icp.png`, `keys.png`, `themes.png`. Small tile: `tile.png`

**Description**

> See the whole lead, right beside your inbox.
>
> Open an email, a LinkedIn profile or a company website and SarvāLens tells you who they are, what they need, how well they fit your ideal customer, and what to do next.
>
> • Adjusts to inbound enquiries and outbound prospects
> • Researches your company from your work email and prepares an ideal customer profile you can edit
> • Scores every lead on seven points, with a reason for each
> • Suggests people to talk to and what you could offer them, with what was found on their website
> • Shows the source of company facts and leaves out facts no source supports
> • Drafts replies and first messages
> • Connects to Apollo.io, Lusha, Hunter and other contact services with your own key
> • Five themes, and sections you can drag into any order
>
> You need a key for one AI service: Groq, Gemini, Mistral, Cohere, Hugging Face or Cloudflare. Your keys and leads stay in your browser. Free and open source.
>
> SarvāLens isn't affiliated with LinkedIn, Google, Groq or the contact services.

## Privacy tab

- **Single purpose:** Research and score the sales lead on the page the user is viewing.
- **Privacy policy:** https://sukantadas194.github.io/SarvaLens/privacy.html
- **Remote code:** No
- **Data collected:** personally identifiable information, personal communications, website content, authentication information (the user's own API keys)

| Permission | Why it is needed |
|---|---|
| sidePanel | Shows the results beside the page |
| activeTab, scripting | Read the open page while the panel is open (automatic mode can be switched off) |
| storage, unlimitedStorage | Keep keys, leads and settings on the user's computer |
| identity, identity.email | Fill in the user's email address at sign-in |
| mail.google.com, googleusercontent.com, outlook, linkedin.com | Read the open email, its attachments or the open profile while the panel is open (automatic mode can be switched off) |
| Groq, Gemini, Mistral, Cohere, Hugging Face, Cloudflare and Tavily addresses | Send requests to the AI and search services with the user's own key |
| All websites (optional, asked during setup) | Read public pages of the company being researched, and reach other services the user adds a key for |
