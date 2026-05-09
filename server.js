const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const http = require('http');
const WebSocket = require('ws');

const app = express();
const PORT = process.env.PORT || 3000;
const SCORES_FILE = path.join(__dirname, 'scores.json');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function initScoresFile() {
  if (!fs.existsSync(SCORES_FILE)) {
    fs.writeFileSync(SCORES_FILE, JSON.stringify({ scores: [], nextId: 1 }, null, 2));
  }
}

function readScores() {
  try {
    const data = fs.readFileSync(SCORES_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return { scores: [], nextId: 1 };
  }
}

function writeScores(data) {
  fs.writeFileSync(SCORES_FILE, JSON.stringify(data, null, 2));
}

function getTopScores(limit = 10) {
  const data = readScores();
  return data.scores
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(s => ({
      player_name: s.player_name,
      score: s.score,
      words_correct: s.words_correct,
      streak: s.streak,
      created_at: s.created_at
    }));
}

function insertScore(playerName, score, wordsCorrect, streak) {
  const data = readScores();
  const newScore = {
    id: data.nextId++,
    player_name: playerName,
    score: score,
    words_correct: wordsCorrect,
    streak: streak,
    created_at: new Date().toISOString()
  };
  data.scores.push(newScore);
  writeScores(data);
  return newScore;
}

initScoresFile();

app.get('/api/scores', (req, res) => {
  try {
    const scores = getTopScores(10);
    res.json({ success: true, scores });
  } catch (error) {
    console.error('Error fetching scores:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch scores' });
  }
});

app.post('/api/scores', (req, res) => {
  try {
    const { player_name, score, words_correct, streak } = req.body;
    
    if (!player_name || player_name.trim() === '') {
      return res.status(400).json({ success: false, error: 'Player name is required' });
    }
    
    const result = insertScore(
      player_name.trim(),
      score || 0,
      words_correct || 0,
      streak || 0
    );
    
    res.json({ success: true, id: result.id });
  } catch (error) {
    console.error('Error saving score:', error);
    res.status(500).json({ success: false, error: 'Failed to save score' });
  }
});

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const rooms = new Map();

function generateRoomId() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

function createRoom(ws, playerName) {
  const roomId = generateRoomId();
  const room = {
    id: roomId,
    encoder: { ws, name: playerName },
    decoder: null,
    messages: []
  };
  rooms.set(roomId, room);
  
  ws.roomId = roomId;
  ws.role = 'encoder';
  
  return roomId;
}

function joinRoom(ws, roomId, playerName) {
  const room = rooms.get(roomId.toUpperCase());
  if (!room) {
    return { success: false, error: '房间不存在' };
  }
  if (room.decoder) {
    return { success: false, error: '房间已满' };
  }
  
  room.decoder = { ws, name: playerName };
  ws.roomId = roomId.toUpperCase();
  ws.role = 'decoder';
  
  return { success: true, room };
}

function leaveRoom(ws) {
  const roomId = ws.roomId;
  if (!roomId) return;
  
  const room = rooms.get(roomId);
  if (!room) return;
  
  if (ws.role === 'encoder') {
    if (room.decoder) {
      try {
        room.decoder.ws.send(JSON.stringify({
          type: 'room_closed',
          message: '编码器已离开'
        }));
      } catch (e) {}
    }
    rooms.delete(roomId);
  } else {
    room.decoder = null;
    if (room.encoder) {
      try {
        room.encoder.ws.send(JSON.stringify({
          type: 'decoder_left',
          message: '解码器已离开'
        }));
      } catch (e) {}
    }
  }
}

function broadcastToRoom(roomId, message, excludeRole = null) {
  const room = rooms.get(roomId);
  if (!room) return;
  
  if (room.encoder && excludeRole !== 'encoder') {
    try {
      room.encoder.ws.send(JSON.stringify(message));
    } catch (e) {}
  }
  if (room.decoder && excludeRole !== 'decoder') {
    try {
      room.decoder.ws.send(JSON.stringify(message));
    } catch (e) {}
  }
}

wss.on('connection', (ws) => {
  console.log('New WebSocket connection');
  
  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data);
      console.log('Received:', message.type);
      
      switch (message.type) {
        case 'create_room': {
          const roomId = createRoom(ws, message.playerName || '编码器');
          ws.send(JSON.stringify({
            type: 'room_created',
            roomId,
            role: 'encoder'
          }));
          console.log('Room created:', roomId);
          break;
        }
        
        case 'join_room': {
          const result = joinRoom(ws, message.roomId, message.playerName || '解码器');
          if (result.success) {
            ws.send(JSON.stringify({
              type: 'room_joined',
              roomId: message.roomId,
              role: 'decoder',
              partnerName: result.room.encoder.name
            }));
            result.room.encoder.ws.send(JSON.stringify({
              type: 'decoder_joined',
              partnerName: message.playerName || '解码器'
            }));
          } else {
            ws.send(JSON.stringify({
              type: 'error',
              message: result.error
            }));
          }
          break;
        }
        
        case 'send_morse': {
          const room = rooms.get(ws.roomId);
          if (room && ws.role === 'encoder') {
            broadcastToRoom(ws.roomId, {
              type: 'morse_received',
              morseCode: message.morseCode,
              text: message.text
            }, 'encoder');
          }
          break;
        }
        
        case 'send_text': {
          const room = rooms.get(ws.roomId);
          if (room && ws.role === 'decoder') {
            broadcastToRoom(ws.roomId, {
              type: 'text_received',
              text: message.text,
              isCorrect: message.isCorrect
            }, 'decoder');
          }
          break;
        }
        
        case 'chat_message': {
          if (ws.roomId) {
            const room = rooms.get(ws.roomId);
            const senderName = (room && ws.role === 'encoder') 
              ? room.encoder.name 
              : (room ? room.decoder.name : '未知');
            
            broadcastToRoom(ws.roomId, {
              type: 'chat_message',
              text: message.text,
              sender: senderName,
              timestamp: new Date().toLocaleTimeString()
            });
          }
          break;
        }
      }
    } catch (error) {
      console.error('WebSocket message error:', error);
    }
  });
  
  ws.on('close', () => {
    console.log('WebSocket disconnected');
    leaveRoom(ws);
  });
  
  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

server.listen(PORT, () => {
  console.log(`Morse Code Game server running on http://localhost:${PORT}`);
  console.log(`WebSocket server ready`);
});
