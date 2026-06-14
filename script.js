const wheelCanvas = document.getElementById('wheel');
const spinButton = document.getElementById('spinButton');
const spinResult = document.getElementById('spinResult');
const categoryName = document.getElementById('categoryName');
const puzzleBoard = document.getElementById('puzzleBoard');
const lettersGrid = document.getElementById('lettersGrid');
const buyVowelButton = document.getElementById('buyVowel');
const solvePuzzleButton = document.getElementById('solvePuzzle');
const roundNumber = document.getElementById('roundNumber');
const bankAmount = document.getElementById('bankAmount');
const logOutput = document.getElementById('logOutput');

const ctx = wheelCanvas.getContext('2d');
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const vowels = new Set(['A', 'E', 'I', 'O', 'U']);
const wheelSegments = [250, 300, 350, 400, 450, 500, 600, -1, -2];

const puzzles = [
  { category: 'Phrase', answer: 'A PIECE OF CAKE' },
  { category: 'Thing', answer: 'SHINING STAR' },
  { category: 'Place', answer: 'TROPICAL ISLAND' },
  { category: 'Event', answer: 'FAMILY REUNION' },
  { category: 'Person', answer: 'WORLD CHAMPION' },
];

let currentPuzzle = null;
let revealed = [];
let currentSpin = null;
let bank = 0;
let round = 1;
let hasSpun = false;

function drawWheel() {
  const center = wheelCanvas.width / 2;
  const radius = center - 10;
  const segmentAngle = (Math.PI * 2) / wheelSegments.length;

  wheelSegments.forEach((value, index) => {
    const startAngle = index * segmentAngle;
    const endAngle = startAngle + segmentAngle;
    ctx.beginPath();
    ctx.moveTo(center, center);
    ctx.arc(center, center, radius, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = index % 2 === 0 ? '#1e4a79' : '#2f5f9d';
    ctx.fill();
    ctx.strokeStyle = '#0a1930';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(startAngle + segmentAngle / 2);
    ctx.fillStyle = '#f8f0d6';
    ctx.font = 'bold 18px Inter';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const label = value === -1 ? 'BANKRUPT' : value === -2 ? 'LOSE A TURN' : '$' + value;
    ctx.fillText(label, radius - 20, 0);
    ctx.restore();
  });

  ctx.fillStyle = '#f7a92c';
  ctx.beginPath();
  ctx.moveTo(center + radius + 10, center);
  ctx.lineTo(center + radius + 35, center - 14);
  ctx.lineTo(center + radius + 35, center + 14);
  ctx.closePath();
  ctx.fill();
}

function choosePuzzle() {
  currentPuzzle = puzzles[(round - 1) % puzzles.length];
  revealed = currentPuzzle.answer.split('').map(char => (char === ' ' ? ' ' : '_'));
  categoryName.textContent = currentPuzzle.category;
  roundNumber.textContent = round;
  updateBoard();
}

function updateBoard() {
  puzzleBoard.innerHTML = '';
  revealed.forEach((char) => {
    const tile = document.createElement('div');
    tile.className = 'letter-tile';
    tile.textContent = char === ' ' ? '\u00A0' : char;
    puzzleBoard.appendChild(tile);
  });
}

function appendLog(message) {
  const entry = document.createElement('div');
  entry.textContent = message;
  logOutput.prepend(entry);
}

function resetLetters() {
  lettersGrid.innerHTML = '';
  letters.forEach((letter) => {
    const button = document.createElement('button');
    button.className = 'letter-button';
    button.textContent = letter;
    button.dataset.letter = letter;
    button.addEventListener('click', () => onLetterClick(letter, button));
    lettersGrid.appendChild(button);
  });
}

function onLetterClick(letter, button) {
  if (!hasSpun) return;
  if (button.disabled) return;

  const isVowel = vowels.has(letter);
  if (isVowel && currentSpin !== -2) {
    appendLog(`You must buy a vowel before guessing ${letter}.`);
    return;
  }

  if (!isVowel && currentSpin <= 0) {
    appendLog('Spin the wheel before guessing a consonant.');
    return;
  }

  button.disabled = true;
  button.classList.add('selected');

  const answer = currentPuzzle.answer;
  let hits = 0;
  for (let i = 0; i < answer.length; i++) {
    if (answer[i] === letter) {
      revealed[i] = letter;
      hits += 1;
    }
  }

  if (hits === 0) {
    appendLog(`No ${letter}. Turn lost.`);
    nextTurn();
    return;
  }

  if (currentSpin > 0) {
    bank += currentSpin * hits;
    bankAmount.textContent = bank;
    appendLog(`Found ${hits} ${letter}(s). Earned $${currentSpin * hits}.`);
  } else {
    appendLog(`Vowel ${letter} purchased and placed.`);
  }

  updateBoard();
  hasSpun = false;
  currentSpin = null;
  spinResult.textContent = 'Value: -';
  buyVowelButton.disabled = bank < 100;

  if (!revealed.includes('_')) {
    appendLog(`Puzzle solved! Final bank: $${bank}. Starting next round.`);
    round += 1;
    bank = 0;
    bankAmount.textContent = bank;
    choosePuzzle();
    resetLetters();
  }
}

function nextTurn() {
  hasSpun = false;
  currentSpin = null;
  spinResult.textContent = 'Value: -';
  buyVowelButton.disabled = bank < 100;
}

function spinWheel() {
  if (hasSpun) {
    appendLog('You already spun. Guess a letter first.');
    return;
  }

  const spinIndex = Math.floor(Math.random() * wheelSegments.length);
  currentSpin = wheelSegments[spinIndex];
  const segmentAngle = (Math.PI * 2) / wheelSegments.length;
  const targetAngle = spinIndex * segmentAngle + segmentAngle / 2;
  const rotation = 10 * Math.PI + targetAngle;

  wheelCanvas.style.transition = 'transform 4s cubic-bezier(0.25, 0.1, 0.25, 1)';
  wheelCanvas.style.transform = `rotate(${rotation}rad)`;
  setTimeout(() => {
    wheelCanvas.style.transition = 'none';
    wheelCanvas.style.transform = `rotate(${targetAngle}rad)`;
  }, 4000);

  hasSpun = true;
  const display = currentSpin === -1 ? 'BANKRUPT' : currentSpin === -2 ? 'LOSE A TURN' : `$${currentSpin}`;
  spinResult.textContent = `Value: ${display}`;
  appendLog(`Spun: ${display}.`);

  if (currentSpin === -1) {
    bank = 0;
    bankAmount.textContent = bank;
    appendLog('Bankrupt! Your bank has been wiped out.');
    nextTurn();
  } else if (currentSpin === -2) {
    appendLog('Lose a turn! Spin again to continue.');
    nextTurn();
  }
}

function buyVowel() {
  if (bank < 100) {
    appendLog('Not enough money to buy a vowel.');
    return;
  }

  bank -= 100;
  bankAmount.textContent = bank;
  appendLog('Bought a vowel. Choose A, E, I, O, or U.');
  currentSpin = -2;
  hasSpun = true;
  spinResult.textContent = 'Value: Vowel purchase';
  buyVowelButton.disabled = bank < 100;
}

function solvePuzzle() {
  const guess = window.prompt('Enter your solution:').toUpperCase().trim();
  if (!guess) return;

  if (guess === currentPuzzle.answer) {
    appendLog('Correct! Puzzle solved.');
    revealed = currentPuzzle.answer.split('');
    updateBoard();
    round += 1;
    bank = 0;
    bankAmount.textContent = bank;
    choosePuzzle();
    resetLetters();
  } else {
    appendLog(`Incorrect solution: ${guess}. Turn lost.`);
    nextTurn();
  }
}

spinButton.addEventListener('click', spinWheel);
buyVowelButton.addEventListener('click', buyVowel);
solvePuzzleButton.addEventListener('click', solvePuzzle);

window.addEventListener('load', () => {
  drawWheel();
  choosePuzzle();
  resetLetters();
  buyVowelButton.disabled = bank < 100;
  appendLog('Welcome! Spin the wheel to start your first guess.');
});
