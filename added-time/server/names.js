/* Added Time — nicknames. Strips what can't be shown and turns away offensive ones.
   Checked on the server, so a changed phone can't get round it.
   Two lists: ROOTS are caught anywhere in the name (after undoing l33t spelling and dropping spaces and dots),
   WORDS only as a whole word, so Scunthorpe, Dickie, Cockburn and Hancock still get through. */
'use strict';

const ROOTS = [
  'fuck', 'fuk', 'fck', 'fvck', 'phuck', 'phuk', 'cvnt', 'shit', 'cunt', 'kunt', 'twat', 'wank', 'bollock', 'bellend', 'nigg', 'nigga', 'niga', 'faggot', 'fagot',
  'retard', 'spastic', 'tranny', 'chink', 'gook', 'kike', 'wetback', 'beaner', 'raghead', 'towelhead', 'golliwog', 'gollywog',
  'paedo', 'nonce', 'molest', 'hitler', 'nazi', 'jihad', 'whore', 'slut',
  'pussy', 'penis', 'vagina', 'dildo', 'blowjob', 'handjob', 'cumshot', 'jizz', 'porn', 'bukkake', 'gangbang', 'motherf', 'asshole', 'arsehole',
  'bitch', 'bastard', 'dickhead', 'knobhead', 'nobhead', 'shithead', 'minge', 'clunge', 'siegheil', 'genocide', 'holocaust'
];
// real words and places that happen to contain one of the roots
const SAFE = ['scunthorpe', 'penistone', 'swank', 'niggle', 'snigger', 'fukuoka', 'shiitake', 'shitake', 'cunthorpe',
  'internazionale', 'makushita', 'shitate', 'ashitori', 'oshitaoshi', 'rummenigge', 'flanigan'];   // these last from the answer lists (sumo, football)
const WORDS = ['fag', 'fags', 'cum', 'coon', 'coons', 'spic', 'spics', 'dyke', 'dykes', 'homo', 'homos', 'dick', 'cock', 'knob', 'tits', 'tit', 'arse', 'ass',
  'gay', 'jap', 'japs', 'paki', 'pakis', 'wog', 'wogs', 'yid', 'yids', 'spaz', 'spazz', 'mong', 'nob', 'piss', 'crap', 'prick', 'sex', 'anal', 'anus', 'hoe', 'hoes', 'skank', 'thot', 'nig', 'kkk',
  'rape', 'rapes', 'raped', 'raper', 'rapist', 'pedo', 'pedos', 'isis', 'heil', 'sieg'];

// the same rules for typed answers, which everyone at the table sees when they're wrong: only the hard words,
// so a real name with "Dick" or "Cock" in it (Dick Advocaat, Cockburn) still shows
const HARD = ['fag', 'fags', 'coon', 'coons', 'spic', 'spics', 'dyke', 'dykes', 'paki', 'pakis', 'wog', 'wogs', 'yid', 'yids', 'spaz', 'spazz',
  'nig', 'kkk', 'rape', 'rapes', 'raped', 'raper', 'rapist', 'pedo', 'pedos', 'heil', 'sieg', 'cum', 'tits', 'thot', 'skank', 'jap', 'japs', 'mong'];

// letters from other alphabets that look like ours (a Cyrillic а passes for an a), so they can't be used to slip past
const LOOKALIKE = { 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x', 'і': 'i', 'ї': 'i', 'ј': 'j', 'ѕ': 's', 'к': 'k', 'м': 'm', 'т': 't',
  'в': 'b', 'н': 'h', 'ԁ': 'd', 'ɡ': 'g', 'ο': 'o', 'α': 'a', 'ε': 'e', 'ι': 'i', 'κ': 'k', 'ν': 'v', 'ρ': 'p', 'τ': 't', 'υ': 'u', 'χ': 'x', 'ϲ': 'c', 'ս': 'u', 'ց': 'g' };
const LEET = { '0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '8': 'b', '9': 'g', '6': 'g', '+': 't', '(': 'c', '*': 'u', '¢': 'c', '€': 'e', '£': 'l' };

function fold(s) {
  return String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/./gu, ch => LOOKALIKE[ch] || LEET[ch] || ch);
}

const HIDDEN = /[\u0000-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0]/g;

/* A name to show, or '' if there's nothing usable. */
function clean(n) {
  return String(n == null ? '' : n).normalize('NFKC')
    .replace(HIDDEN, '').replace(/[<>&"`\\]/g, '')   // no control, invisible or direction characters
    .replace(/\s+/g, ' ').trim().slice(0, 16).trim();
}

/* A typed answer: the same, up to 80 characters (it's only ever shown as text). */
function cleanText(t) {
  return String(t == null ? '' : t).normalize('NFKC').replace(HIDDEN, '').replace(/\s+/g, ' ').trim().slice(0, 80);
}

// each root with doubled letters said once, for names like 'fuuuck' (only when that still leaves four letters, so 'nigg' doesn't catch Nigel)
const ONCE = {}; for (const w of ROOTS) { const o = w.replace(/(.)\1+/g, '$1'); ONCE[w] = o.length >= 4 ? o : w; }

/* true if the name should be turned away (hard: only the hard words, for typed answers) */
function rude(n, hard) {
  // a Cyrillic у can stand for a y or a u: try both
  return check(fold(n), hard) || (/[\u0443\u04af]/.test(String(n)) && check(fold(String(n).replace(/[\u0443\u04af]/g, 'u')), hard));
}
function check(f, hard) {
  let squashed = f.replace(/[^a-z]/g, '');
  for (const w of SAFE) squashed = squashed.split(w).join('');
  const unrepeated = squashed.replace(/(.)\1+/g, '$1');            // fuuuck -> fuck
  if (ROOTS.some(w => squashed.includes(w) || unrepeated.includes(ONCE[w]))) return true;
  const words = f.split(/[^a-z]+/).filter(Boolean);
  const list = hard ? HARD : WORDS;
  if (list.includes(squashed) || words.some(w => list.includes(w) || list.includes(w.replace(/(.)\1+/g, '$1')))) return true;
  return false;
}
const rudeText = t => rude(t, true);

module.exports = { clean, cleanText, rude, rudeText, fold };
