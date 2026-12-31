// The safety layer around the smart message check. Pure functions, used by both
// the page and the server, so they can be tested without a browser or a model.
//
// The model only points at words in the message. It never decides the result:
// every quote is checked here, and js/rules.js does the scoring.
import { SIGNS, NEGATED_BEFORE } from './rules.js';

export const MAX_LENGTH = 2000;

/** Signs that can show up in the agent's own words, and how we describe them to the model. */
export const READABLE = {
  payFirst: 'asks for rent, a deposit or money to hold the home BEFORE the renter has seen inside',
  noInspection: 'refuses, avoids or delays a visit in person, or offers only photos or video',
  accountChanged: 'gives a new or different account from the one they gave before',
  proof: 'admits or shows they cannot prove they own the home or have the landlord’s permission',
  accountMatch: 'the account belongs to someone who is not the landlord or company, such as a friend or relative',
  inspectionFee: 'asks for a fee for inspection, a form, registration or transport',
  pressure: 'rushes the renter with a deadline, or with other people who are about to take the home',
  paperwork: 'says there is no receipt or written agreement, or avoids giving one',
};

const hide = (match) => match.replace(/[^\s]/g, '#');

/**
 * Hide phone numbers, account numbers, emails and links before a message leaves
 * the device. The text keeps its length, so a quote can be found in the original.
 * Prices such as 1,500,000 stay, because they matter to the check.
 */
export function mask(text) {
  return text
    .replace(/\b(?:https?:\/\/|www\.)\S+/gi, hide)
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, hide)
    .replace(/\+?\d(?:[ \t.()\-]{0,2}\d){8,}/g, hide);
}

const escape = (word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’‘`]/g, "['’‘`]").replace(/["“”]/g, '["“”]');

/** Find a quote in the text, forgiving only capitals, spacing and curly quotes. */
export function locate(text, quote) {
  const words = String(quote).trim().replace(/^["“”'‘’]+|["“”'‘’]+$/g, '').split(/\s+/).filter(Boolean);
  if (words.length < 2) return null;
  const match = new RegExp(words.map(escape).join('\\s+'), 'i').exec(text);
  return match && match[0].length <= 200 ? { at: match.index, length: match[0].length } : null;
}

// “No inspection fee” and “don’t pay before you see it” are good signs, not warnings.
const CAN_BE_NEGATED = new Set(['payFirst', 'inspectionFee', 'accountChanged']);
const STARTS_NEGATED = /^(please |abeg |we |i )?(no|not|never|don['’]?t|do not|nobody)\b(?! (wahala|problem|worry|vex|shaking))/i;

/** Keep only signs we know, with words that really are in the message. */
export function verify(text, answer) {
  const list = Array.isArray(answer?.signs) ? answer.signs : [];
  const kept = new Map();
  for (const item of list.slice(0, 20)) {
    const id = item?.id;
    if (!Object.hasOwn(READABLE, id ?? '') || kept.has(id) || typeof item.quote !== 'string') continue;
    const spot = locate(text, item.quote);
    if (!spot) continue;
    const quote = text.slice(spot.at, spot.at + spot.length);
    if (CAN_BE_NEGATED.has(id) && (STARTS_NEGATED.test(quote) || NEGATED_BEFORE.test(text.slice(0, spot.at)))) continue;
    kept.set(id, { id, quote });
  }
  return [...kept.values()];
}

/** Join the basic scan with the smart one, in question order, once per sign. */
export function combine(basic, smart) {
  return SIGNS.flatMap((sign) => {
    const hit = basic.find((f) => f.id === sign.id) ?? smart.find((f) => f.id === sign.id);
    return hit ? [{ id: sign.id, answer: sign.risky, quote: hit.quote }] : [];
  });
}

// Written by people, not by the model, so a reply can never promise a payment.
const REPLY = {
  english: {
    open: 'Hello, thanks for the details.',
    payFirst: 'I’ll only pay after I’ve seen inside the home.',
    noInspection: 'What day this week can I, or someone I trust, visit?',
    accountChanged: 'I’d need to confirm the account in person with the landlord first.',
    proof: 'Please show me proof of ownership, or a signed letter from the landlord.',
    accountMatch: 'How is the name on the account connected to the landlord?',
    inspectionFee: 'If I pay a fee and the home isn’t available, do I get it back?',
    pressure: 'I need a day to check things.',
    paperwork: 'I’ll need a written agreement and a receipt.',
  },
  pidgin: {
    open: 'Good day, thank you.',
    payFirst: 'I go only pay after I don see inside the house.',
    noInspection: 'Which day this week I fit come see am, or send person wey I trust?',
    accountChanged: 'I wan first confirm the account face to face with the landlord.',
    proof: 'Abeg show me proof say na you get the house, or letter wey the landlord sign.',
    accountMatch: 'The name wey dey the account, how e take concern the landlord?',
    inspectionFee: 'If I pay the fee and the house no dey again, una go return my money?',
    pressure: 'Give me one day make I check everything.',
    paperwork: 'I go need written agreement and receipt.',
  },
};

const PIDGIN = /\b(dey|abeg|wey|una|wetin|oga|sabi|wan|sef|dem|wahala|make (we|you|i)|no be|i don|you go|e don|get issue)\b/gi;

/** A short, calm reply to send back, in the agent's own language. */
export function replyTo(text, ids) {
  const lines = REPLY[new Set((text.match(PIDGIN) ?? []).map((w) => w.toLowerCase())).size > 1 ? 'pidgin' : 'english'];
  const top = SIGNS.filter((s) => ids.includes(s.id) && lines[s.id]).sort((a, b) => b.points - a.points).slice(0, 3);
  return top.length ? [lines.open, ...top.map((s) => lines[s.id])].join(' ') : '';
}
