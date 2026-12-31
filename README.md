<img src="docs/logo.svg" alt="RentSabi" width="320">

# RentSabi

**Check a house agent before you pay.** RentSabi helps renters in Nigeria spot rent scam warning signs before any money moves. It is free, needs no login and is open source.

"Sabi" means "to know" in Nigerian Pidgin.

**Try it: https://rentsabi.pages.dev/**

## The problem

Many renters in Nigeria find homes through WhatsApp, Facebook and informal agents. Published reports describe the same patterns again and again: deposits taken before a viewing, homes that do not exist, and one home rented to many people. In February 2026, police said a woman in Ajah, Lagos had defrauded at least 13 would-be tenants of about ₦35 million over a single duplex. See [the sources](docs/sources.md).

Listing sites that check landlords only cover their own listings. RentSabi works for any offer, wherever the renter found it.

## What it does

1. Reads a pasted message, in English or Pidgin, for warning signs, and suggests a calm reply. **Sabi check** uses an AI model; **Check on this device only** uses a word list.
2. Asks 12 plain questions, one at a time. Emeka and Agent Sharp-Sharp react to each answer, red and green flags are counted, and a painted house leans further with every red flag. "Not sure" is a valid answer and is never treated as a pass.
3. Shows a result, the reason for each warning, and questions to send the agent.
4. Gives a checklist for before payment, and steps to take if money has already gone.

It never says that a person is a scammer, or that an agent or home is safe.

## Privacy

Answers never leave the browser. A message leaves only when the renter presses **Sabi check**, with phone numbers, account numbers, emails and links hidden first, and it is not stored. The site counts daily totals, such as visits and checks finished, with nothing about the visitor. A content security policy stops the page from contacting any other site. See [PRIVACY.md](PRIVACY.md).

## Run it

You need [Node.js](https://nodejs.org) 20 or newer. There is nothing to install. The daily totals are kept in a Cloudflare D1 database (`db/schema.sql`). Without one, nothing is counted and the rest still works.

```
npm start
npm test
```

Then open http://localhost:4173.

## How the AI is kept in check

- It only points at words in the message. `js/rules.js` decides the result, and the renter can change every answer.
- `js/reader.js` drops any quote that isn't really in the message, and any sign we don't know.
- It adds to the basic check and never removes a warning.
- Replies are written by people, not by the model.
- If the model is slow, busy or out of its daily free amount, the page uses the basic check and says so.

It runs in `functions/api/read.js` on Cloudflare Pages with Workers AI. To measure it on made-up messages: `npm run measure -- https://your-site.pages.dev 1` (then 2 and 3, a minute apart). The local server has no AI, so it shows the basic check.

## How it is built

Plain HTML, CSS and JavaScript, with no build step and no dependencies, so it is easy to host or copy. The opening cartoon is about 1 MB. It is skipped for visitors who turn on reduced motion or data saving, or who are on a 2G connection.

| Path | Purpose |
|---|---|
| `js/rules.js` | Questions, points, message patterns and scoring |
| `js/reader.js` | Hides numbers, checks the AI's quotes and picks the reply |
| `functions/api/read.js` | The AI request, on Cloudflare |
| `js/app.js` | The message scan, the questions and the result |
| `js/demo.js` | The phone: a looping demo, then the renter’s own message being checked |
| `js/cast.js` | What the two characters do and say after each answer |
| `js/chrome.js` | The 3D chrome key and coin, drawn live with WebGL |
| `js/menu.js` | The phone menu |
| `js/boot.js`, `js/motion.js` | The opening cartoon and scroll animations (decoration only) |
| `tests/` | Tests, and the made-up messages used to measure the AI |
| `docs/sources.md` | Where the warning signs come from |

## Limits

The points are our own judgement, based on published reports. They have not yet been validated on a large set of real cases. RentSabi does not check identities, bank accounts or property records, and it is not legal advice.

## Get involved

Read [CONTRIBUTING.md](CONTRIBUTING.md), the [roadmap](ROADMAP.md) and the [impact plan](IMPACT.md). The most useful contributions right now are scam patterns from other states, and translations.

## Licence

Code and text: [MIT](LICENSE). Fonts: Sora and Archivo, under the SIL Open Font License, in `assets/fonts`. The design names Akira Expanded first, but it needs its own licence, so its files are not included. The logo is drawn as plain shapes for this project.

The opening cartoon, the house and goat cut from it, and the two characters were made with Google Flow, an AI image and video tool, from a story written for RentSabi. Its characters are invented.

Created by Ifeoluwa I. Areola. Contact: areolaiifeoluwa@gmail.com
