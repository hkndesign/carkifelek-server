/**
 * Çarkıfelek & 3D Evim — Gerçek Zamanlı Online Çok Oyunculu Sunucu Motoru (Socket.IO)
 *
 * Özellikler:
 * - Hızlı Eşleşme (2 veya 3 oyuncu otomatik eşleşir)
 * - 4 Haneli Oda Koduyla Arkadaş Odası
 * - Sunucu taraflı kesin süre sınırları:
 *     * Çark çevirme: 10 saniye
 *     * Harf seçme / Ünlü alma: 10 saniye
 *     * Cümle tahmin etme: 20 saniye
 * - Bağlantı kopma koruması ve 5 tur sonu 3D Ev Mağaza Ödülü
 */

const VOWELS = new Set(['A', 'E', 'I', 'İ', 'O', 'Ö', 'U', 'Ü']);
const VOWEL_COST = 500;
const FIVE_ROUND_BONUS = 2500;
const TOTAL_ROUNDS = 5;

const TIMERS = {
  SPIN_SEC: 10,
  LETTER_SEC: 10,
  SOLVE_SEC: 20,
  ROUND_NEXT_SEC: 6
};

const WEDGES = [
  { label: '500', value: 500, type: 'points' },
  { label: '1000', value: 1000, type: 'points' },
  { label: 'PAS', value: 0, type: 'pass' },
  { label: '750', value: 750, type: 'points' },
  { label: '2500', value: 2500, type: 'points' },
  { label: '300', value: 300, type: 'points' },
  { label: 'İFLAS', value: 0, type: 'bankrupt' },
  { label: '1500', value: 1500, type: 'points' },
  { label: '400', value: 400, type: 'points' },
  { label: 'JOKER', value: 0, type: 'joker' },
  { label: '800', value: 800, type: 'points' },
  { label: '600', value: 600, type: 'points' },
  { label: 'SÜRPRİZ', value: 0, type: 'surprise' },
  { label: '1200', value: 1200, type: 'points' },
  { label: '900', value: 900, type: 'points' },
  { label: '2000', value: 2000, type: 'points' }
];

const PUZZLES = [
  { category: 'ATASÖZÜ', text: 'DAMLAYA DAMLAYA GÖL OLUR' },
  { category: 'ATASÖZÜ', text: 'SAKLA SAMANI GELİR ZAMANI' },
  { category: 'ATASÖZÜ', text: 'BİR ELİN NESİ VAR İKİ ELİN SESİ VAR' },
  { category: 'ATASÖZÜ', text: 'GÜLME KOMŞUNA GELİR BAŞINA' },
  { category: 'ATASÖZÜ', text: 'AĞAÇ YAŞKEN EĞİLİR' },
  { category: 'ATASÖZÜ', text: 'EMEK OLMADAN YEMEK OLMAZ' },
  { category: 'ATASÖZÜ', text: 'AKILLI DÜŞMAN AKILSIZ DOSTTAN HAYIRLIDIR' },
  { category: 'ŞEHİR & COĞRAFYA', text: 'KAPADOKYA PERİ BACALARI' },
  { category: 'ŞEHİR & COĞRAFYA', text: 'İSTANBUL BOĞAZ KÖPRÜSÜ' },
  { category: 'ŞEHİR & COĞRAFYA', text: 'PAMUKKALE TRAVERTENLERİ' },
  { category: 'ŞEHİR & COĞRAFYA', text: 'ADANA TAŞ KÖPRÜ VE SEYHAN' },
  { category: 'ŞEHİR & COĞRAFYA', text: 'ANTALYA KALEİÇİ VE FALEZLER' },
  { category: 'ŞEHİR & COĞRAFYA', text: 'TRABZON SÜMELA MANASTIRI' },
  { category: 'ŞEHİR & COĞRAFYA', text: 'İZMİR SAAT KULESİ VE KORDON' },
  { category: 'MUTFAK & LEZZET', text: 'GAZİANTEP FISTIKLI BAKLAVA' },
  { category: 'MUTFAK & LEZZET', text: 'KAYSERİ MANTI VE PASTIRMA' },
  { category: 'MUTFAK & LEZZET', text: 'TÜRK KAHVESİ VE LOKUM' },
  { category: 'MUTFAK & LEZZET', text: 'ADANA KEBAP VE ŞALGAM SUYU' },
  { category: 'MUTFAK & LEZZET', text: 'MERCİMEK ÇORBASI VE PİDE' },
  { category: 'MUTFAK & LEZZET', text: 'İSKENDER KEBAP VE YOĞURT' },
  { category: 'TEKNOLOJİ & BİLİM', text: 'YAPAY ZEKA VE MAKİNE ÖĞRENMESİ' },
  { category: 'TEKNOLOJİ & BİLİM', text: 'GÜNEŞ SİSTEMİ VE GEZEGENLER' },
  { category: 'TEKNOLOJİ & BİLİM', text: 'AKILLI EV OTOMASYON SİSTEMİ' },
  { category: 'TEKNOLOJİ & BİLİM', text: 'YENİLENEBİLİR GÜNEŞ ENERJİSİ' },
  { category: 'TEKNOLOJİ & BİLİM', text: 'UZAY İSTASYONU VE ASTRONOT' },
  { category: 'SANAT & KÜLTÜR', text: 'HABABAM SINIFI VE KEMAL SUNAL' },
  { category: 'SANAT & KÜLTÜR', text: 'BARIŞ MANÇO VE ANADOLU ROCK' },
  { category: 'SANAT & KÜLTÜR', text: 'İSTANBUL MODERN SANAT MÜZESİ' },
  { category: 'SANAT & KÜLTÜR', text: 'TÜRK HALK MÜZİĞİ VE BAĞLAMA' },
  { category: 'SANAT & KÜLTÜR', text: 'EBRU SANATI VE HAT YAZISI' },
  { category: 'SPOR', text: 'TÜRKİYE MİLLİ VOLEYBOL TAKIMI' },
  { category: 'SPOR', text: 'ŞAMPİYONLAR LİGİ FİNAL MAÇI' },
  { category: 'SPOR', text: 'OLİMPİYAT OYUNLARI VE ALTIN MADALYA' },
  { category: 'EV & DEKORASYON', text: 'MODERN MİMARİ VE İÇ TASARIM' },
  { category: 'EV & DEKORASYON', text: 'DOĞAL AHŞAP VE MERMER SEHPA' },
  { category: 'EV & DEKORASYON', text: 'KADİFE KOLTUK VE SARKIT AVİZE' }
];

function trUpper(str) {
  return String(str || '')
    .replace(/i/g, 'İ')
    .replace(/ı/g, 'I')
    .toLocaleUpperCase('tr-TR');
}

function isTrLetter(ch) {
  return /^[A-ZÇĞİÖŞÜ]$/.test(ch);
}

function generateRoomCode(rooms) {
  let code = '';
  do {
    code = String(Math.floor(1000 + Math.random() * 9000));
  } while (rooms.has(code));
  return code;
}

function attachMultiplayer(io) {
  const rooms = new Map(); // code -> room object
  const queues = { 2: [], 3: [] }; // maxPlayers -> [{ socketId, name }]

  function pickPuzzle(usedSet) {
    const available = PUZZLES.filter((_, idx) => !usedSet.has(idx));
    const pool = available.length > 0 ? available : PUZZLES;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const origIdx = PUZZLES.indexOf(picked);
    usedSet.add(origIdx);
    return picked;
  }

  function clearRoomTimer(room) {
    if (room.timerHandle) {
      clearTimeout(room.timerHandle);
      room.timerHandle = null;
    }
    room.turnDeadline = null;
  }

  function startTurnTimer(room, seconds, reason) {
    clearRoomTimer(room);
    room.turnDeadline = Date.now() + seconds * 1000;
    room.timerReason = reason || room.phase;
    room.timerHandle = setTimeout(() => {
      handleTurnTimeout(room);
    }, seconds * 1000 + 250);
  }

  function serializeRoom(room) {
    const maskedText = room.puzzle
      ? room.puzzle.text.split('').map(ch => {
          if (!isTrLetter(ch)) return ch;
          return (room.revealed.has(ch) || room.phase === 'ROUND_OVER' || room.phase === 'GAME_OVER') ? ch : '_';
        }).join('')
      : '';

    return {
      code: room.code,
      status: room.status, // 'LOBBY' | 'PLAYING' | 'FINISHED'
      hostId: room.hostId,
      maxPlayers: room.maxPlayers,
      currentRound: room.currentRound,
      totalRounds: TOTAL_ROUNDS,
      phase: room.phase,
      currentPlayerIndex: room.currentPlayerIndex,
      currentSpinValue: room.currentSpinValue,
      lastWedgeIndex: room.lastWedgeIndex,
      solvingPlayerId: room.solvingPlayerId || null,
      turnDeadline: room.turnDeadline,
      serverNow: Date.now(),
      category: room.puzzle ? room.puzzle.category : '',
      maskedText,
      fullAnswer: (room.phase === 'ROUND_OVER' || room.phase === 'GAME_OVER') && room.puzzle ? room.puzzle.text : null,
      usedLetters: Array.from(room.usedLetters),
      players: room.players.map(p => ({
        id: p.id,
        name: p.name,
        roundScore: p.roundScore,
        totalScore: p.totalScore,
        jokers: p.jokers,
        connected: p.connected
      })),
      lastEvent: room.lastEvent || ''
    };
  }

  function broadcast(room, eventMsg) {
    if (eventMsg) room.lastEvent = eventMsg;
    io.to(room.code).emit('room:state', serializeRoom(room));
  }

  function findNextConnectedIndex(room, fromIndex) {
    const n = room.players.length;
    for (let step = 1; step <= n; step++) {
      const idx = (fromIndex + step) % n;
      if (room.players[idx].connected) return idx;
    }
    return fromIndex;
  }

  function advanceTurn(room, reasonMsg) {
    room.solvingPlayerId = null;
    room.currentSpinValue = 0;
    room.currentPlayerIndex = findNextConnectedIndex(room, room.currentPlayerIndex);
    room.phase = 'SPIN';
    startTurnTimer(room, TIMERS.SPIN_SEC, 'SPIN');
    broadcast(room, reasonMsg);
  }

  function handleTurnTimeout(room) {
    if (room.status !== 'PLAYING') return;
    if (room.phase === 'ROUND_OVER' || room.phase === 'GAME_OVER') return;
    const p = room.players[room.currentPlayerIndex];
    const name = p ? p.name : 'Oyuncu';
    advanceTurn(room, `⏰ ${name} süreyi aşttı! Sıra diğer oyuncuya geçti.`);
  }

  function checkAllRevealed(room) {
    for (const ch of room.puzzle.text) {
      if (isTrLetter(ch) && !room.revealed.has(ch)) return false;
    }
    return true;
  }

  function finishRound(room, winner, autoCompleted) {
    clearRoomTimer(room);
    room.solvingPlayerId = null;
    for (const ch of room.puzzle.text) {
      if (isTrLetter(ch)) room.revealed.add(ch);
    }
    const award = Math.max(winner.roundScore, 1000);
    winner.totalScore += award;
    room.players.forEach(p => { p.roundScore = 0; });

    if (room.currentRound >= TOTAL_ROUNDS) {
      room.phase = 'GAME_OVER';
      room.status = 'FINISHED';
      const sorted = [...room.players].sort((a, b) => b.totalScore - a.totalScore);
      const deposits = {};
      room.players.forEach(p => {
        deposits[p.id] = p.totalScore + FIVE_ROUND_BONUS;
      });
      broadcast(room, `🏆 Oyun bitti! Kazanan: ${sorted[0].name}`);
      io.to(room.code).emit('room:gameover', {
        winnerName: sorted[0].name,
        bonusAdded: FIVE_ROUND_BONUS,
        deposits
      });
    } else {
      room.phase = 'ROUND_OVER';
      broadcast(room, `🎉 ${winner.name} ${room.currentRound}. turu kazandı! (+${award.toLocaleString('tr-TR')} Puan)`);
      room.timerHandle = setTimeout(() => {
        if (!rooms.has(room.code)) return;
        startRound(room, room.currentRound + 1);
      }, TIMERS.ROUND_NEXT_SEC * 1000);
    }
  }

  function startRound(room, roundNum) {
    room.currentRound = roundNum;
    room.puzzle = pickPuzzle(room.usedPuzzles);
    room.revealed = new Set();
    room.usedLetters = new Set();
    room.currentSpinValue = 0;
    room.solvingPlayerId = null;
    room.players.forEach(p => { p.roundScore = 0; });
    room.currentPlayerIndex = (roundNum - 1) % room.players.length;
    if (!room.players[room.currentPlayerIndex].connected) {
      room.currentPlayerIndex = findNextConnectedIndex(room, room.currentPlayerIndex);
    }
    room.phase = 'SPIN';
    room.status = 'PLAYING';
    startTurnTimer(room, TIMERS.SPIN_SEC, 'SPIN');
    broadcast(room, `🎡 Tur ${roundNum}/${TOTAL_ROUNDS} başladı! Sıra: ${room.players[room.currentPlayerIndex].name}`);
  }

  function createRoomObj(hostSocket, hostName, maxPlayers) {
    const code = generateRoomCode(rooms);
    const room = {
      code,
      status: 'LOBBY',
      hostId: hostSocket.id,
      maxPlayers: maxPlayers === 3 ? 3 : 2,
      players: [{
        id: hostSocket.id,
        name: (hostName || 'Oyuncu 1').slice(0, 18),
        roundScore: 0,
        totalScore: 0,
        jokers: 0,
        connected: true
      }],
      currentRound: 1,
      puzzle: null,
      usedPuzzles: new Set(),
      revealed: new Set(),
      usedLetters: new Set(),
      phase: 'SPIN',
      currentPlayerIndex: 0,
      currentSpinValue: 0,
      lastWedgeIndex: 0,
      solvingPlayerId: null,
      turnDeadline: null,
      timerHandle: null,
      lastEvent: `Oda ${code} kuruldu. Oyuncular bekleniyor...`
    };
    rooms.set(code, room);
    hostSocket.join(code);
    hostSocket.data.roomCode = code;
    return room;
  }

  function removeFromQueues(socketId) {
    [2, 3].forEach(k => {
      queues[k] = queues[k].filter(item => item.socketId !== socketId);
    });
  }

  function leaveCurrentRoom(socket) {
    const code = socket.data.roomCode;
    if (!code || !rooms.has(code)) return;
    const room = rooms.get(code);
    socket.leave(code);
    socket.data.roomCode = null;

    const pIdx = room.players.findIndex(p => p.id === socket.id);
    if (pIdx === -1) return;

    if (room.status === 'LOBBY') {
      room.players.splice(pIdx, 1);
      if (room.players.length === 0) {
        clearRoomTimer(room);
        rooms.delete(code);
        return;
      }
      if (room.hostId === socket.id) {
        room.hostId = room.players[0].id;
      }
      broadcast(room, 'Bir oyuncu lobiden ayrıldı.');
      return;
    }

    // Oyun ortasında ayrıldıysa
    const leftPlayer = room.players[pIdx];
    leftPlayer.connected = false;
    const remaining = room.players.filter(p => p.connected);
    if (remaining.length === 0) {
      clearRoomTimer(room);
      rooms.delete(code);
      return;
    }
    if (remaining.length === 1 && room.status === 'PLAYING') {
      finishRound(room, remaining[0], true);
      room.currentRound = TOTAL_ROUNDS;
      return;
    }
    if (room.currentPlayerIndex === pIdx && room.status === 'PLAYING') {
      advanceTurn(room, `🚪 ${leftPlayer.name} oyundan ayrıldı. Sıra geçti.`);
    } else {
      broadcast(room, `🚪 ${leftPlayer.name} oyundan ayrıldı.`);
    }
  }

  io.on('connection', (socket) => {
    // 1. Hızlı Eşleşme (2 veya 3 Kişi)
    socket.on('match:join', ({ name, maxPlayers }) => {
      leaveCurrentRoom(socket);
      removeFromQueues(socket.id);
      const size = maxPlayers === 3 ? 3 : 2;
      const cleanName = String(name || 'Oyuncu').trim().slice(0, 18) || 'Oyuncu';
      queues[size].push({ socketId: socket.id, name: cleanName });

      if (queues[size].length >= size) {
        const matched = queues[size].splice(0, size);
        const firstSocket = io.sockets.sockets.get(matched[0].socketId);
        if (!firstSocket) return;
        const room = createRoomObj(firstSocket, matched[0].name, size);
        for (let i = 1; i < matched.length; i++) {
          const s = io.sockets.sockets.get(matched[i].socketId);
          if (!s) continue;
          s.join(room.code);
          s.data.roomCode = room.code;
          room.players.push({
            id: s.id,
            name: matched[i].name,
            roundScore: 0,
            totalScore: 0,
            jokers: 0,
            connected: true
          });
        }
        startRound(room, 1);
      } else {
        socket.emit('match:waiting', {
          needed: size,
          current: queues[size].length
        });
      }
    });

    socket.on('match:cancel', () => {
      removeFromQueues(socket.id);
      socket.emit('match:cancelled');
    });

    // 2. Özel Oda Kurma & Koda Katılma
    socket.on('room:create', ({ name, maxPlayers }) => {
      leaveCurrentRoom(socket);
      removeFromQueues(socket.id);
      const room = createRoomObj(socket, name, maxPlayers);
      broadcast(room);
    });

    socket.on('room:join', ({ code, name }) => {
      leaveCurrentRoom(socket);
      removeFromQueues(socket.id);
      const cleanCode = String(code || '').trim();
      const room = rooms.get(cleanCode);
      if (!room) return socket.emit('room:error', { message: 'Bu kodla aktif bir oda bulunamadı.' });
      if (room.status !== 'LOBBY') return socket.emit('room:error', { message: 'Bu odada oyun zaten başlamış.' });
      if (room.players.length >= room.maxPlayers) return socket.emit('room:error', { message: 'Oda dolu.' });

      const cleanName = String(name || `Oyuncu ${room.players.length + 1}`).trim().slice(0, 18);
      room.players.push({
        id: socket.id,
        name: cleanName,
        roundScore: 0,
        totalScore: 0,
        jokers: 0,
        connected: true
      });
      socket.join(room.code);
      socket.data.roomCode = room.code;

      if (room.players.length >= room.maxPlayers) {
        startRound(room, 1);
      } else {
        broadcast(room, `${cleanName} odaya katıldı!`);
      }
    });

    socket.on('room:start', () => {
      const room = rooms.get(socket.data.roomCode);
      if (!room || room.status !== 'LOBBY' || room.hostId !== socket.id) return;
      if (room.players.length < 2) {
        return socket.emit('room:error', { message: 'Başlamak için en az 2 oyuncu gerekli.' });
      }
      startRound(room, 1);
    });

    socket.on('room:leave', () => {
      removeFromQueues(socket.id);
      leaveCurrentRoom(socket);
    });

    // 3. Oyun Hamleleri (Yalnızca sıradaki oyuncu yapabilir)
    socket.on('action:spin', () => {
      const room = rooms.get(socket.data.roomCode);
      if (!room || room.status !== 'PLAYING' || room.phase !== 'SPIN') return;
      const player = room.players[room.currentPlayerIndex];
      if (!player || player.id !== socket.id) return;

      const wedgeIdx = Math.floor(Math.random() * WEDGES.length);
      const wedge = WEDGES[wedgeIdx];
      room.lastWedgeIndex = wedgeIdx;

      io.to(room.code).emit('room:wheel_spin', { wedgeIndex: wedgeIdx, playerName: player.name });

      // Çark animasyonu ~2.8 sn sürer; sonucu hemen hesaplayıp yayınla
      if (wedge.type === 'bankrupt') {
        if (player.jokers > 0) {
          player.jokers -= 1;
          room.phase = 'SPIN';
          startTurnTimer(room, TIMERS.SPIN_SEC, 'SPIN');
          broadcast(room, `🛡️ ${player.name} Joker kullandı ve İFLAS'tan kurtuldu!`);
          return;
        }
        player.roundScore = 0;
        advanceTurn(room, `💥 İFLAS! ${player.name} tur puanını kaybetti.`);
        return;
      }

      if (wedge.type === 'pass') {
        if (player.jokers > 0) {
          player.jokers -= 1;
          room.phase = 'SPIN';
          startTurnTimer(room, TIMERS.SPIN_SEC, 'SPIN');
          broadcast(room, `🛡️ ${player.name} Joker kullandı, PAS geçmedi!`);
          return;
        }
        advanceTurn(room, `⏭️ PAS! ${player.name} sırayı devretti.`);
        return;
      }

      if (wedge.type === 'joker') {
        player.jokers += 1;
        room.phase = 'SPIN';
        startTurnTimer(room, TIMERS.SPIN_SEC, 'SPIN');
        broadcast(room, `🃏 ${player.name} JOKER kazandı! Tekrar çevirebilir.`);
        return;
      }

      if (wedge.type === 'surprise') {
        const values = [1000, 1500, 2000, 2500, 3000, 4000];
        const bonus = values[Math.floor(Math.random() * values.length)];
        room.currentSpinValue = bonus;
        room.phase = 'GUESS_CONSONANT';
        startTurnTimer(room, TIMERS.LETTER_SEC, 'GUESS_CONSONANT');
        broadcast(room, `🎁 SÜRPRİZ ${bonus.toLocaleString('tr-TR')}! ${player.name} harf seçiyor (${TIMERS.LETTER_SEC}s).`);
        return;
      }

      room.currentSpinValue = wedge.value;
      room.phase = 'GUESS_CONSONANT';
      startTurnTimer(room, TIMERS.LETTER_SEC, 'GUESS_CONSONANT');
      broadcast(room, `🎡 ${player.name} ${wedge.value.toLocaleString('tr-TR')} Puan tutturdu! Harf seçiyor (${TIMERS.LETTER_SEC}s).`);
    });

    socket.on('action:guess', ({ letter }) => {
      const room = rooms.get(socket.data.roomCode);
      if (!room || room.status !== 'PLAYING') return;
      const player = room.players[room.currentPlayerIndex];
      if (!player || player.id !== socket.id) return;

      const ch = trUpper(letter).slice(0, 1);
      if (!isTrLetter(ch) || room.usedLetters.has(ch)) return;
      const isVowel = VOWELS.has(ch);

      if (isVowel) {
        if (room.phase !== 'SPIN' && room.phase !== 'BUY_VOWEL') return;
        if (player.roundScore < VOWEL_COST) return;
        player.roundScore -= VOWEL_COST;
      } else {
        if (room.phase !== 'GUESS_CONSONANT') return;
      }

      room.usedLetters.add(ch);
      let hits = 0;
      for (const c of room.puzzle.text) {
        if (c === ch) hits++;
      }

      if (hits > 0) {
        room.revealed.add(ch);
        if (!isVowel) {
          player.roundScore += room.currentSpinValue * hits;
        }
        if (checkAllRevealed(room)) {
          finishRound(room, player, true);
          return;
        }
        room.phase = 'SPIN';
        room.currentSpinValue = 0;
        startTurnTimer(room, TIMERS.SPIN_SEC, 'SPIN');
        broadcast(room, `✅ "${ch}" harfinden ${hits} adet açıldı! Sıra hâlâ ${player.name} oyuncusunda.`);
      } else {
        advanceTurn(room, `❌ "${ch}" harfi yok! Sıra diğer oyuncuya geçti.`);
      }
    });

    // Oyuncu "Tahmin Et" penceresini açtığında 20 saniyelik tahmin süresi başlar
    socket.on('action:solve_start', () => {
      const room = rooms.get(socket.data.roomCode);
      if (!room || room.status !== 'PLAYING') return;
      if (room.phase === 'ROUND_OVER' || room.phase === 'GAME_OVER') return;
      const player = room.players[room.currentPlayerIndex];
      if (!player || player.id !== socket.id) return;

      room.solvingPlayerId = player.id;
      startTurnTimer(room, TIMERS.SOLVE_SEC, 'SOLVE');
      broadcast(room, `💡 ${player.name} cümleyi tahmin ediyor (${TIMERS.SOLVE_SEC} saniye)...`);
    });

    socket.on('action:solve_cancel', () => {
      const room = rooms.get(socket.data.roomCode);
      if (!room || room.status !== 'PLAYING') return;
      if (room.solvingPlayerId !== socket.id) return;
      room.solvingPlayerId = null;
      startTurnTimer(room, room.phase === 'GUESS_CONSONANT' ? TIMERS.LETTER_SEC : TIMERS.SPIN_SEC, room.phase);
      broadcast(room, 'Tahmin iptal edildi, oyun devam ediyor.');
    });

    socket.on('action:solve', ({ guess }) => {
      const room = rooms.get(socket.data.roomCode);
      if (!room || room.status !== 'PLAYING') return;
      const player = room.players[room.currentPlayerIndex];
      if (!player || player.id !== socket.id) return;

      const normalizedGuess = trUpper(String(guess || '').trim().replace(/\s+/g, ' '));
      const normalizedAnswer = trUpper(room.puzzle.text.trim().replace(/\s+/g, ' '));
      room.solvingPlayerId = null;

      if (normalizedGuess === normalizedAnswer) {
        finishRound(room, player, false);
      } else {
        advanceTurn(room, `❌ ${player.name} yanlış tahmin etti! Sıra diğer oyuncuya geçti.`);
      }
    });

    socket.on('disconnect', () => {
      removeFromQueues(socket.id);
      leaveCurrentRoom(socket);
    });
  });
}

module.exports = { attachMultiplayer, TIMERS };
