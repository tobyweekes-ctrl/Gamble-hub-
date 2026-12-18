/* Added Time — nicknames. Strips what can't be shown and turns away offensive ones.
   Checked on the server, so a changed phone can't get round it.
   Two lists: ROOTS are caught anywhere in the name (after undoing l33t spelling and dropping spaces and dots),
   WORDS only as a whole word, so Scunthorpe, Dickie, Cockburn and Hancock still get through. */
'use strict';

const ROOTS = [
  'fuck', 'fuk', 'fck', 'shit', 'cunt', 'kunt', 'twat', 'wank', 'bollock', 'bellend', 'nigg', 'nigga', 'niga', 'faggot', 'fagot',
  'retard', 'spastic', 'tranny', 'chink', 'gook', 'kike', 'wetback', 'beaner', 'raghead', 'towelhead', 'golliwog', 'gollywog',
  'paedo', 'nonce', 'molest', 'hitler', 'nazi', 'jihad', 'whore', 'slut',
  'pussy', 'penis', 'vagina', 'dildo', 'blowjob', 'handjob', 'cumshot', 'jizz', 'porn', 'bukkake', 'gangbang', 'motherf', 'asshole', 'arsehole',
  'bitch', 'bastard', 'dickhead', 'knobhead', 'nobhead', 'shithead', 'minge', 'clunge', 'siegheil', 'genocide', 'holocaust'
];
// real words and places that happen to contain one of the roots
const SAFE = ['scunthorpe', 'penistone', 'swank', 'niggle', 'snigger', 'fukuoka', 'shiitake', 'shitake', 'cunthorpe'];
const WORDS = ['fag', 'fags', 'cum', 'coon', 'coons', 'spic', 'spics', 'dyke', 'dykes', 'homo', 'homos', 'dick', 'cock', 'knob', 'tits', 'tit', 'arse', 'ass',
  'gay', 'jap', 'japs', 'paki', 'pakis', 'wog', 'wogs', 'yid', 'yids', 'spaz', 'spazz', 'mong', 'nob', 'piss', 'crap', 'prick', 'sex', 'anal', 'anus', 'hoe', 'hoes', 'skank', 'thot', 'nig', 'kkk',
  'rape', 'rapes', 'raped', 'raper', 'rapist', 'pedo', 'pedos', 'isis', 'heil', 'sieg'];

const LEET = { '0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '8': 'b', '9': 'g', '6': 'g', '+': 't', '(': 'c', '*': 'u', '¢': 'c', '€': 'e', '£': 'l' };

function fold(s) {
  return String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/./g, ch => LEET[ch] || ch);
}

/* A name to show, or '' if there's nothing usable. */
function clean(n) {
  return String(n == null ? '' : n).normalize('NFKC')
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff<>&"`\\]/g, '')   // no control, invisible or direction characters
    .replace(/\s+/g, ' ').trim().slice(0, 16).trim();
}

// each root with doubled letters said once, for names like 'fuuuck' (only when that still leaves four letters, so 'nigg' doesn't catch Nigel)
const ONCE = {}; for (const w of ROOTS) { const o = w.replace(/(.)\1+/g, '$1'); ONCE[w] = o.length >= 4 ? o : w; }

/* true if the name should be turned away */
function rude(n) {
  const f = fold(n);
  let squashed = f.replace(/[^a-z]/g, '');
  for (const w of SAFE) squashed = squashed.split(w).join('');
  const unrepeated = squashed.replace(/(.)\1+/g, '$1');            // fuuuck -> fuck
  if (ROOTS.some(w => squashed.includes(w) || unrepeated.includes(ONCE[w]))) return true;
  const words = f.split(/[^a-z]+/).filter(Boolean);
  if (WORDS.includes(squashed) || words.some(w => WORDS.includes(w) || WORDS.includes(w.replace(/(.)\1+/g, '$1')))) return true;
  return false;
}

module.exports = { clean, rude, fold };
