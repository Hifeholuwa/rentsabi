# Contributing

Thank you for helping renters keep their money.

## Ways to help

- **Suggest a warning sign.** Open an issue with the pattern and a public source.
- **Improve the wording or translate it** into Pidgin, Yoruba, Hausa or Igbo.
- **Report a wrong result.** Tell us the answers you gave and what you expected.
- **Fix code.** For large changes, open an issue first.

## Protect people

Never post names, phone numbers, account numbers, addresses or unedited chat screenshots, even if you are sure someone is a scammer. We will remove them.

## Code changes

1. Fork the repository and create a branch.
2. Keep risk logic in `js/rules.js`. It must not touch the page or the network.
3. Add a test. A new message pattern needs one example it should catch and one genuine message it should leave alone.
4. Run `npm test`.
5. Open a pull request that explains what changed and why.

## Rules we keep

- Never tell a renter that an agent or home is safe.
- Never collect a renter's message or answers.
- "Not sure" is never a pass.
- Use plain words that someone under pressure can read on a small phone.

Be kind and respectful. Harassment and discrimination are not accepted. Report a problem to areolaiifeoluwa@gmail.com.

By contributing, you agree that your work is released under the MIT licence.
