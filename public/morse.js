const MORSE_CODE = {
  'A': '.-', 'B': '-...', 'C': '-.-.', 'D': '-..', 'E': '.',
  'F': '..-.', 'G': '--.', 'H': '....', 'I': '..', 'J': '.---',
  'K': '-.-', 'L': '.-..', 'M': '--', 'N': '-.', 'O': '---',
  'P': '.--.', 'Q': '--.-', 'R': '.-.', 'S': '...', 'T': '-',
  'U': '..-', 'V': '...-', 'W': '.--', 'X': '-..-', 'Y': '-.--',
  'Z': '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  ' ': '/'
};

const REVERSE_MORSE_CODE = Object.entries(MORSE_CODE).reduce((acc, [char, code]) => {
  acc[code] = char;
  return acc;
}, {});

const DOT_DURATION = 80;
const DASH_DURATION = DOT_DURATION * 3;
const SYMBOL_GAP = DOT_DURATION;
const LETTER_GAP = DOT_DURATION * 3;
const WORD_GAP = DOT_DURATION * 7;
const FREQUENCY = 600;

let audioContext = null;
let activeTimeouts = [];
let activeOscillator = null;
let activeGainNode = null;

function ensureAudioContext() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioContext.state === 'suspended') {
    audioContext.resume();
  }
  return audioContext;
}

function cleanupTimeouts() {
  activeTimeouts.forEach(id => clearTimeout(id));
  activeTimeouts = [];
}

function addTimeout(callback, delay) {
  const id = setTimeout(callback, delay);
  activeTimeouts.push(id);
  return id;
}

function textToMorse(text) {
  return text
    .toUpperCase()
    .split('')
    .map(char => MORSE_CODE[char] || '')
    .filter(code => code !== '')
    .join(' ');
}

function morseToText(morseCode) {
  if (!morseCode || !morseCode.trim()) return '';
  
  let normalized = morseCode.trim();
  normalized = normalized.replace(/\s*\/\s*/g, ' / ');
  normalized = normalized.replace(/\s+/g, ' ');
  
  return normalized
    .split(' ')
    .map(code => {
      if (code === '/') return ' ';
      return REVERSE_MORSE_CODE[code] || '?';
    })
    .join('');
}

function playTone(duration, startTime) {
  const ctx = ensureAudioContext();
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();
  
  oscillator.type = 'sine';
  oscillator.frequency.value = FREQUENCY;
  
  gainNode.gain.setValueAtTime(0.3, startTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + duration / 1000 - 0.02);
  
  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);
  
  oscillator.start(startTime);
  oscillator.stop(startTime + duration / 1000);
}

function flashLight(duration, startTime) {
  const light = document.getElementById('morse-light');
  if (!light) return;
  
  addTimeout(() => {
    light.classList.add('on');
    
    addTimeout(() => {
      light.classList.remove('on');
    }, duration);
  }, startTime);
}

function playMorseCode(text, onComplete = null) {
  cleanupTimeouts();
  
  const morseCode = textToMorse(text);
  const morseTextDisplay = document.getElementById('morse-text');
  
  if (morseTextDisplay) {
    morseTextDisplay.innerHTML = `<span>${morseCode}</span>`;
  }
  
  let currentTime = 0;
  const timings = [];
  
  for (let i = 0; i < morseCode.length; i++) {
    const char = morseCode[i];
    
    if (char === '.') {
      timings.push({ type: 'on', duration: DOT_DURATION, start: currentTime });
      currentTime += DOT_DURATION;
      if (i < morseCode.length - 1 && morseCode[i + 1] !== ' ' && morseCode[i + 1] !== '/') {
        timings.push({ type: 'gap', duration: SYMBOL_GAP, start: currentTime });
        currentTime += SYMBOL_GAP;
      }
    } else if (char === '-') {
      timings.push({ type: 'on', duration: DASH_DURATION, start: currentTime });
      currentTime += DASH_DURATION;
      if (i < morseCode.length - 1 && morseCode[i + 1] !== ' ' && morseCode[i + 1] !== '/') {
        timings.push({ type: 'gap', duration: SYMBOL_GAP, start: currentTime });
        currentTime += SYMBOL_GAP;
      }
    } else if (char === ' ') {
      if (morseCode[i + 1] !== '/') {
        timings.push({ type: 'gap', duration: LETTER_GAP, start: currentTime });
        currentTime += LETTER_GAP;
      }
    } else if (char === '/') {
      timings.push({ type: 'gap', duration: WORD_GAP, start: currentTime });
      currentTime += WORD_GAP;
    }
  }
  
  const ctx = ensureAudioContext();
  const baseTime = ctx.currentTime + 0.1;
  
  timings.forEach(timing => {
    if (timing.type === 'on') {
      playTone(timing.duration, baseTime + timing.start / 1000);
      flashLight(timing.duration, timing.start + 100);
    }
  });
  
  if (onComplete) {
    addTimeout(onComplete, currentTime + 300);
  }
  
  return currentTime + 300;
}

function stopMorseCode() {
  cleanupTimeouts();
  
  const light = document.getElementById('morse-light');
  if (light) {
    light.classList.remove('on');
  }
  
  const morseTextDisplay = document.getElementById('morse-text');
  if (morseTextDisplay) {
    morseTextDisplay.innerHTML = '<span class="placeholder">准备开始...</span>';
  }
}

function playSingleSymbol(symbol) {
  const ctx = ensureAudioContext();
  const duration = symbol === '.' ? DOT_DURATION : DASH_DURATION;
  const now = ctx.currentTime;
  
  playTone(duration, now);
  flashLight(duration, 0);
  
  return duration;
}

function startTone() {
  const ctx = ensureAudioContext();
  if (activeOscillator) return;
  
  activeOscillator = ctx.createOscillator();
  activeGainNode = ctx.createGain();
  
  activeOscillator.type = 'sine';
  activeOscillator.frequency.value = FREQUENCY;
  
  activeGainNode.gain.setValueAtTime(0.3, ctx.currentTime);
  
  activeOscillator.connect(activeGainNode);
  activeGainNode.connect(ctx.destination);
  
  activeOscillator.start(ctx.currentTime);
}

function stopTone() {
  if (activeOscillator && activeGainNode) {
    const ctx = ensureAudioContext();
    const now = ctx.currentTime;
    activeGainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.02);
    try {
      activeOscillator.stop(now + 0.02);
    } catch(e) {}
    setTimeout(() => {
      activeOscillator = null;
      activeGainNode = null;
    }, 50);
  }
}
