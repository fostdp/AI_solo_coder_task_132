const WORDS = [
  'hello', 'world', 'code', 'signal', 'radio',
  'sos', 'help', 'safe', 'home', 'time',
  'night', 'day', 'sun', 'moon', 'star',
  'water', 'fire', 'wind', 'earth', 'sky',
  'light', 'dark', 'sound', 'silent', 'echo',
  'ship', 'boat', 'ocean', 'beach', 'island',
  'house', 'city', 'road', 'bridge', 'gate',
  'phone', 'mail', 'news', 'story', 'book',
  'love', 'hope', 'dream', 'peace', 'joy',
  'music', 'art', 'paint', 'dance', 'play',
  'eat', 'drink', 'sleep', 'walk', 'run',
  'work', 'study', 'learn', 'teach', 'write',
  'read', 'think', 'know', 'see', 'hear',
  'speak', 'talk', 'listen', 'watch', 'look',
  'open', 'close', 'start', 'stop', 'go',
  'come', 'stay', 'wait', 'find', 'lose',
  'win', 'game', 'team', 'play', 'score',
  'happy', 'sad', 'angry', 'calm', 'brave',
  'fast', 'slow', 'big', 'small', 'old',
  'new', 'good', 'bad', 'right', 'wrong',
  'yes', 'no', 'one', 'two', 'three',
  'four', 'five', 'six', 'seven', 'eight',
  'nine', 'ten', 'zero', 'first', 'last',
  'name', 'friend', 'family', 'baby', 'child',
  'mother', 'father', 'sister', 'brother', 'parent',
  'teacher', 'doctor', 'pilot', 'engineer', 'artist',
  'apple', 'banana', 'orange', 'grape', 'cherry',
  'bread', 'cake', 'milk', 'egg', 'butter',
  'chair', 'table', 'bed', 'door', 'window',
  'computer', 'mouse', 'keyboard', 'screen', 'print',
  'flower', 'tree', 'grass', 'leaf', 'plant',
  'bird', 'fish', 'dog', 'cat', 'horse',
  'car', 'train', 'plane', 'bus', 'taxi',
  'paper', 'pen', 'pencil', 'book', 'notebook',
  'rain', 'snow', 'cloud', 'fog', 'thunder',
  'north', 'south', 'east', 'west', 'center',
  'top', 'bottom', 'left', 'right', 'middle',
  'hot', 'cold', 'warm', 'cool', 'ice',
  'rock', 'stone', 'sand', 'dust', 'glass',
  'metal', 'wood', 'plastic', 'paper', 'cloth',
  'red', 'blue', 'green', 'yellow', 'white',
  'black', 'brown', 'pink', 'purple', 'orange',
  'morning', 'afternoon', 'evening', 'night', 'midnight',
  'week', 'month', 'year', 'hour', 'minute',
  'today', 'tomorrow', 'yesterday', 'soon', 'later',
  'always', 'never', 'sometimes', 'often', 'rarely',
  'here', 'there', 'where', 'everywhere', 'nowhere',
  'myself', 'yourself', 'himself', 'herself', 'itself',
  'everything', 'nothing', 'anything', 'something', 'thing',
  'answer', 'question', 'problem', 'solution', 'idea',
  'message', 'letter', 'note', 'card', 'email',
  'internet', 'website', 'online', 'download', 'upload',
  'password', 'username', 'login', 'logout', 'register',
  'update', 'delete', 'create', 'edit', 'save',
  'copy', 'paste', 'cut', 'undo', 'redo',
  'error', 'bug', 'fix', 'test', 'debug',
  'code', 'program', 'script', 'function', 'variable',
  'loop', 'array', 'object', 'string', 'number',
  'true', 'false', 'null', 'empty', 'full'
];

const PHRASES = [
  'good morning', 'good night', 'thank you',
  'see you later', 'how are you', 'i am fine',
  'nice to meet', 'what is your name', 'where are you',
  'i love you', 'please help', 'sos emergency',
  'all clear', 'mission complete', 'target acquired',
  'stand by', 'over and out', 'copy that',
  'roger that', 'affirmative', 'negative',
  'may day', 'abort mission', 'return to base',
  'code red', 'green light', 'black out',
  'white flag', 'blue sky', 'red alert',
  'happy birthday', 'merry christmas', 'happy new year',
  'good luck', 'take care', 'safe trip',
  'welcome home', 'long time no see', 'what time is it',
  'break a leg', 'piece of cake', 'on cloud nine'
];

function getRandomWordOrPhrase() {
  const usePhrase = Math.random() > 0.7;
  const list = usePhrase ? PHRASES : WORDS;
  return list[Math.floor(Math.random() * list.length)];
}

function getUniqueRandomWord(excludeList = []) {
  let word;
  let attempts = 0;
  const maxAttempts = 100;
  
  do {
    word = getRandomWordOrPhrase();
    attempts++;
  } while (excludeList.includes(word) && attempts < maxAttempts);
  
  return word;
}
