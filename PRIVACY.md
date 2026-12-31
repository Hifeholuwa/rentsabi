# Privacy

- Answers stay in the renter's browser. The project never receives them, only a count of results.
- **Sabi check** sends the pasted message to our page on Cloudflare, where an AI model looks for warning signs. This only happens when the renter presses the button. Phone numbers, account numbers, emails and links are hidden first. Names and other words in the message are not hidden.
- We don't store or log messages. Cloudflare says it [doesn't keep them after answering or use them to train AI](https://developers.cloudflare.com/workers-ai/platform/data-usage/).
- To slow down misuse, the server briefly counts recent requests from an internet address. The count is held briefly in memory and never written down.
- **Check on this device only** does the basic check without sending anything.
- We count how the site is used, as daily totals only: visits, messages checked, checks finished and which of the three results was shown. Each count is one word sent to our own server, which adds one to that day's total. No answer, message, name, internet address or device detail is saved with it, so we can't tell who did what. If your browser asks sites not to track you, you aren't counted.
- There are no accounts, cookies, ads or outside trackers.
- Closing or refreshing the page clears everything.
- Sharing on WhatsApp happens only when the renter chooses it. It includes the result and warning signs, never the agent's message.
- The hosting provider may keep standard logs, such as IP addresses.

RentSabi does not publish reports about named people. Any future reporting feature must have human review, evidence, a way to dispute a report, and legal review before launch.

Questions: areolaiifeoluwa@gmail.com
