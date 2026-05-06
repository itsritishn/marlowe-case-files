/**
 * MARLOWE: CASE FILES
 * A Noir Detective Interactive Story Engine
 * 
 * Three-Engine Architecture:
 *   Engine A — Evidence Extractor  (NLP keyword/entity spotting via 'natural')
 *   Engine B — Story State Machine (branching narrative with act progression)
 *   Engine C — Atmosphere Scorer  (live danger/suspicion/confidence tracking)
 */

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const natural = require('natural');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(__dirname));
app.use(express.json());

// ─────────────────────────────────────────────────────────────────────────────
// ENGINE A: THE EVIDENCE EXTRACTOR
// NLP-powered entity and clue spotting from user input
// ─────────────────────────────────────────────────────────────────────────────

const tokenizer = new natural.WordTokenizer();
const stemmer = natural.PorterStemmer;

const EVIDENCE_LEXICON = {
  suspects: ['valeria', 'drake', 'fontaine', 'luigi', 'mitch', 'the dame', 'santo', 'colonel', 'widow', 'stranger', 'boss', 'partner'],
  locations: ['alley', 'docks', 'mansion', 'bar', 'hotel', 'office', 'warehouse', 'pier', 'club', 'precinct', 'rooftop', 'downtown', 'chinatown', 'parlour'],
  weapons: ['gun', 'knife', 'revolver', 'poison', 'rope', 'blade', 'pistol', 'cyanide', 'wire', 'silencer'],
  clues: ['letter', 'photograph', 'key', 'ledger', 'note', 'receipt', 'matchbook', 'ring', 'briefcase', 'blood', 'fingerprint', 'witness', 'alibi', 'motive'],
  actions: ['follow', 'tail', 'shoot', 'ask', 'threaten', 'bribe', 'search', 'investigate', 'hide', 'run', 'confront', 'lie', 'trust', 'betray'],
};

const ATMOSPHERE_WORDS = {
  danger: ['shoot', 'kill', 'gun', 'threaten', 'run', 'dead', 'murder', 'blood', 'trap', 'ambush', 'follow me', 'cornered', 'they know'],
  suspicion: ['lie', 'trust', 'doubt', 'strange', 'odd', 'wrong', 'feel', 'sense', 'hiding', 'secret', 'alibi', 'motive', 'why', 'who really'],
  confidence: ['know', 'found', 'got', 'sure', 'certain', 'proof', 'evidence', 'clue', 'caught', 'solved', 'figured', 'understand', 'clear'],
};

/**
 * Engine A: Extract evidence entities from user text
 */
function extractEvidence(text) {
  const lower = text.toLowerCase();
  const tokens = tokenizer.tokenize(lower);
  const found = { suspects: [], locations: [], weapons: [], clues: [], actions: [] };

  for (const [category, words] of Object.entries(EVIDENCE_LEXICON)) {
    for (const word of words) {
      if (lower.includes(word)) {
        found[category].push(word);
      }
    }
    // Also stem-match single tokens
    for (const token of tokens) {
      const stemmed = stemmer.stem(token);
      for (const word of words) {
        if (stemmer.stem(word) === stemmed && !found[category].includes(word)) {
          found[category].push(word);
        }
      }
    }
  }

  return found;
}

// ─────────────────────────────────────────────────────────────────────────────
// ENGINE B: STORY STATE MACHINE
// Branching noir narrative with 3 acts and keyword-driven path selection
// ─────────────────────────────────────────────────────────────────────────────

const STORY_STATE = {}; // keyed by socket.id

const ACT_1_RESPONSES = [
  {
    triggers: ['who', 'what happened', 'tell me', 'case', 'start', 'hello', 'begin', 'marlowe'],
    text: `The rain hadn't let up since Tuesday. Neither had the feeling that something was wrong in this city.\n\nMy name's Marlowe. Philip Marlowe. Private detective.\n\nThe call came at midnight — a woman's voice, silk wrapped around gravel. *"Mr. Marlowe, my husband is missing. And I think someone in this city wants him that way."*\n\nHer name was Valeria Fontaine. The kind of name that costs money. The kind of woman that costs more.\n\nShe slid a photograph across my desk. A man. Mid-fifties. Distinguished. And in the background of that photo — a face I recognized from the docks. A face that shouldn't be anywhere near respectable company.\n\n**Where do you want to start, detective?**`,
    advance: false,
  },
  {
    triggers: ['valeria', 'woman', 'dame', 'wife', 'client', 'fontaine'],
    text: `Valeria Fontaine. Old money on the surface, nervous hands underneath.\n\nShe told me her husband — *Edmund Fontaine* — ran an import business down at Pier 9. Legitimate, she insisted. Always legitimate.\n\nBut she'd found a ledger. Hidden in the floorboards of his study. Numbers that didn't add up to anything legal.\n\n*"He was supposed to meet someone three nights ago,"* she said. *"He never came home."*\n\nShe left me with the photograph and a cheque that cleared my rent for six months. Whatever Fontaine was mixed up in, his wife wanted answers more than she wanted them buried.\n\n**You could head to Pier 9... or ask about the ledger.**`,
    advance: true,
  },
  {
    triggers: ['pier', 'docks', 'warehouse', 'harbour', 'location', 'where'],
    text: `Pier 9. Even the rats looked nervous down here.\n\nThe Fontaine import warehouse stood dark — too dark for a business that was supposed to still be running. I picked the lock on the side door. Fourteen years ago I'd have felt bad about that. Now I just felt cold.\n\nInside: crates stamped with Fontaine Imports. And underneath one of them — a trapdoor. And below that — the smell of cigarettes, salt water, and something that used to be alive.\n\nA matchbook on the floor. *Club Verde. Members Only.*\n\nSomeone had been here recently. Someone who wasn't Edmund Fontaine.\n\n**You've found your first real clue. What do you do?**`,
    advance: true,
  },
  {
    triggers: ['ledger', 'numbers', 'money', 'accounts', 'books', 'records'],
    text: `The ledger was a cipher, but not a complex one — Fontaine wasn't trying to hide this from the IRS. He was hiding it from *someone specific.*\n\nColumn A: initials. *D.R., M.S., Col. W.*\n\nColumn B: dates going back eight months.\n\nColumn C: amounts. Large. Very large.\n\nAnd at the bottom, in red ink — a different handwriting. Not Fontaine's. Just three words:\n\n*"He already knows."*\n\n**Who already knows? And knows what?**\n\nThe colonel's initials rang a bell. *Col. W.* There was only one Colonel in this part of town who collected large sums of untraceable money.\n\nColonel Warren Ashworth. Retired military. Current occupation: unknown. Known associates: dangerous.\n\n**Do you go to Club Verde, or find the Colonel first?**`,
    advance: true,
  },
];

const ACT_2_RESPONSES = [
  {
    triggers: ['club', 'verde', 'bar', 'nightclub', 'drink'],
    text: `Club Verde smelled like money and bad decisions — my two favourite things.\n\nThe maître d' gave me the look that door men give people who don't belong. I gave him the look that says *I'm going in anyway.*\n\nIn the back booth: a man I didn't recognise. Sharp suit, sharp eyes, the kind of stillness that comes from either discipline or menace. Probably both.\n\nHe spoke first. *"Mr. Marlowe. We've been expecting you."*\n\nThat's never a sentence that ends well.\n\n*"Edmund Fontaine made a poor decision,"* he continued. *"He decided he had a conscience. Consciences are expensive in this business."*\n\n**He slid an envelope across the table. An offer. Walk away, or keep digging.**`,
    advance: true,
  },
  {
    triggers: ['colonel', 'warren', 'ashworth', 'military', 'army'],
    text: `Colonel Ashworth lived in a house that had more locks than windows and more shadows than furniture.\n\nHe answered the door himself. Old soldier, still standing like one. But his eyes — his eyes had the look of a man who'd stopped sleeping months ago.\n\n*"I wondered when someone like you would come knocking,"* he said.\n\nHe didn't invite me in. He didn't need to. He handed me a manila envelope through the gap in the door.\n\n*"Edmund came to me because he found out what the shipments really contained. I told him to run. He didn't run fast enough."*\n\nInside the envelope: a photograph of the Pier 9 warehouse, timestamped three nights ago. Edmund Fontaine, alive. And standing beside him — a face I'd seen in Valeria's original photograph.\n\nThe man from Club Verde.\n\n**His name, the Colonel said, was Drake Santos.**`,
    advance: true,
  },
  {
    triggers: ['envelope', 'offer', 'bribe', 'walk away', 'money', 'deal'],
    text: `I looked at the envelope. Looked back at the man with the still eyes.\n\nIn my line of work, envelopes like that are either salvation or a trap. Usually both.\n\n*"How much?"* I asked.\n\nHe smiled. *"Enough to disappear comfortably."*\n\nI took the envelope. Opened it. Fifty crisp bills. And underneath them — a photograph of *my* apartment building. My name on the mailbox. Circled in red ink.\n\nNot an offer. A warning dressed as one.\n\n*"Edmund Fontaine learned what happens to people who ask questions,"* the man said softly. *"You strike me as smarter than him."*\n\n**Someone is running something very big through this city. And now they know your name.**`,
    advance: true,
  },
  {
    triggers: ['santos', 'drake', 'villain', 'who is', 'enemy', 'boss', 'criminal'],
    text: `Drake Santos. The name opened doors — the wrong kind.\n\nI ran it through every contact I had. Took two hours and a bottle of rye whiskey.\n\nSantos wasn't local. Santos was an intermediary — representing something larger. An organisation moving contraband through Pier 9 with Fontaine's import business as a front. When Fontaine discovered what was in the crates and tried to go to the authorities, they took him.\n\nBut here's the thing that kept gnawing at me:\n\nWhy was Valeria Fontaine so *calm* when she hired me?\n\nA wife whose husband has been taken doesn't sit like that. Doesn't hand over a cheque that cleanly.\n\nUnless she already knew.\n\nUnless she was the one who told them about the ledger in the first place.\n\n**The case just turned itself inside out.**`,
    advance: true,
  },
];

const ACT_3_RESPONSES = [
  {
    triggers: ['valeria', 'betray', 'told', 'knew', 'traitor', 'wife'],
    text: `I went back to Valeria Fontaine.\n\nShe answered the door in silk and surprise — one of those was real.\n\n*"You knew where he was,"* I said. *"You knew the whole time."*\n\nShe didn't deny it. That was something, at least.\n\n*"Edmund was going to destroy everything we'd built,"* she said. Her voice had lost the silk. Just gravel now. *"Thirty years of building something in this city. He wanted to hand it all to the police over a moral objection."*\n\n*"Where is he, Valeria?"*\n\nA long silence. The rain hadn't stopped. It never really stops in this city.\n\n*"He's alive,"* she said finally. *"They were going to let him go — if you stopped."*\n\n**You have a choice, detective. The law, or the man.**`,
    advance: true,
  },
  {
    triggers: ['police', 'law', 'arrest', 'report', 'authorities', 'detective'],
    text: `I called Detective Hannigan. Old friend. Honest cop — the rarest kind.\n\nHe listened without interrupting, which is how you know someone takes you seriously.\n\nTwo hours later, the Santos operation at Pier 9 was surrounded. Valeria Fontaine sat in the back of a police car, still composed, still not quite defeated.\n\nEdmund Fontaine was found in a boathouse two miles up the coast. Cold, frightened, hungry — but breathing.\n\nHe shook my hand when they brought him out. Didn't say anything. Didn't need to.\n\n*Sometimes the right thing and the legal thing point in the same direction. Don't get used to it.*\n\n**CASE CLOSED. The city goes on. The rain goes on. So do you.**\n\n🏆 *Ending: The Straight Path* — Justice served, but at the cost of a family.`,
    advance: false,
    ending: true,
  },
  {
    triggers: ['save', 'rescue', 'find him', 'get edmund', 'man', 'husband'],
    text: `I made Valeria a deal she couldn't refuse: the ledger, Santos's name, and everything I had — handed to her lawyer, sealed, with instructions to open it if anything happened to Edmund or me.\n\nMutual assured destruction. The oldest kind of insurance.\n\nShe made a phone call. Twenty minutes later, Edmund Fontaine walked through the door of his own house looking like a man who'd aged a decade in three days.\n\nSantos left the city that night. Valeria's organisation quietly dissolved itself. The cops found the warehouse empty a week later — chalk it up to rumour.\n\nNothing was clean. Nothing was just. But a man went home to his wife, even if he'd never trust her again.\n\n*In this city, that passes for a happy ending.*\n\n**CASE CLOSED.**\n\n🥃 *Ending: The Compromise* — Edmund lives. The truth stays buried. You sleep... eventually.`,
    advance: false,
    ending: true,
  },
  {
    triggers: ['confront', 'santos', 'face', 'go back', 'club verde', 'alone'],
    text: `I went back to Club Verde alone. Stupid? Maybe. But I was tired of being warned.\n\nSantos was still in his booth. He looked at me the way a cat looks at a mouse that's walked back into the room.\n\n*"Mr. Marlowe. You have extraordinary persistence."*\n\n*"Where is Edmund Fontaine?"*\n\nA smile. *"Beyond your reach."*\n\nI put the ledger on the table between us. Every number, every initial, every red-ink word. And beside it — a business card. Hannigan's card, with a note on the back: *"Copy sealed with my lawyer. Opens in 48hrs unless I call."*\n\nThe smile faded.\n\nSantos released Fontaine that night. The organisation scattered to the winds. Valeria was untouchable — but ruined socially, which in her world is worse.\n\n*The city never really gets clean. But sometimes you can make it scrub a little harder.*\n\n**CASE CLOSED.**\n\n🕵️ *Ending: The Bluff* — Nobody gets everything. But Marlowe gets his man.`,
    advance: false,
    ending: true,
  },
];

const DEFAULT_RESPONSES = [
  `The rain keeps falling. A detective without a lead is just a man getting wet.\n\nTry mentioning a **suspect**, a **location**, or what you want to **do** next.`,
  `I've been in this business long enough to know that silence is never empty. But I need something to work with.\n\nWhere do you want to go? What are you looking for?`,
  `*The cigarette burns down to ash.*\n\nEvery case has a thread. Pull on something — a name, a place, a question.`,
  `In my experience, when you don't know what to do next, you go back to the beginning.\n\nWhat do you know? What do you *think* you know?`,
];

function getAct(state) {
  return state.act || 1;
}

function getResponsePool(act) {
  if (act === 1) return ACT_1_RESPONSES;
  if (act === 2) return ACT_2_RESPONSES;
  return ACT_3_RESPONSES;
}

/**
 * Engine B: Match user input to story node
 */
function getStoryResponse(socketId, userText) {
  if (!STORY_STATE[socketId]) {
    STORY_STATE[socketId] = {
      act: 1,
      seen: new Set(),
      evidenceBoard: { suspects: [], locations: [], weapons: [], clues: [], actions: [] },
      atmosphere: { danger: 20, suspicion: 30, confidence: 40 },
    };
  }

  const state = STORY_STATE[socketId];
  const lower = userText.toLowerCase();
  const pool = getResponsePool(state.act);

  // Find matching response node
  let matched = null;
  let bestScore = 0;

  for (const node of pool) {
    const score = node.triggers.filter(t => lower.includes(t)).length;
    if (score > bestScore && !state.seen.has(node.triggers[0])) {
      bestScore = score;
      matched = node;
    }
  }

  // Fallback: try other acts if no match
  if (!matched || bestScore === 0) {
    for (const pool2 of [ACT_1_RESPONSES, ACT_2_RESPONSES, ACT_3_RESPONSES]) {
      for (const node of pool2) {
        const score = node.triggers.filter(t => lower.includes(t)).length;
        if (score > bestScore && !state.seen.has(node.triggers[0])) {
          bestScore = score;
          matched = node;
        }
      }
    }
  }

  if (!matched || bestScore === 0) {
    const idx = Math.floor(Math.random() * DEFAULT_RESPONSES.length);
    return {
      text: DEFAULT_RESPONSES[idx],
      advance: false,
      ending: false,
      atmosphere: state.atmosphere,
      act: state.act,
    };
  }

  // Mark as seen
  state.seen.add(matched.triggers[0]);

  // Advance act
  if (matched.advance && state.act < 3) {
    const unseenInAct = getResponsePool(state.act).filter(n => !state.seen.has(n.triggers[0]));
    if (unseenInAct.length <= 1) {
      state.act = Math.min(3, state.act + 1);
    }
  }

  return {
    text: matched.text,
    advance: matched.advance,
    ending: matched.ending || false,
    atmosphere: state.atmosphere,
    act: state.act,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// ENGINE C: ATMOSPHERE SCORER
// Live danger / suspicion / confidence tracking shaped by NLP analysis
// ─────────────────────────────────────────────────────────────────────────────

function scoreAtmosphere(socketId, text) {
  if (!STORY_STATE[socketId]) return { danger: 20, suspicion: 30, confidence: 40, tension: 25, mystery: 50 };

  const state = STORY_STATE[socketId];
  const lower = text.toLowerCase();
  const tokens = tokenizer.tokenize(lower);

  const scores = state.atmosphere;

  for (const token of tokens) {
    const stemmed = stemmer.stem(token);

    if (ATMOSPHERE_WORDS.danger.some(w => stemmer.stem(w) === stemmed || lower.includes(w))) {
      scores.danger = Math.min(100, scores.danger + 8);
    }
    if (ATMOSPHERE_WORDS.suspicion.some(w => stemmer.stem(w) === stemmed || lower.includes(w))) {
      scores.suspicion = Math.min(100, scores.suspicion + 6);
    }
    if (ATMOSPHERE_WORDS.confidence.some(w => stemmer.stem(w) === stemmed || lower.includes(w))) {
      scores.confidence = Math.min(100, scores.confidence + 7);
    }
  }

  // Natural decay
  scores.danger = Math.max(5, scores.danger - 2);
  scores.suspicion = Math.max(5, scores.suspicion - 1);
  scores.confidence = Math.max(5, scores.confidence - 1);

  // Derived
  scores.tension = Math.round((scores.danger * 0.6 + scores.suspicion * 0.4));
  scores.mystery = Math.round(100 - scores.confidence * 0.5 + scores.suspicion * 0.2);
  scores.mystery = Math.min(100, Math.max(0, scores.mystery));

  state.atmosphere = scores;
  return { ...scores };
}

// ─────────────────────────────────────────────────────────────────────────────
// LIGHTHOUSE FUNCTION — Terminal logging
// ─────────────────────────────────────────────────────────────────────────────

function lighthouse(socketId, userInput, evidence, atmosphere, act) {
  const ts = new Date().toLocaleTimeString();
  console.log('\n╔══════════════════════════════════════════════════════');
  console.log(`║  🔦 MARLOWE LIGHTHOUSE LOG  [${ts}]`);
  console.log('╠══════════════════════════════════════════════════════');
  console.log(`║  Socket  : ${socketId.substring(0, 12)}...`);
  console.log(`║  Act     : ${act}`);
  console.log(`║  Input   : "${userInput.substring(0, 60)}"`);
  console.log('║  ── Evidence Extracted ──');
  for (const [cat, items] of Object.entries(evidence)) {
    if (items.length) console.log(`║    ${cat.padEnd(12)}: ${items.join(', ')}`);
  }
  console.log('║  ── Atmosphere Scores ──');
  console.log(`║    Danger    : ${atmosphere.danger}%`);
  console.log(`║    Suspicion : ${atmosphere.suspicion}%`);
  console.log(`║    Confidence: ${atmosphere.confidence}%`);
  console.log(`║    Tension   : ${atmosphere.tension}%`);
  console.log(`║    Mystery   : ${atmosphere.mystery}%`);
  console.log('╚══════════════════════════════════════════════════════');
}

// ─────────────────────────────────────────────────────────────────────────────
// SOCKET.IO — Real-time communication
// ─────────────────────────────────────────────────────────────────────────────

const SCAM_TEMPLATES = [
  {
    id: 'opening',
    label: 'Start the Case',
    text: 'Who are you Marlowe? Tell me about this case.',
  },
  {
    id: 'valeria',
    label: 'Ask About Valeria',
    text: 'Tell me about Valeria. What do you know about the woman who hired you?',
  },
  {
    id: 'pier',
    label: 'Go to the Docks',
    text: 'I want to go to the pier and the docks. Investigate the warehouse.',
  },
  {
    id: 'colonel',
    label: 'Find the Colonel',
    text: 'Let\'s find Colonel Ashworth. He knows something about the ledger.',
  },
  {
    id: 'confront',
    label: 'Confront Santos',
    text: 'I want to confront Santos at Club Verde. Go in alone.',
  },
];

io.on('connection', (socket) => {
  console.log(`\n🕵️  New detective connected: ${socket.id}`);

  // Send available prompt templates
  socket.emit('templates', SCAM_TEMPLATES);

  // Initial scene-setting message
  setTimeout(() => {
    socket.emit('story', {
      text: `*The year is 1947. Los Angeles. It hasn't stopped raining in four days.*\n\nYou step into a dim office. The nameplate on the frosted glass reads:\n\n**PHILIP MARLOWE — Private Investigator**\n\nA manila folder sits on the desk. Inside: a photograph, a ledger page, and a matchbook from a place called *Club Verde*.\n\nThe phone is ringing.\n\n**Type anything to begin. Or use the Case Files on the right to jump straight in.**`,
      act: 1,
      atmosphere: { danger: 10, suspicion: 20, confidence: 30, tension: 15, mystery: 70 },
      evidence: { suspects: [], locations: [], weapons: [], clues: [], actions: [] },
      ending: false,
    });
  }, 500);

  socket.on('message', (userInput) => {
    if (!userInput || typeof userInput !== 'string') return;

    const trimmed = userInput.trim().substring(0, 500);

    // Engine A
    const evidence = extractEvidence(trimmed);

    // Engine C
    const atmosphere = scoreAtmosphere(socket.id, trimmed);

    // Engine B
    const response = getStoryResponse(socket.id, trimmed);

    // Update evidence board in state
    const state = STORY_STATE[socket.id];
    if (state) {
      for (const [cat, items] of Object.entries(evidence)) {
        for (const item of items) {
          if (!state.evidenceBoard[cat].includes(item)) {
            state.evidenceBoard[cat].push(item);
          }
        }
      }
    }

    // Lighthouse log
    lighthouse(socket.id, trimmed, evidence, atmosphere, response.act);

    socket.emit('story', {
      text: response.text,
      act: response.act,
      atmosphere,
      evidence: state ? state.evidenceBoard : evidence,
      ending: response.ending,
    });
  });

  socket.on('reset', () => {
    delete STORY_STATE[socket.id];
    socket.emit('story', {
      text: `*The office is empty again. Rain on the window. A fresh case. A fresh start.*\n\n**Type anything to begin.**`,
      act: 1,
      atmosphere: { danger: 10, suspicion: 20, confidence: 30, tension: 15, mystery: 70 },
      evidence: { suspects: [], locations: [], weapons: [], clues: [], actions: [] },
      ending: false,
    });
    console.log(`🔄  Case reset for ${socket.id}`);
  });

  socket.on('disconnect', () => {
    delete STORY_STATE[socket.id];
    console.log(`👋  Detective disconnected: ${socket.id}`);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// START
// ─────────────────────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════╗
║                                                   ║
║   🕵️  MARLOWE: CASE FILES                         ║
║   Noir Detective Interactive Story Engine         ║
║                                                   ║
║   Running at: http://localhost:${PORT}              ║
║                                                   ║
║   Three Engines Active:                           ║
║     A — Evidence Extractor  (NLP)                 ║
║     B — Story State Machine (Branching)           ║
║     C — Atmosphere Scorer   (Real-time)           ║
║                                                   ║
╚═══════════════════════════════════════════════════╝
  `);
});
