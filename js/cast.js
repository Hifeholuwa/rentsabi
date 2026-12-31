// Emeka and Agent Sharp-Sharp: what they do and say after each answer.
const E = { hold: 0, thumbs: 1, shock: 2, think: 3, dance: 4, point: 5, throw: 6, pay: 7 };
const A = { smug: 0, papers: 1, sweat: 2, shrug: 3, dance: 4, beg: 5, run: 6, keys: 7 };

const ACTS = {
  flag: { poses: [E.shock, A.sweat], lines: [['Ah ah!', 'Trust me na!'], ['Wahala!', 'Network issue!'], ['No be so!', 'It’s not like that!'], ['Which kind agent?', 'Calm down!']] },
  clear: { poses: [E.thumbs, A.papers], lines: [['Nice one.', 'See? Correct.'], ['I like that.', 'I told you!'], ['Okay o.', 'Everything dey.']] },
  unsure: { poses: [E.think, A.shrug], lines: [['Hmm…', 'Eh… I’ll confirm.'], ['Make I ask.', 'You no trust me?']] },
  flags: { poses: [E.point, A.beg], lines: [['You dey whine me?', 'Abeg!'], ['E don do!', 'I have children!'], ['Explain yourself!', 'It’s the devil!']] },
  clears: { poses: [E.dance, A.dance], lines: [['We move!', 'Sharp sharp!'], ['Better!', 'Correct person!']] },
  unsures: { poses: [E.think, A.sweat], lines: [['Too many maybes.', 'Is it a test?'], ['I no sure o.', 'Ask me later!']] },
};
const ENDINGS = {
  high: { poses: [E.throw, A.run], lines: ['Carry your wahala go!', 'Yeeee!'] },
  caution: { poses: [E.hold, A.sweat], lines: ['I’m watching you.', 'Relax na…'] },
  unknown: { poses: [E.think, A.shrug], lines: ['Explain well.', 'Eh…'] },
  few: { poses: [E.pay, A.keys], lines: ['Receipt first!', 'Keys and agreement.'] },
};

let turn = 0;
let rest;
const people = () => [document.getElementById('emeka'), document.getElementById('agent')];

function act(poses, lines = []) {
  clearTimeout(rest);
  people().forEach((person, i) => {
    person.dataset.pose = poses[i];
    person.querySelector('.say').textContent = lines[i] ?? '';
    person.classList.remove('swap');
    void person.offsetWidth; // restart the entrance
    person.classList.add('swap');
  });
}

/** Back to the opening stand-off. */
export const idle = () => act([E.hold, A.smug]);

/** React to an answer. A run of the same kind gets a bigger reaction. */
export function react(kind, streak) {
  const scene = ACTS[streak > 1 ? `${kind}s` : kind];
  act(scene.poses, scene.lines[turn++ % scene.lines.length]);
  rest = setTimeout(idle, 3600);
}

export function ending(level) {
  const { poses, lines } = ENDINGS[level];
  act(poses, lines);
}
