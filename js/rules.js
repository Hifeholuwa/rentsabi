// RentSabi risk rules.
// Pure functions only: no network, no storage, no page access. Safe to unit test.
//
// Each sign has:
//   question  what we ask the renter
//   risky     the answer that counts as a warning ('yes' or 'no')
//   points    how much that answer adds to the score
//   warning / why   shown when the risky answer is given
//   ask       what to ask or check when the renter is not sure

export const SIGNS = [
  {
    id: 'payFirst',
    question: 'Are they asking for rent, a deposit or a “holding” fee before you have seen inside?',
    risky: 'yes',
    points: 40,
    warning: 'They want money before you have seen the home',
    why: 'Taking a deposit for a home the renter never enters is one of the most reported rent scams.',
    ask: 'Can I see inside the home before I pay anything?',
  },
  {
    id: 'noInspection',
    question: 'Are they refusing or avoiding a visit in person?',
    risky: 'yes',
    points: 40,
    warning: 'They will not let you visit in person',
    why: 'Photos and videos can be copied from someone else’s listing. A visit is much harder to fake.',
    ask: 'What day this week can I, or someone I trust, visit the home?',
  },
  {
    id: 'alreadyTaken',
    question: 'Has a neighbour, gateman or tenant said the home is taken, or that this person has no right to rent it out?',
    risky: 'yes',
    points: 40,
    warning: 'Someone nearby says the home is taken or not theirs to rent',
    why: 'In many reported cases, one home was “rented” to several people at the same time.',
    ask: 'Ask a neighbour or the gateman: is this home empty, and who is the landlord?',
    askSelf: true,
  },
  {
    id: 'accountChanged',
    question: 'Have they changed the bank account they want you to pay into?',
    risky: 'yes',
    points: 40,
    warning: 'The bank account changed',
    why: 'A last-minute account change is a common payment fraud. Confirm it face to face with the landlord.',
    ask: 'Is this the final account, and will you confirm it in person with the landlord there?',
  },
  {
    id: 'proof',
    question: 'Have they shown proof that they own the home, or have the landlord’s permission to rent it out?',
    risky: 'no',
    points: 25,
    warning: 'No proof that they can rent out this home',
    why: 'Having the keys is not proof. Caretakers and old tenants can have keys too.',
    ask: 'Can you show me proof of ownership, or a signed letter from the landlord, and can I speak to the landlord?',
  },
  {
    id: 'accountMatch',
    question: 'Does the bank account name match the landlord or the registered company?',
    risky: 'no',
    points: 25,
    warning: 'The account name does not match the landlord or company',
    why: 'If you pay an unrelated person, it is harder to prove who received your rent.',
    ask: 'What is the full account name, and how is that person or company connected to the home?',
  },
  {
    id: 'identity',
    question: 'Have they given you their full name and an office or home address you can check?',
    risky: 'no',
    points: 15,
    warning: 'You cannot confirm who they are',
    why: 'A phone number alone is easy to abandon after a payment.',
    ask: 'What is your full name, office address and registration number, if you have one?',
  },
  {
    id: 'inspectionFee',
    question: 'Are they asking for an inspection, form or registration fee?',
    risky: 'yes',
    points: 15,
    warning: 'They want an inspection or form fee',
    why: 'Some working agents do ask for this, but scammers also collect small fees from many people for homes that do not exist.',
    ask: 'Do you charge any inspection, form or registration fee? What do I get if the home is not available?',
  },
  {
    id: 'pressure',
    question: 'Are they rushing you, for example “someone else is paying today”?',
    risky: 'yes',
    points: 15,
    warning: 'They are rushing you to pay',
    why: 'Pressure works by leaving you no time to check. A genuine agent should be able to give you a day to confirm things.',
    ask: 'I need one day to check the documents. Is that all right?',
  },
  {
    id: 'cheap',
    question: 'Is the rent much lower than similar homes in the same area?',
    risky: 'yes',
    points: 15,
    warning: 'The rent is much lower than similar homes nearby',
    why: 'A very low price is often used to pull in many people quickly.',
    ask: 'Compare the rent with at least three similar homes in the same area.',
    askSelf: true,
  },
  {
    id: 'paperwork',
    question: 'Will they give you a written tenancy agreement and a receipt?',
    risky: 'no',
    points: 15,
    warning: 'No written agreement or receipt',
    why: 'Without paperwork, it is hard to prove what you paid for.',
    ask: 'Will I get a written tenancy agreement and a receipt, and can I read the agreement before I pay?',
  },
  {
    id: 'reusedPhotos',
    question: 'Have you seen the same photos in another listing, or with a different price or location?',
    risky: 'yes',
    points: 15,
    warning: 'The photos appear in another listing',
    why: 'Scammers copy photos from real listings and advertise them at a lower price.',
    ask: 'Search the photos with Google Lens to see if they appear anywhere else.',
    askSelf: true,
  },
];

export const LEVELS = {
  high: {
    id: 'high',
    title: 'Don’t pay yet',
    summary: 'There are serious warning signs here. Keep your money until every one of them is cleared up.',
  },
  caution: {
    id: 'caution',
    title: 'Be careful',
    summary: 'Something needs checking before any money moves.',
  },
  unknown: {
    id: 'unknown',
    title: 'Not enough information yet',
    summary: 'There are too many things you don’t know. Get the answers below before you pay.',
  },
  few: {
    id: 'few',
    title: 'Few warning signs found',
    summary: 'This does not prove the agent or the home is genuine. Finish the checklist before you pay.',
  },
};

export const HIGH_AT = 40;
export const CAUTION_AT = 20;
export const UNKNOWN_AT = 3;

/**
 * Score a set of answers.
 * @param {Record<string, 'yes'|'no'|'unsure'|undefined>} answers
 */
export function assess(answers = {}) {
  const warnings = [];
  const unknowns = [];
  let score = 0;

  for (const sign of SIGNS) {
    const answer = answers[sign.id];
    if (answer === sign.risky) {
      warnings.push(sign);
      score += sign.points;
    } else if (answer !== 'yes' && answer !== 'no') {
      unknowns.push(sign); // "not sure" and unanswered are never treated as a pass
    }
  }
  warnings.sort((a, b) => b.points - a.points);

  let level = LEVELS.few;
  if (score >= HIGH_AT) level = LEVELS.high;
  else if (score >= CAUTION_AT) level = LEVELS.caution;
  else if (unknowns.length >= UNKNOWN_AT) level = LEVELS.unknown;
  else if (score > 0) level = LEVELS.caution;

  return { level, score, warnings, unknowns };
}

// Phrases that suggest a warning sign in a pasted message (English and Pidgin).
// These only pre-fill answers. The renter always confirms or changes them.
const PATTERNS = {
  payFirst: [
    /\b(pay|send|transfer|drop|deposit)\b[^.!?\n]{0,60}\b(before|b4)\b[^.!?\n]{0,25}\b(inspect\w*|view\w*|visit|see(ing)?|come)\b/i,
    /\b(pay|send|transfer|drop)\b[^.!?\n]{0,50}\b(to|and|make i|so i)\b[^.!?\n]{0,12}\b(hold|secure|reserve|lock)\b/i,
    /\b(reservation|holding|commitment|booking) (fee|deposit)\b/i,
  ],
  noInspection: [
    /\b(no|not|cannot|can't|cant|can’t)\b[^.!?\n]{0,20}\b(inspect\w*|viewing|visit)\b(?! fee| charge)/i,
    /\binspection (is )?(not|no) (possible|available|allowed|dey)\b/i,
    /\b(inspect|view|see) (it |the (house|flat|place|apartment) )?(only )?after (payment|paying|you pay)\b/i,
  ],
  accountChanged: [
    /\b(new|different|another|other) (bank )?account\b/i,
    /\baccount\b[^.!?\n]{0,25}\b(has issues?|get issue|is frozen|not working|changed)\b/i,
  ],
  inspectionFee: [/\b(inspection|form|registration|viewing) (fee|form fee|money|charge)s?\b/i],
  pressure: [
    /\b(someone|somebody|another (person|client|tenant)|other people|people)\b[^.!?\n]{0,35}\b(pay|paying|wan pay|ready to pay|interested|coming)\b/i,
    /\b(pay|send|transfer)\b[^.!?\n]{0,20}\b(now|today|sharp sharp|immediately|asap|before evening)\b/i,
    /\b(last|only) (one|unit|flat|room) (left|remaining)\b/i,
    /\b(hurry|urgent(ly)?|first come,? first serve[d]?)\b/i,
  ],
  paperwork: [/\bno (receipt|agreement|paperwork)\b/i],
};

// A comma ends it: “No wahala, send 50k to hold it” is still a warning.
export const NEGATED_BEFORE = /\b(no|not|never|without|don['’]?t|do not|zero|free)\b[^.!?,\n]{0,22}$/i;

/** Find likely warning signs in a message. Returns [{ id, answer, quote }]. */
export function scanMessage(message = '') {
  const text = String(message).slice(0, 5000);
  const found = [];
  for (const sign of SIGNS) {
    for (const pattern of PATTERNS[sign.id] ?? []) {
      const match = pattern.exec(text);
      if (!match) continue;
      const selfNegating = sign.id === 'noInspection' || sign.id === 'paperwork';
      if (!selfNegating && NEGATED_BEFORE.test(text.slice(0, match.index))) continue;
      found.push({ id: sign.id, answer: sign.risky, quote: match[0].trim() });
      break;
    }
  }
  return found;
}

/** Questions for the agent, based on what is still unknown or risky. */
export function agentQuestions({ warnings, unknowns }) {
  return [...warnings, ...unknowns].filter((s) => !s.askSelf).map((s) => s.ask);
}

/** Plain-text summary for sharing. Contains no message text or personal details. */
export function shareText({ level, warnings, unknowns }, url = '') {
  const lines = [`RentSabi check: ${level.title}`];
  if (warnings.length) lines.push('', 'Warning signs:', ...warnings.map((s) => `- ${s.warning}`));
  if (unknowns.length) lines.push('', `Still to confirm: ${unknowns.length}`);
  lines.push('', 'This is guidance, not proof that anyone is a scammer or genuine.');
  if (url) lines.push(`Check before you pay: ${url}`);
  return lines.join('\n');
}
