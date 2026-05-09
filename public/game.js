const GAME_DURATION = 120;
const POINTS_PER_CORRECT = 10;
const BONUS_POINTS = 50;
const BONUS_STREAK = 3;
const MORSE_THRESHOLD = 250;
const CHAR_GAP_TIMEOUT = 600;
const WORD_GAP_TIMEOUT = 1200;

let gameState = {
  isPlaying: false,
  playerName: '',
  score: 0,
  wordsCorrect: 0,
  currentStreak: 0,
  maxStreak: 0,
  timeRemaining: GAME_DURATION,
  currentWord: '',
  usedWords: [],
  isPlayingMorse: false,
  timerInterval: null
};

let encodeState = {
  isActive: false,
  currentWord: '',
  currentMorse: '',
  currentLetter: '',
  score: 0,
  completed: 0,
  usedWords: [],
  pressStartTime: 0,
  charGapTimer: null,
  wordGapTimer: null,
  isPressed: false
};

let practiceState = {
  targetChar: '',
  targetCode: '',
  userCode: '',
  correct: 0,
  wrong: 0,
  streak: 0,
  hintRevealed: false,
  pressStartTime: 0,
  isPressed: false
};

let chatState = {
  ws: null,
  roomId: '',
  role: '',
  playerName: '',
  partnerName: '',
  isConnected: false,
  pendingMorse: null
};

const screens = {
  start: document.getElementById('start-screen'),
  decode: document.getElementById('decode-screen'),
  encode: document.getElementById('encode-screen'),
  learn: document.getElementById('learn-screen'),
  chat: document.getElementById('chat-screen'),
  end: document.getElementById('end-screen')
};

const els = {
  scoresList: document.getElementById('scores-list'),
  playerNameDecode: document.getElementById('player-name-decode'),
  startDecodeBtn: document.getElementById('start-decode-btn'),
  score: document.getElementById('score'),
  correct: document.getElementById('correct'),
  streak: document.getElementById('streak'),
  timer: document.getElementById('timer'),
  answerInput: document.getElementById('answer-input'),
  submitBtn: document.getElementById('submit-btn'),
  playBtn: document.getElementById('play-btn'),
  nextBtn: document.getElementById('next-btn'),
  feedback: document.getElementById('feedback'),
  finalScore: document.getElementById('final-score'),
  finalCorrect: document.getElementById('final-correct'),
  finalStreak: document.getElementById('final-streak'),
  saveStatus: document.getElementById('save-status'),
  playAgainBtn: document.getElementById('play-again-btn'),
  backHomeBtn: document.getElementById('back-home-btn'),
  encodeTargetWord: document.getElementById('encode-target-word'),
  encodeTargetMorse: document.getElementById('encode-target-morse'),
  morseBtn: document.getElementById('morse-btn'),
  encodeMorseOutput: document.getElementById('encode-morse-output'),
  encodeDecodedOutput: document.getElementById('encode-decoded-output'),
  encodeSpaceBtn: document.getElementById('encode-space-btn'),
  encodeLetterBtn: document.getElementById('encode-letter-btn'),
  encodeClearBtn: document.getElementById('encode-clear-btn'),
  encodeCheckBtn: document.getElementById('encode-check-btn'),
  encodeScore: document.getElementById('encode-score'),
  encodeCompleted: document.getElementById('encode-completed'),
  startEncodeBtn: document.getElementById('start-encode-btn'),
  encodeFeedback: document.getElementById('encode-feedback'),
  alphabetGrid: document.getElementById('alphabet-grid'),
  tabBtns: document.querySelectorAll('.tab-btn'),
  practiceTarget: document.getElementById('practice-target'),
  practiceHint: document.getElementById('practice-hint'),
  practiceBtn: document.getElementById('practice-btn'),
  practiceOutput: document.getElementById('practice-output'),
  practiceCheckBtn: document.getElementById('practice-check-btn'),
  practiceNextBtn: document.getElementById('practice-next-btn'),
  practiceClearBtn: document.getElementById('practice-clear-btn'),
  practiceCorrect: document.getElementById('practice-correct'),
  practiceWrong: document.getElementById('practice-wrong'),
  practiceStreak: document.getElementById('practice-streak'),
  practiceFeedback: document.getElementById('practice-feedback'),
  chatBackBtn: document.getElementById('chat-back-btn'),
  roomInfo: document.getElementById('room-info'),
  roomIdDisplay: document.getElementById('room-id-display'),
  roleDisplay: document.getElementById('role-display'),
  partnerDisplay: document.getElementById('partner-display'),
  chatJoinSection: document.getElementById('chat-join-section'),
  encoderName: document.getElementById('encoder-name'),
  createRoomBtn: document.getElementById('create-room-btn'),
  decoderName: document.getElementById('decoder-name'),
  roomIdInput: document.getElementById('room-id-input'),
  joinRoomBtn: document.getElementById('join-room-btn'),
  chatWaiting: document.getElementById('chat-waiting'),
  waitingRoomId: document.getElementById('waiting-room-id'),
  cancelRoomBtn: document.getElementById('cancel-room-btn'),
  chatGame: document.getElementById('chat-game'),
  encoderPanel: document.getElementById('encoder-panel'),
  encoderTextInput: document.getElementById('encoder-text-input'),
  encoderMorsePreview: document.getElementById('encoder-morse-preview'),
  encoderPlayBtn: document.getElementById('encoder-play-btn'),
  encoderSendBtn: document.getElementById('encoder-send-btn'),
  encoderMessageList: document.getElementById('encoder-message-list'),
  decoderPanel: document.getElementById('decoder-panel'),
  chatMorseDisplay: document.getElementById('chat-morse-display'),
  decoderAnswerInput: document.getElementById('decoder-answer-input'),
  decoderSubmitBtn: document.getElementById('decoder-submit-btn'),
  decoderMessageList: document.getElementById('decoder-message-list'),
  chatError: document.getElementById('chat-error')
};

function showScreen(screenName) {
  Object.values(screens).forEach(screen => screen.classList.remove('active'));
  screens[screenName].classList.add('active');
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function normalizeInput(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s]/g, '')
    .trim();
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function showFeedbackEl(el, type, message, duration = 1500) {
  el.className = `feedback ${type}`;
  el.textContent = message;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), duration);
}

async function loadLeaderboard() {
  try {
    const response = await fetch('/api/scores');
    const result = await response.json();
    if (result.success && result.scores.length > 0) {
      els.scoresList.innerHTML = result.scores.map((score, i) => `
        <div class="score-item">
          <span class="rank">#${i + 1}</span>
          <span class="name">${escapeHtml(score.player_name)}</span>
          <span class="score">${score.score}</span>
        </div>
      `).join('');
    } else {
      els.scoresList.innerHTML = '<p class="loading">暂无记录</p>';
    }
  } catch (e) {
    els.scoresList.innerHTML = '<p class="loading">加载失败</p>';
  }
}

document.querySelectorAll('.mode-card').forEach(card => {
  card.addEventListener('click', () => {
    const mode = card.dataset.mode;
    if (mode === 'decode') initDecodeMode();
    if (mode === 'encode') initEncodeMode();
    if (mode === 'learn') initLearnMode();
    if (mode === 'chat') initChatMode();
  });
});

document.querySelectorAll('.back-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.target;
    cleanupAll();
    showScreen(target);
    loadLeaderboard();
  });
});

function cleanupAll() {
  stopTimer();
  stopMorseCode();
  cleanupEncodeState();
  cleanupPracticeState();
  cleanupChatState();
}

function updateTimerDisplay() {
  els.timer.textContent = formatTime(gameState.timeRemaining);
  const timerStat = document.querySelector('.stat.timer');
  if (timerStat) {
    if (gameState.timeRemaining <= 10) timerStat.classList.add('warning');
    else timerStat.classList.remove('warning');
  }
}

function updateStats() {
  els.score.textContent = gameState.score;
  els.correct.textContent = gameState.wordsCorrect;
  els.streak.textContent = gameState.currentStreak;
  updateTimerDisplay();
}

function setDecodeButtonsEnabled(enabled) {
  els.submitBtn.disabled = !enabled;
  els.playBtn.disabled = !enabled;
  els.nextBtn.disabled = !enabled;
  els.answerInput.disabled = !enabled;
  if (enabled) els.answerInput.focus();
}

function stopTimer() {
  if (gameState.timerInterval) {
    clearInterval(gameState.timerInterval);
    gameState.timerInterval = null;
  }
}

function initDecodeMode() {
  showScreen('decode');
}

els.startDecodeBtn.addEventListener('click', startDecodeGame);

function startDecodeGame() {
  stopTimer();
  stopMorseCode();
  
  const name = els.playerNameDecode.value.trim() || 'Player';
  gameState = {
    isPlaying: true,
    playerName: name,
    score: 0,
    wordsCorrect: 0,
    currentStreak: 0,
    maxStreak: 0,
    timeRemaining: GAME_DURATION,
    currentWord: '',
    usedWords: [],
    isPlayingMorse: false,
    timerInterval: null
  };
  
  updateStats();
  setDecodeButtonsEnabled(false);
  
  gameState.timerInterval = setInterval(() => {
    gameState.timeRemaining--;
    updateTimerDisplay();
    if (gameState.timeRemaining <= 0) endDecodeGame();
  }, 1000);
  
  nextDecodeWord();
}

function nextDecodeWord() {
  if (!gameState.isPlaying) return;
  gameState.currentWord = getUniqueRandomWord(gameState.usedWords);
  gameState.usedWords.push(gameState.currentWord);
  els.answerInput.value = '';
  setDecodeButtonsEnabled(false);
  gameState.isPlayingMorse = true;
  playMorseCode(gameState.currentWord, () => {
    gameState.isPlayingMorse = false;
    setDecodeButtonsEnabled(true);
  });
}

els.playBtn.addEventListener('click', () => {
  if (gameState.isPlayingMorse || !gameState.currentWord) return;
  setDecodeButtonsEnabled(false);
  gameState.isPlayingMorse = true;
  playMorseCode(gameState.currentWord, () => {
    gameState.isPlayingMorse = false;
    setDecodeButtonsEnabled(true);
  });
});

els.submitBtn.addEventListener('click', checkDecodeAnswer);
els.nextBtn.addEventListener('click', () => {
  if (!gameState.isPlaying) return;
  gameState.currentStreak = 0;
  showFeedbackEl(els.feedback, 'wrong', `跳过: ${gameState.currentWord}`);
  updateStats();
  setTimeout(() => { if (gameState.isPlaying) nextDecodeWord(); }, 1500);
});

els.answerInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter' && !els.submitBtn.disabled) checkDecodeAnswer();
});

function checkDecodeAnswer() {
  const userAnswer = normalizeInput(els.answerInput.value);
  const correctAnswer = normalizeInput(gameState.currentWord);
  if (!userAnswer) return;
  
  if (userAnswer === correctAnswer) {
    gameState.wordsCorrect++;
    gameState.currentStreak++;
    gameState.score += POINTS_PER_CORRECT;
    if (gameState.currentStreak > gameState.maxStreak) gameState.maxStreak = gameState.currentStreak;
    
    let type = 'correct', text = `正确! +${POINTS_PER_CORRECT}`;
    if (gameState.currentStreak > 0 && gameState.currentStreak % BONUS_STREAK === 0) {
      gameState.score += BONUS_POINTS;
      type = 'bonus';
      text = `连击 ${BONUS_STREAK}! +${BONUS_POINTS} 奖励!`;
    }
    showFeedbackEl(els.feedback, type, text);
  } else {
    gameState.currentStreak = 0;
    showFeedbackEl(els.feedback, 'wrong', `错误! 答案: ${gameState.currentWord}`);
  }
  
  updateStats();
  setTimeout(() => { if (gameState.isPlaying) nextDecodeWord(); }, 1500);
}

async function endDecodeGame() {
  gameState.isPlaying = false;
  stopTimer();
  stopMorseCode();
  setDecodeButtonsEnabled(false);
  
  els.finalScore.textContent = gameState.score;
  els.finalCorrect.textContent = gameState.wordsCorrect;
  els.finalStreak.textContent = gameState.maxStreak;
  
  showScreen('end');
  
  els.saveStatus.classList.remove('hidden', 'success', 'error');
  els.saveStatus.textContent = '保存成绩中...';
  
  try {
    const res = await fetch('/api/scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        player_name: gameState.playerName,
        score: gameState.score,
        words_correct: gameState.wordsCorrect,
        streak: gameState.maxStreak
      })
    });
    const result = await res.json();
    if (result.success) {
      els.saveStatus.textContent = '成绩已保存!';
      els.saveStatus.classList.add('success');
    } else {
      els.saveStatus.textContent = `保存失败: ${result.error}`;
      els.saveStatus.classList.add('error');
    }
  } catch (e) {
    els.saveStatus.textContent = '保存失败: 服务器未响应';
    els.saveStatus.classList.add('error');
  }
}

els.playAgainBtn.addEventListener('click', startDecodeGame);
els.backHomeBtn.addEventListener('click', () => {
  showScreen('start');
  loadLeaderboard();
});

function initEncodeMode() {
  showScreen('encode');
  resetEncodeDisplay();
}

function resetEncodeDisplay() {
  els.encodeTargetWord.textContent = '点击开始';
  els.encodeTargetMorse.textContent = '...';
  els.encodeMorseOutput.textContent = '';
  els.encodeDecodedOutput.textContent = '';
  els.encodeScore.textContent = '0';
  els.encodeCompleted.textContent = '0';
  els.startEncodeBtn.style.display = 'block';
}

els.startEncodeBtn.addEventListener('click', startEncodeGame);

function startEncodeGame() {
  encodeState = {
    isActive: true,
    currentWord: '',
    currentMorse: '',
    currentLetter: '',
    score: 0,
    completed: 0,
    usedWords: [],
    pressStartTime: 0,
    charGapTimer: null,
    wordGapTimer: null,
    isPressed: false
  };
  
  els.startEncodeBtn.style.display = 'none';
  nextEncodeWord();
}

function nextEncodeWord() {
  encodeState.currentWord = getUniqueRandomWord(encodeState.usedWords);
  encodeState.usedWords.push(encodeState.currentWord);
  encodeState.currentMorse = '';
  encodeState.currentLetter = '';
  clearTimers();
  
  els.encodeTargetWord.textContent = encodeState.currentWord.toUpperCase();
  els.encodeTargetMorse.textContent = textToMorse(encodeState.currentWord);
  els.encodeMorseOutput.textContent = '';
  els.encodeDecodedOutput.textContent = '';
}

function clearTimers() {
  if (encodeState.charGapTimer) clearTimeout(encodeState.charGapTimer);
  if (encodeState.wordGapTimer) clearTimeout(encodeState.wordGapTimer);
}

function scheduleCharGap() {
  clearTimers();
  encodeState.charGapTimer = setTimeout(() => {
    if (encodeState.currentLetter) {
      encodeState.currentMorse += (encodeState.currentMorse ? ' ' : '') + encodeState.currentLetter;
      encodeState.currentLetter = '';
      updateEncodeDisplay();
      scheduleWordGap();
    }
  }, CHAR_GAP_TIMEOUT);
}

function scheduleWordGap() {
  if (encodeState.wordGapTimer) clearTimeout(encodeState.wordGapTimer);
  encodeState.wordGapTimer = setTimeout(() => {
    encodeState.currentMorse += ' / ';
    updateEncodeDisplay();
  }, WORD_GAP_TIMEOUT);
}

function updateEncodeDisplay() {
  els.encodeMorseOutput.textContent = encodeState.currentMorse + 
    (encodeState.currentLetter ? (encodeState.currentMorse ? ' ' : '') + encodeState.currentLetter : '');
  const full = encodeState.currentMorse + 
    (encodeState.currentLetter ? (encodeState.currentMorse ? ' ' : '') + encodeState.currentLetter : '');
  els.encodeDecodedOutput.textContent = morseToText(full) || '';
}

function cleanupEncodeState() {
  clearTimers();
  encodeState.isActive = false;
}

els.morseBtn.addEventListener('mousedown', (e) => { e.preventDefault(); onMorsePress(); });
els.morseBtn.addEventListener('mouseup', onMorseRelease);
els.morseBtn.addEventListener('mouseleave', () => { if (encodeState.isPressed) onMorseRelease(); });
els.morseBtn.addEventListener('touchstart', (e) => { e.preventDefault(); onMorsePress(); });
els.morseBtn.addEventListener('touchend', onMorseRelease);

function onMorsePress() {
  if (!encodeState.isActive) return;
  clearTimers();
  encodeState.isPressed = true;
  encodeState.pressStartTime = Date.now();
  els.morseBtn.classList.add('active');
  const light = document.getElementById('encode-light');
  if (light) light.classList.add('on');
  startTone();
}

function onMorseRelease() {
  if (!encodeState.isActive || !encodeState.isPressed) return;
  encodeState.isPressed = false;
  els.morseBtn.classList.remove('active');
  
  stopTone();
  const light = document.getElementById('encode-light');
  if (light) light.classList.remove('on');
  
  const duration = Date.now() - encodeState.pressStartTime;
  const symbol = duration < MORSE_THRESHOLD ? '.' : '-';
  encodeState.currentLetter += symbol;
  
  updateEncodeDisplay();
  scheduleCharGap();
}

els.encodeLetterBtn.addEventListener('click', () => {
  if (!encodeState.isActive) return;
  clearTimers();
  if (encodeState.currentLetter) {
    encodeState.currentMorse += (encodeState.currentMorse ? ' ' : '') + encodeState.currentLetter;
    encodeState.currentLetter = '';
    updateEncodeDisplay();
  }
});

els.encodeSpaceBtn.addEventListener('click', () => {
  if (!encodeState.isActive) return;
  clearTimers();
  if (encodeState.currentLetter) {
    encodeState.currentMorse += (encodeState.currentMorse ? ' ' : '') + encodeState.currentLetter;
    encodeState.currentLetter = '';
  }
  encodeState.currentMorse += ' / ';
  updateEncodeDisplay();
});

els.encodeClearBtn.addEventListener('click', () => {
  if (!encodeState.isActive) return;
  clearTimers();
  encodeState.currentMorse = '';
  encodeState.currentLetter = '';
  updateEncodeDisplay();
});

els.encodeCheckBtn.addEventListener('click', checkEncodeAnswer);

function checkEncodeAnswer() {
  if (!encodeState.isActive) return;
  clearTimers();
  
  const userAnswer = normalizeInput(morseToText(encodeState.currentMorse + 
    (encodeState.currentLetter ? (encodeState.currentMorse ? ' ' : '') + encodeState.currentLetter : '')));
  const correctAnswer = normalizeInput(encodeState.currentWord);
  
  if (userAnswer === correctAnswer) {
    encodeState.score += 10;
    encodeState.completed++;
    els.encodeScore.textContent = encodeState.score;
    els.encodeCompleted.textContent = encodeState.completed;
    showFeedbackEl(els.encodeFeedback, 'correct', '正确! +10', 1200);
  } else {
    showFeedbackEl(els.encodeFeedback, 'wrong', `错误! 答案: ${encodeState.currentWord}`, 1500);
  }
  
  setTimeout(nextEncodeWord, 1500);
}

function initLearnMode() {
  showScreen('learn');
  renderAlphabet();
  resetPracticeState();
}

function renderAlphabet() {
  const items = [];
  for (let i = 65; i <= 90; i++) {
    const char = String.fromCharCode(i);
    items.push(`<div class="alphabet-item" data-char="${char}">
      <div class="alphabet-char">${char}</div>
      <div class="alphabet-code">${MORSE_CODE[char]}</div>
    </div>`);
  }
  for (let i = 0; i <= 9; i++) {
    items.push(`<div class="alphabet-item" data-char="${i}">
      <div class="alphabet-char">${i}</div>
      <div class="alphabet-code">${MORSE_CODE[i]}</div>
    </div>`);
  }
  els.alphabetGrid.innerHTML = items.join('');
  
  els.alphabetGrid.querySelectorAll('.alphabet-item').forEach(item => {
    item.addEventListener('click', () => {
      const char = item.dataset.char;
      playMorseCode(char);
      els.alphabetGrid.querySelectorAll('.alphabet-item').forEach(i => i.classList.remove('active'));
      item.classList.add('active');
    });
  });
}

els.tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    els.tabBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    document.getElementById(`${btn.dataset.tab}-tab`).classList.add('active');
    if (btn.dataset.tab === 'practice') nextPracticeChar();
  });
});

function resetPracticeState() {
  practiceState = {
    targetChar: '',
    targetCode: '',
    userCode: '',
    correct: 0,
    wrong: 0,
    streak: 0,
    hintRevealed: false,
    pressStartTime: 0,
    isPressed: false
  };
  els.practiceCorrect.textContent = '0';
  els.practiceWrong.textContent = '0';
  els.practiceStreak.textContent = '0';
  els.practiceOutput.textContent = '';
}

function cleanupPracticeState() {
  practiceState.isPressed = false;
}

function nextPracticeChar() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  practiceState.targetChar = chars[Math.floor(Math.random() * chars.length)];
  practiceState.targetCode = MORSE_CODE[practiceState.targetChar];
  practiceState.userCode = '';
  practiceState.hintRevealed = false;
  
  els.practiceTarget.textContent = practiceState.targetChar;
  els.practiceHint.textContent = '（点击显示提示）';
  els.practiceHint.classList.remove('revealed');
  els.practiceOutput.textContent = '';
}

els.practiceHint.addEventListener('click', () => {
  els.practiceHint.textContent = practiceState.targetCode;
  els.practiceHint.classList.add('revealed');
});

els.practiceBtn.addEventListener('mousedown', (e) => { e.preventDefault(); onPracticePress(); });
els.practiceBtn.addEventListener('mouseup', onPracticeRelease);
els.practiceBtn.addEventListener('mouseleave', () => { if (practiceState.isPressed) onPracticeRelease(); });
els.practiceBtn.addEventListener('touchstart', (e) => { e.preventDefault(); onPracticePress(); });
els.practiceBtn.addEventListener('touchend', onPracticeRelease);

function onPracticePress() {
  practiceState.isPressed = true;
  practiceState.pressStartTime = Date.now();
  els.practiceBtn.classList.add('active');
  const light = document.getElementById('practice-light');
  if (light) light.classList.add('on');
  startTone();
}

function onPracticeRelease() {
  if (!practiceState.isPressed) return;
  practiceState.isPressed = false;
  els.practiceBtn.classList.remove('active');
  
  stopTone();
  const light = document.getElementById('practice-light');
  if (light) light.classList.remove('on');
  
  const duration = Date.now() - practiceState.pressStartTime;
  const symbol = duration < MORSE_THRESHOLD ? '.' : '-';
  practiceState.userCode += symbol;
  els.practiceOutput.textContent = practiceState.userCode;
}

els.practiceCheckBtn.addEventListener('click', checkPracticeAnswer);
els.practiceNextBtn.addEventListener('click', nextPracticeChar);
els.practiceClearBtn.addEventListener('click', () => {
  practiceState.userCode = '';
  els.practiceOutput.textContent = '';
});

function checkPracticeAnswer() {
  if (practiceState.userCode === practiceState.targetCode) {
    practiceState.correct++;
    practiceState.streak++;
    showFeedbackEl(els.practiceFeedback, 'correct', '正确!', 1000);
  } else {
    practiceState.wrong++;
    practiceState.streak = 0;
    showFeedbackEl(els.practiceFeedback, 'wrong', `错误! 正确: ${practiceState.targetCode}`, 1500);
  }
  els.practiceCorrect.textContent = practiceState.correct;
  els.practiceWrong.textContent = practiceState.wrong;
  els.practiceStreak.textContent = practiceState.streak;
  setTimeout(nextPracticeChar, 1200);
}

function initChatMode() {
  showScreen('chat');
  resetChatUI();
}

function resetChatUI() {
  els.chatJoinSection.style.display = 'grid';
  els.chatWaiting.style.display = 'none';
  els.chatGame.style.display = 'none';
  els.roomInfo.style.display = 'none';
  els.chatError.classList.add('hidden');
}

function cleanupChatState() {
  if (chatState.ws) {
    try { chatState.ws.close(); } catch (e) {}
    chatState.ws = null;
  }
  chatState = {
    ws: null, roomId: '', role: '', playerName: '',
    partnerName: '', isConnected: false, pendingMorse: null
  };
}

els.createRoomBtn.addEventListener('click', () => {
  const name = els.encoderName.value.trim() || '编码器';
  chatState.playerName = name;
  connectWebSocket('create', name);
});

els.joinRoomBtn.addEventListener('click', () => {
  const name = els.decoderName.value.trim() || '解码器';
  const roomId = els.roomIdInput.value.trim().toUpperCase();
  if (!roomId || roomId.length !== 6) {
    showChatError('请输入有效的6位房间号');
    return;
  }
  chatState.playerName = name;
  connectWebSocket('join', name, roomId);
});

els.cancelRoomBtn.addEventListener('click', () => {
  cleanupChatState();
  resetChatUI();
});

els.chatBackBtn.addEventListener('click', () => {
  cleanupChatState();
  showScreen('start');
  loadLeaderboard();
});

function connectWebSocket(action, name, roomId = null) {
  const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${protocol}//${location.host}`;
  
  try {
    chatState.ws = new WebSocket(wsUrl);
    
    chatState.ws.onopen = () => {
      if (action === 'create') {
        chatState.ws.send(JSON.stringify({ type: 'create_room', playerName: name }));
      } else {
        chatState.ws.send(JSON.stringify({ type: 'join_room', playerName: name, roomId: roomId }));
      }
    };
    
    chatState.ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        handleChatMessage(msg);
      } catch (e) {
        console.error('Parse error:', e);
      }
    };
    
    chatState.ws.onerror = () => showChatError('连接失败，请重试');
    chatState.ws.onclose = () => {
      if (chatState.isConnected) {
        showChatError('连接已断开');
        setTimeout(() => { cleanupChatState(); resetChatUI(); }, 2000);
      }
    };
  } catch (e) {
    showChatError('无法连接到服务器');
  }
}

function handleChatMessage(msg) {
  switch (msg.type) {
    case 'room_created':
      chatState.roomId = msg.roomId;
      chatState.role = 'encoder';
      els.waitingRoomId.textContent = msg.roomId;
      els.chatJoinSection.style.display = 'none';
      els.chatWaiting.style.display = 'block';
      break;
      
    case 'room_joined':
      chatState.roomId = msg.roomId;
      chatState.role = 'decoder';
      chatState.partnerName = msg.partnerName;
      chatState.isConnected = true;
      showChatGame('decoder');
      addMessage('decoder', 'received', `已连接到 ${msg.partnerName}`, '');
      break;
      
    case 'decoder_joined':
      chatState.partnerName = msg.partnerName;
      chatState.isConnected = true;
      showChatGame('encoder');
      addMessage('encoder', 'received', `${msg.partnerName} 已加入`, '');
      break;
      
    case 'morse_received':
      chatState.pendingMorse = { code: msg.morseCode, text: msg.text };
      els.chatMorseDisplay.innerHTML = `<span>${msg.morseCode}</span>`;
      addMessage('decoder', 'received', '收到摩斯密码', msg.morseCode);
      playMorseCodeForChat(msg.text);
      break;
      
    case 'text_received':
      const cls = msg.isCorrect ? 'correct' : 'wrong';
      addMessage('encoder', msg.isCorrect ? 'received' : 'received', 
        `对方翻译: ${msg.text || '(空)'}`, '', cls);
      break;
      
    case 'chat_message':
      addMessage(chatState.role === 'encoder' ? 'encoder' : 'decoder', 
        msg.sender === chatState.playerName ? 'sent' : 'received', 
        `${msg.sender}: ${msg.text}`, '', '');
      break;
      
    case 'room_closed':
    case 'decoder_left':
      showChatError(msg.message);
      setTimeout(() => { cleanupChatState(); resetChatUI(); }, 2000);
      break;
      
    case 'error':
      showChatError(msg.message);
      break;
  }
}

function showChatGame(role) {
  els.chatJoinSection.style.display = 'none';
  els.chatWaiting.style.display = 'none';
  els.chatGame.style.display = 'block';
  els.roomInfo.style.display = 'flex';
  els.roomIdDisplay.textContent = chatState.roomId;
  els.roleDisplay.textContent = role === 'encoder' ? '编码器' : '解码器';
  els.partnerDisplay.textContent = chatState.partnerName;
  
  els.encoderPanel.style.display = role === 'encoder' ? 'block' : 'none';
  els.decoderPanel.style.display = role === 'decoder' ? 'block' : 'none';
  
  if (role === 'encoder') {
    els.encoderMessageList.innerHTML = '';
    els.encoderTextInput.value = '';
    els.encoderMorsePreview.textContent = '';
  } else {
    els.decoderMessageList.innerHTML = '';
    els.decoderAnswerInput.value = '';
    els.chatMorseDisplay.innerHTML = '<span class="placeholder">等待接收...</span>';
  }
}

function showChatError(text) {
  els.chatError.textContent = text;
  els.chatError.classList.remove('hidden');
  setTimeout(() => els.chatError.classList.add('hidden'), 3000);
}

function addMessage(role, type, text, morse = '', extra = '') {
  const list = role === 'encoder' ? els.encoderMessageList : els.decoderMessageList;
  const div = document.createElement('div');
  div.className = `message-item ${type} ${extra}`;
  div.innerHTML = `
    <div class="message-text">${escapeHtml(text)}</div>
    ${morse ? `<div class="message-morse">${escapeHtml(morse)}</div>` : ''}
  `;
  list.appendChild(div);
  list.scrollTop = list.scrollHeight;
}

els.encoderTextInput.addEventListener('input', () => {
  const text = els.encoderTextInput.value;
  els.encoderMorsePreview.textContent = textToMorse(text) || '(无效字符)';
});

els.encoderPlayBtn.addEventListener('click', () => {
  const text = els.encoderTextInput.value.trim();
  if (text) playMorseCode(text);
});

els.encoderSendBtn.addEventListener('click', () => {
  const text = els.encoderTextInput.value.trim();
  if (!text) return;
  if (!chatState.isConnected || !chatState.ws) {
    showChatError('对方未连接');
    return;
  }
  
  const morse = textToMorse(text);
  chatState.ws.send(JSON.stringify({
    type: 'send_morse',
    morseCode: morse,
    text: text
  }));
  
  addMessage('encoder', 'sent', `已发送: ${text}`, morse);
  els.encoderTextInput.value = '';
  els.encoderMorsePreview.textContent = '';
});

function playMorseCodeForChat(text) {
  cleanupTimeouts();
  
  const morseCode = textToMorse(text);
  const display = document.getElementById('chat-morse-display');
  const decoderLight = document.getElementById('chat-light-decoder');
  
  if (display) display.innerHTML = `<span>${morseCode}</span>`;
  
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
    } else if (char === ' ' && morseCode[i + 1] !== '/') {
      timings.push({ type: 'gap', duration: LETTER_GAP, start: currentTime });
      currentTime += LETTER_GAP;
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
      
      addTimeout(() => {
        if (decoderLight) decoderLight.classList.add('on');
        addTimeout(() => {
          if (decoderLight) decoderLight.classList.remove('on');
        }, timing.duration);
      }, timing.start + 100);
    }
  });
}

els.decoderSubmitBtn.addEventListener('click', () => {
  if (!chatState.pendingMorse) {
    showChatError('没有需要提交的内容');
    return;
  }
  
  const userAnswer = normalizeInput(els.decoderAnswerInput.value);
  const correctAnswer = normalizeInput(chatState.pendingMorse.text);
  const isCorrect = userAnswer === correctAnswer;
  
  if (chatState.ws) {
    chatState.ws.send(JSON.stringify({
      type: 'send_text',
      text: els.decoderAnswerInput.value,
      isCorrect: isCorrect
    }));
  }
  
  addMessage('decoder', isCorrect ? 'sent' : 'sent', 
    `提交: ${els.decoderAnswerInput.value}`, '', isCorrect ? 'correct' : 'wrong');
  
  chatState.pendingMorse = null;
  els.decoderAnswerInput.value = '';
  els.chatMorseDisplay.innerHTML = '<span class="placeholder">等待接收...</span>';
});

els.decoderAnswerInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') els.decoderSubmitBtn.click();
});

loadLeaderboard();
