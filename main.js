// Получаем все клетки и элементы управления
const cells = document.querySelectorAll('.cell');
const clickSound = new Audio('click.mp4');
const winSound = new Audio('win.mp4');
const drawSound = new Audio('draw.mp4');
const info = document.getElementById('info');
const restartBtn = document.getElementById('restart');
const resetScoreBtn = document.getElementById('resetScore');

// 🔹 блокируем клетки до выбора режима
cells.forEach(cell => cell.style.pointerEvents = 'none');

// 🔹 функция остановки всех звуков
function stopAllSounds() {
  [clickSound, winSound, drawSound].forEach(sound => {
    sound.pause();
    sound.currentTime = 0;
  });
}

// 🔹 Элементы управления режимом
const pvpBtn = document.getElementById('pvpBtn');
const pveBtn = document.getElementById('pveBtn');
const aiDifficultySelect = document.getElementById('aiDifficulty');

// Изначальные значения
let currentPlayer = 'X';
let board = Array(9).fill('');
let gameActive = true;
let firstPlayer = 'X';
let scoreX = 0;
let scoreO = 0;

// Режим игры и AI
let gameMode = 'PVP'; // 'PVP' или 'PVE'
let aiDifficulty = 'random'; // 'random' или 'minimax'
let humanSymbol = 'X';
let aiSymbol = 'O';

// Возможные выигрышные комбинации
const winCombinations = [
  [0,1,2],[3,4,5],[6,7,8],
  [0,3,6],[1,4,7],[2,5,8],
  [0,4,8],[2,4,6]
];

/* ---------- Основная функция хода ---------- */
function makeMove(index, isAI = false) {
  if (!gameActive || board[index] !== '') return false;

  board[index] = currentPlayer;
  const cell = cells[index];
  cell.textContent = currentPlayer;

  // 🔹 звук клика
  clickSound.currentTime = 0;
  clickSound.play();

  cell.classList.add('show', 'filled');
  requestAnimationFrame(() => cell.classList.add('show'));

  const winner = getWinner();
  if (winner === currentPlayer) {
    highlightWinner();
    info.textContent = `Игрок ${currentPlayer} победил!`;

    // 🔹 звук победы
    winSound.currentTime = 0;
    winSound.play();

    gameActive = false;
    cells.forEach(c => c.style.pointerEvents = 'none');
    return true;
  } else if (winner === 'draw') {
    info.textContent = 'Ничья!';

    // 🔹 звук ничьей
    drawSound.currentTime = 0;
    drawSound.play();

    gameActive = false;
    cells.forEach(c => c.style.pointerEvents = 'none');
    return true;
  }

  // Меняем игрока
  currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
  info.textContent = `Stroke: ${currentPlayer}`;
  updateHints();
  return true;
}

/* ---------- Обработка клика ---------- */
function handleClick(e) {
  const cell = e.target;
  const index = Number(cell.dataset.index);

  if (!gameActive || board[index] !== '') return;
  if (gameMode === 'PVE' && currentPlayer === aiSymbol) return; // блокируем клик, когда ход AI

  makeMove(index);

  if (gameMode === 'PVE' && gameActive && currentPlayer === aiSymbol) {
    setTimeout(() => aiMove(), 300); // ход AI после игрока
  }
}

/* ---------- Проверка победителя ---------- */
function getWinner() {
  for (const combo of winCombinations) {
    const [a,b,c] = combo;
    if (board[a] && board[a] === board[b] && board[b] === board[c]) return board[a];
  }
  if (board.every(cell => cell !== '')) return 'draw';
  return null;
}

/* ---------- Подсветка победной линии ---------- */
function highlightWinner() {
  winCombinations.forEach(combo => {
    const [a,b,c] = combo;
    if (board[a] && board[a] === board[b] && board[b] === board[c]) {
      [a,b,c].forEach(i => cells[i].classList.add('winner'));
      if (board[a] === 'X') {
        scoreX++;
        document.getElementById('scoreX').textContent = scoreX;
      } else {
        scoreO++;
        document.getElementById('scoreO').textContent = scoreO;
      }
    }
  });
}

/* ---------- Подсказки для следующего хода ---------- */
function updateHints() {
  cells.forEach((cell, i) => {
    if (board[i] === '' && gameActive) {
      cell.setAttribute('data-hint', currentPlayer);
    } else {
      cell.removeAttribute('data-hint');
    }
  });
}

/* ---------- Перезапуск игры ---------- */
function restartGame() {
  board.fill('');
  cells.forEach(cell => {
    cell.textContent = '';
    cell.classList.remove('winner', 'show', 'filled');
    cell.style.pointerEvents = 'auto';
    cell.removeAttribute('data-hint');
  });
  firstPlayer = firstPlayer === 'X' ? 'O' : 'X';
  currentPlayer = firstPlayer;
  info.textContent = `Stroke: ${currentPlayer}`;
  gameActive = true;
  updateHints();

  if (gameMode === 'PVE' && currentPlayer === aiSymbol) {
    setTimeout(() => aiMove(), 300);
  }
}

/* ---------- Сброс счёта ---------- */
function resetScore() {
  scoreX = 0;
  scoreO = 0;
  document.getElementById('scoreX').textContent = scoreX;
  document.getElementById('scoreO').textContent = scoreO;
}

/* ---------- AI: Random и Minimax ---------- */
function emptyIndices(boardState) {
  return boardState.map((v,i) => v === '' ? i : null).filter(v => v !== null);
}

function aiMove() {
  if (!gameActive) return;
  let index;
  if (aiDifficulty === 'random') {
    const empties = emptyIndices(board);
    index = empties[Math.floor(Math.random() * empties.length)];
  } else {
    index = minimax(board.slice(), aiSymbol).index;
  }
  if (index !== undefined) makeMove(index, true);
}

function minimax(newBoard, player) {
  const winner = getWinnerBoard(newBoard);
  if (winner === aiSymbol) return { score: 10 };
  if (winner === humanSymbol) return { score: -10 };
  if (winner === 'draw') return { score: 0 };

  const availSpots = emptyIndices(newBoard);
  const moves = [];

  for (let i=0;i<availSpots.length;i++) {
    const idx = availSpots[i];
    const move = { index: idx };
    newBoard[idx] = player;

    if (player === aiSymbol) move.score = minimax(newBoard, humanSymbol).score;
    else move.score = minimax(newBoard, aiSymbol).score;

    newBoard[idx] = '';
    moves.push(move);
  }

  let bestMove;
  if (player === aiSymbol) {
    let bestScore = -Infinity;
    for (let m of moves) if (m.score > bestScore) { bestScore = m.score; bestMove = m; }
  } else {
    let bestScore = Infinity;
    for (let m of moves) if (m.score < bestScore) { bestScore = m.score; bestMove = m; }
  }
  return bestMove;
}

function getWinnerBoard(b) {
  for (const combo of winCombinations) {
    const [a,b1,c] = combo;
    if (b[a] && b[a] === b[b1] && b[b1] === b[c]) return b[a];
  }
  if (b.every(cell => cell !== '')) return 'draw';
  return null;
}

/* ---------- Переключение режима ---------- */
function setModePVP() {
  stopAllSounds(); // 🔹 останавливаем звуки при смене режима
  gameMode = 'PVP';
  pvpBtn.classList.add('active');
  pveBtn.classList.remove('active');
  aiDifficultySelect.disabled = true;
  cells.forEach(cell => cell.style.pointerEvents = 'auto');
  updateHints();
}

function setModePVE() {
  stopAllSounds(); // 🔹 останавливаем звуки при смене режима
  gameMode = 'PVE';
  pveBtn.classList.add('active');
  pvpBtn.classList.remove('active');
  aiDifficultySelect.disabled = false;
  cells.forEach(cell => cell.style.pointerEvents = 'auto');
  humanSymbol = 'X';
  aiSymbol = 'O';
  if (gameActive && currentPlayer === aiSymbol) setTimeout(() => aiMove(), 300);
  updateHints();
}

cells.forEach(cell => cell.addEventListener('click', handleClick));

restartBtn.addEventListener('click', () => {
  stopAllSounds();  // 🔹 останавливаем все звуки
  restartGame();
});

resetScoreBtn.addEventListener('click', () => {
  stopAllSounds();  // 🔹 останавливаем все звуки
  resetScore();
});

pvpBtn.addEventListener('click', () => {
  stopAllSounds();  // 🔹 останавливаем все звуки при смене режима
  setModePVP();
});

pveBtn.addEventListener('click', () => {
  stopAllSounds();  // 🔹 останавливаем все звуки при смене режима
  setModePVE();
});

aiDifficultySelect.addEventListener('change', e => aiDifficulty = e.target.value);

// Показываем подсказки сразу
updateHints();
