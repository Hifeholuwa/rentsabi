// Emeka and Agent Sharp-Sharp: what they do and say after each answer.
// Poses 0-7 are on the first picture sheet, 8-15 on the second.
const E = { hold: 0, thumbs: 1, shock: 2, think: 3, dance: 4, point: 5, throw: 6, pay: 7, fold: 8, palm: 9, laugh: 10, look: 11, call: 12, phew: 13, stop: 14, pump: 15 };
const A = { smug: 0, papers: 1, sweat: 2, shrug: 3, dance: 4, beg: 5, run: 6, keys: 7, whistle: 8, whisper: 9, cash: 10, swear: 11, shush: 12, gasp: 13, watch: 14, proud: 15 };

// Every question has its own reactions: [Emeka's pose, agent's pose, Emeka's line, agent's line].
// Red and green answers have two each, and one is picked at random.
export const SCENES = {
  payFirst: {
    flag: [[E.stop, A.cash, 'Pay for what?', 'Small holding fee!'], [E.palm, A.beg, 'I never even enter!', 'Just to hold it!']],
    clear: [[E.thumbs, A.keys, 'See first, pay later.', 'Come and look.'], [E.phew, A.papers, 'Money still dey here.', 'No rush at all.']],
    unsure: [[E.fold, A.whistle, 'Did they ask me?', 'Ask you what?']],
  },
  noInspection: {
    flag: [[E.look, A.whistle, 'Where is the house?', 'Network is bad…'], [E.call, A.whisper, 'Show me the place.', 'I’ve travelled o.']],
    clear: [[E.dance, A.keys, 'We’re going to see it!', 'Come tomorrow.'], [E.pump, A.proud, 'Inspection time!', 'Bring your friend.']],
    unsure: [[E.think, A.watch, 'Will they show me?', 'I’m very busy.']],
  },
  alreadyTaken: {
    flag: [[E.shock, A.gasp, 'Someone lives there?!', 'Who told you?'], [E.point, A.shush, 'Gateman has talked!', 'Shhh! Not here.']],
    clear: [[E.thumbs, A.proud, 'No bad gist.', 'Ask anybody!'], [E.phew, A.smug, 'Neighbours are calm.', 'I told you.']],
    unsure: [[E.look, A.sweat, 'Let me ask gateman.', 'Leave gateman!']],
  },
  accountChanged: {
    flag: [[E.point, A.sweat, 'New account again?', 'The old one is bad.'], [E.shock, A.whisper, 'Whose account?', 'My cousin’s own.']],
    clear: [[E.thumbs, A.papers, 'Same account. Good.', 'Always the same.'], [E.pump, A.proud, 'No changes!', 'I’m organised.']],
    unsure: [[E.think, A.shrug, 'Is it the same one?', 'Same, same…']],
  },
  proof: {
    flag: [[E.fold, A.swear, 'Where is the letter?', 'I swear, it’s mine!'], [E.laugh, A.keys, 'Keys are not proof!', 'But I have keys!']],
    clear: [[E.look, A.papers, 'Let me read it well.', 'Signed and stamped.'], [E.dance, A.proud, 'Correct paper!', 'I came prepared.']],
    unsure: [[E.palm, A.whistle, 'Did I see proof?', 'Don’t worry…']],
  },
  accountMatch: {
    flag: [[E.shock, A.beg, 'Whose name is this?', 'My brother’s wife!'], [E.stop, A.sweat, 'Names don’t match!', 'It’s a nickname!']],
    clear: [[E.pump, A.papers, 'The name matches!', 'As I said.'], [E.thumbs, A.dance, 'Same name. Nice.', 'Correct person!']],
    unsure: [[E.call, A.watch, 'Let me call the bank.', 'Must you?']],
  },
  identity: {
    flag: [[E.fold, A.whistle, 'Office address?', 'Under the bridge…'], [E.point, A.run, 'Your full name?', 'I’m coming…']],
    clear: [[E.look, A.papers, 'I’ll check this well.', 'Here’s my office.'], [E.dance, A.dance, 'Known person!', 'Visit me anytime!']],
    unsure: [[E.think, A.shrug, 'Who are you sef?', 'Just call me Agent.']],
  },
  inspectionFee: {
    flag: [[E.laugh, A.cash, 'Pay to look?!', 'Form fee, 10k.'], [E.palm, A.beg, 'Another fee again?', 'It’s just small!']],
    clear: [[E.phew, A.proud, 'No form fee.', 'Looking is free.'], [E.dance, A.smug, 'Free inspection!', 'Free of charge.']],
    unsure: [[E.fold, A.whisper, 'Any hidden fee?', 'We’ll talk later…']],
  },
  pressure: {
    flag: [[E.stop, A.watch, 'Don’t rush me!', 'By 4pm today!'], [E.laugh, A.beg, 'Let them pay it!', 'Someone is coming!']],
    clear: [[E.phew, A.smug, 'I have time.', 'Take your time.'], [E.thumbs, A.proud, 'No wahala.', 'Tomorrow is fine.']],
    unsure: [[E.look, A.whistle, 'Is this pressure?', 'Me? Pressure?']],
  },
  cheap: {
    flag: [[E.laugh, A.cash, 'Lekki for how much?!', 'Promo price!'], [E.look, A.sweat, 'This is too cheap…', 'Landlord is kind.']],
    clear: [[E.thumbs, A.papers, 'Price makes sense.', 'Market price.'], [E.pump, A.proud, 'Correct price!', 'No cho cho cho.']],
    unsure: [[E.call, A.shrug, 'Let me compare.', 'Compare what?']],
  },
  paperwork: {
    flag: [[E.palm, A.swear, 'No receipt?!', 'Trust my word!'], [E.point, A.whistle, 'Write it down!', 'My pen finished…']],
    clear: [[E.pump, A.keys, 'Receipt and all!', 'Sign here.'], [E.dance, A.papers, 'Black and white!', 'Read it first.']],
    unsure: [[E.think, A.sweat, 'Will I get paper?', 'Paper is plenty…']],
  },
  reusedPhotos: {
    flag: [[E.look, A.gasp, 'I’ve seen this photo!', 'Which photo?!'], [E.laugh, A.run, 'Same house, Abuja?', 'Time to go!']],
    clear: [[E.thumbs, A.proud, 'Photos look new.', 'I snapped them.'], [E.phew, A.papers, 'Not seen elsewhere.', 'Original pictures.']],
    unsure: [[E.look, A.shush, 'Let me search it.', 'Don’t use Google!']],
  },
};
const ENDINGS = {
  high: [E.throw, A.run, 'Carry your wahala go!', 'Yeeee!'],
  caution: [E.fold, A.sweat, 'I’m watching you.', 'Relax na…'],
  unknown: [E.think, A.shrug, 'Explain well.', 'Eh…'],
  few: [E.pay, A.keys, 'Receipt first!', 'Keys and agreement.'],
};

function act([emeka, agent, ...lines]) {
  ['emeka', 'agent'].forEach((id, i) => {
    const person = document.getElementById(id);
    person.dataset.pose = i ? agent : emeka;
    person.querySelector('.say').textContent = lines[i] ?? '';
    person.classList.remove('swap');
    void person.offsetWidth; // restart the entrance
    person.classList.add('swap');
  });
}

/** The opening stand-off, shown only until the first answer. */
export const idle = () => act([E.hold, A.smug]);

/** React to an answer. The pose and the words stay until the next answer. */
export function react(id, kind) {
  const takes = SCENES[id][kind];
  act(takes[Math.floor(Math.random() * takes.length)]);
}

export const ending = (level) => act(ENDINGS[level]);

/** Fetch the second pose sheets early, so the first reaction does not blink. */
export function warmUp() {
  for (const name of ['emeka-2', 'agent-2']) new Image().src = `assets/${name}.webp`;
}
