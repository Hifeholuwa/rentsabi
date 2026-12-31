<img src="docs/logo.svg" alt="RentSabi" width="320">

# RentSabi

**Check a house agent before you pay.** RentSabi helps renters in Nigeria spot rent scam warning signs before any money moves. It is free, needs no login and is open source.

"Sabi" means "to know" in Nigerian Pidgin.

**Try it: https://hifeholuwa.github.io/rentsabi/**

## The problem

Many renters in Nigeria find homes through WhatsApp, Facebook and informal agents. Published reports describe the same patterns again and again: deposits taken before a viewing, homes that do not exist, and one home rented to many people. In February 2026, police said a woman in Ajah, Lagos had defrauded at least 13 would-be tenants of about ₦35 million over a single duplex. See [the sources](docs/sources.md).

Listing sites that check landlords only cover their own listings. RentSabi works for any offer, wherever the renter found it.

## What it does

1. Reads a pasted message, in English or Pidgin, for common warning phrases.
2. Asks 12 plain questions, one at a time. Emeka and Agent Sharp-Sharp react to each answer, red and green flags are counted, and a painted house leans further with every red flag. "Not sure" is a valid answer and is never treated as a pass.
3. Shows a result, the reason for each warning, and questions to send the agent.
4. Gives a checklist for before payment, and steps to take if money has already gone.

It never says that a person is a scammer, or that an agent or home is safe.

## Privacy

Everything runs in the browser. Messages and answers are not sent or stored, and a content security policy blocks the page from making background connections. See [PRIVACY.md](PRIVACY.md).

## Run it

You need [Node.js](https://nodejs.org) 20 or newer. There is nothing to install.

```
npm start
npm test
```

Then open http://localhost:4173.

## How it is built

Plain HTML, CSS and JavaScript, with no build step and no dependencies, so it is easy to host or copy. The opening cartoon is about 1 MB. It is skipped for visitors who turn on reduced motion or data saving, or who are on a 2G connection.

| Path | Purpose |
|---|---|
| `js/rules.js` | Questions, points, message patterns and scoring |
| `js/app.js` | The message scan, the questions and the result |
| `js/demo.js` | The phone: a looping demo, then the renter’s own message being checked |
| `js/cast.js` | What the two characters do and say after each answer |
| `js/chrome.js` | The 3D chrome key and coin, drawn live with WebGL |
| `js/menu.js` | The phone menu |
| `js/boot.js`, `js/motion.js` | The opening cartoon and scroll animations (decoration only) |
| `tests/` | Tests for the rules |
| `docs/sources.md` | Where the warning signs come from |

## Limits

The points are our own judgement, based on published reports. They have not yet been validated on a large set of real cases. RentSabi does not check identities, bank accounts or property records, and it is not legal advice.

## Get involved

Read [CONTRIBUTING.md](CONTRIBUTING.md), the [roadmap](ROADMAP.md) and the [impact plan](IMPACT.md). The most useful contributions right now are scam patterns from other states, and translations.

## Licence

Code and text: [MIT](LICENSE). Fonts: Sora and Archivo, under the SIL Open Font License, in `assets/fonts`. The design names Akira Expanded first, but it needs its own licence, so its files are not included. The logo is drawn as plain shapes for this project.

The opening cartoon, the house and goat cut from it, and the two characters were made with Google Flow, an AI image and video tool, from a story written for RentSabi. Its characters are invented.

Created by Ifeoluwa I. Areola. Contact: areolaiifeoluwa@gmail.com
