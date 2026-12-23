"use strict";

let selectedPlayers = 2;
let selectedMode = "computer";

window.showScreen = function (screenId) {
  document.querySelectorAll(".screen").forEach(screen => {
    screen.classList.remove("active");
  });

  const target = document.getElementById(screenId);

  if (target) {
    target.classList.add("active");
  }
};

window.selectPlayers = function (count, button) {
  selectedPlayers = count;

  button.parentElement.querySelectorAll("button").forEach(btn => {
    btn.classList.remove("selected");
  });

  button.classList.add("selected");
};

window.selectMode = function (mode, button) {
  selectedMode = mode;

  button.parentElement.querySelectorAll("button").forEach(btn => {
    btn.classList.remove("selected");
  });

  button.classList.add("selected");
};

window.startOfflineGame = function () {
  const game = document.getElementById("game");

  game.innerHTML = `
    <button class="back" onclick="showScreen('home')">← EXIT</button>
    <h2>OFFLINE LUDO</h2>
    <p id="turn-info"></p>
    <div id="ludo-board"></div>
    <div class="dice-area">
      <div id="offline-dice">?</div>
      <button id="roll-button" class="play-btn" onclick="rollOfflineDice()">ROLL DICE</button>
    </div>
    <p id="game-info">Roll a 6 to bring your token out.</p>
    <div id="token-options"></div>
  `;

  game.classList.add("active");
  document.querySelectorAll(".screen").forEach(screen => {
    if (screen.id !== "game") screen.classList.remove("active");
  });

  createOfflineBoard();
};

const track = [
  [6,1],[6,2],[6,3],[6,4],[6,5],
  [5,6],[4,6],[3,6],[2,6],[1,6],[0,6],
  [0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],
  [6,9],[6,10],[6,11],[6,12],[6,13],[6,14],
  [7,14],[8,14],[8,13],[8,12],[8,11],[8,10],
  [8,9],[9,8],[10,8],[11,8],[12,8],[13,8],
  [14,8],[14,7],[14,6],[13,6],[12,6],[11,6],
  [10,6],[9,6],[8,5],[8,4],[8,3],[8,2],
  [8,1],[8,0],[7,0],[6,0]
];

const colors = ["red", "green", "yellow", "blue"];
const starts = [0, 13, 26, 39];
const safeSquares = [0, 8, 13, 21, 26, 34, 39, 47];

let players = [];
let currentPlayer = 0;
let diceValue = 0;
let gameLocked = false;

function createOfflineBoard() {
  players = Array.from({ length: selectedPlayers }, (_, i) => ({
    name: ["RED", "GREEN", "YELLOW", "BLUE"][i],
    color: colors[i],
    tokens: [-1, -1, -1, -1],
    finished: 0
  }));

  currentPlayer = 0;
  diceValue = 0;
  gameLocked = false;

  const board = document.getElementById("ludo-board");

  board.innerHTML = "";

  const trackCells = new Set(track.map(([r, c]) => `${r},${c}`));

  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      const cell = document.createElement("div");

      cell.className = "ludo-cell empty";

      if (r < 6 && c < 6) cell.classList.add("red-home");
      if (r < 6 && c > 8) cell.classList.add("green-home");
      if (r > 8 && c > 8) cell.classList.add("yellow-home");
      if (r > 8 && c < 6) cell.classList.add("blue-home");

      if (trackCells.has(`${r},${c}`)) {
        cell.className = "ludo-cell";
      }

      if (r === 7 && c === 7) {
        cell.style.background = "#ffad43";
        cell.textContent = "★";
      }

      board.appendChild(cell);
    }
  }

  renderTokens();
  updateTurn();
}

function renderTokens() {
  const board = document.getElementById("ludo-board");
  if (!board) return;

  board.querySelectorAll(".ludo-token").forEach(token => token.remove());

  players.forEach((player, p) => {
    player.tokens.forEach((position, t) => {
      let r, c;

      if (position === -1) {
        const homes = [
          [[2,2],[2,4],[4,2],[4,4]],
          [[2,10],[2,12],[4,10],[4,12]],
          [[10,10],[10,12],[12,10],[12,12]],
          [[10,2],[10,4],[12,2],[12,4]]
        ];

        [r, c] = homes[p][t];
      } else if (position < 52) {
        [r, c] = track[(starts[p] + position) % 52];
      } else {
        const lane = getHomeLane(p, position - 52);
        [r, c] = lane;
      }

      const cell = board.children[r * 15 + c];

      const token = document.createElement("button");
      token.className = `ludo-token ${player.color}`;
      token.title = `${player.name} token ${t + 1}`;

      token.onclick = () => moveToken(p, t);

      cell.appendChild(token);
    });
  });
}

function getHomeLane(player, step) {
  const lanes = [
    [[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
    [[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],
    [[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]],
    [[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]]
  ];

  return lanes[player][Math.min(step, 5)];
}

window.rollOfflineDice = function () {
  if (gameLocked || diceValue !== 0) return;

  if (selectedMode === "computer" && currentPlayer !== 0) return;

  diceValue = Math.floor(Math.random() * 6) + 1;

  document.getElementById("offline-dice").textContent = diceValue;

  const player = players[currentPlayer];

  const movable = player.tokens
    .map((position, index) => ({ position, index }))
    .filter(token => {
      if (token.position === -1) return diceValue === 6;
      return token.position + diceValue <= 57;
    });

  const info = document.getElementById("game-info");

  if (movable.length === 0) {
    info.textContent = `${player.name}: No valid move.`;

    if (diceValue === 6) {
      diceValue = 0;
      setTimeout(computerTurn, 700);
    } else {
      setTimeout(nextTurn, 700);
    }

    return;
  }

  const options = document.getElementById("token-options");
  options.innerHTML = "";

  movable.forEach(token => {
    const button = document.createElement("button");
    button.textContent = `TOKEN ${token.index + 1}`;
    button.onclick = () => moveToken(currentPlayer, token.index);
    options.appendChild(button);
  });

  if (selectedMode === "computer" && currentPlayer !== 0) {
    const choice = movable[Math.floor(Math.random() * movable.length)];

    setTimeout(() => {
      moveToken(currentPlayer, choice.index);
    }, 700);
  }
};

function moveToken(playerIndex, tokenIndex) {
  if (gameLocked || diceValue === 0 || playerIndex !== currentPlayer) return;

  const player = players[playerIndex];
  const oldPosition = player.tokens[tokenIndex];

  if (oldPosition === -1 && diceValue !== 6) return;

  const newPosition = oldPosition === -1 ? 0 : oldPosition + diceValue;

  if (newPosition > 57) return;

  gameLocked = true;

  player.tokens[tokenIndex] = newPosition;

  if (newPosition === 57) {
    player.finished++;
  }

  if (newPosition < 52) {
    captureTokens(playerIndex, tokenIndex);  }

  renderTokens();

  const info = document.getElementById("game-info");

  if (player.finished === 4) {
    info.textContent = `${player.name} WINS!`;
    document.getElementById("roll-button").disabled = true;
    return;
  }

  const extraTurn = diceValue === 6;
  diceValue = 0;
  document.getElementById("token-options").innerHTML = "";
  gameLocked = false;

  if (extraTurn) {
    info.textContent = `${player.name} rolled a 6! Roll again.`;
    updateTurn();
    computerTurn();
  } else {
    nextTurn();
  }
}

function captureTokens(playerIndex, tokenIndex) {
  const position = players[playerIndex].tokens[tokenIndex];
  const square = (starts[playerIndex] + position) % 52;

  if (safeSquares.includes(square)) return;

  players.forEach((player, p) => {
    if (p === playerIndex) return;

    player.tokens.forEach((otherPosition, t) => {
      if (otherPosition < 0 || otherPosition >= 52) return;

      const otherSquare = (starts[p] + otherPosition) % 52;

      if (otherSquare === square) {
        player.tokens[t] = -1;
      }
    });
  });
}

function nextTurn() {
  currentPlayer = (currentPlayer + 1) % selectedPlayers;
  diceValue = 0;
  updateTurn();
  computerTurn();
}

function computerTurn() {
  if (selectedMode !== "computer" || currentPlayer === 0) return;

  const rollButton = document.getElementById("roll-button");
  if (rollButton) rollButton.disabled = true;

  setTimeout(() => {
    if (diceValue === 0) {
      window.rollOfflineDice();
    }
  }, 800);
}

function updateTurn() {
  const info = document.getElementById("turn-info");
  if (!info) return;

  info.textContent = `${players[currentPlayer].name}'S TURN`;
  info.style.borderLeft = `5px solid ${players[currentPlayer].color}`;

  const rollButton = document.getElementById("roll-button");
  if (rollButton) {
    rollButton.disabled =
      selectedMode === "computer" && currentPlayer !== 0;  }
}

window.createRoom = function () {
  document.getElementById("room-status").textContent =
    "Private online rooms will be enabled after Firebase setup.";
};
/* PRIVATE ROOM MODE SELECTION */

window.privateRoomModes = [];

function togglePrivateMode(mode){

 const index = window.privateRoomModes.indexOf(mode);

 if(index === -1){
  window.privateRoomModes.push(mode);
 }else{
  window.privateRoomModes.splice(index,1);
 }

 document.getElementById('simpleMode')
  .classList.toggle(
   'selected',
   window.privateRoomModes.includes('simple')
  );

 document.getElementById('arrowMode')
  .classList.toggle(
   'selected',
   window.privateRoomModes.includes('arrow')
  );

 document.getElementById('privateError')
  .classList.remove('show');
}

function createPrivateRoom(){

 if(window.privateRoomModes.length === 0){  document.getElementById('privateError')
   .classList.add('show');
  return;
 }

 document.getElementById('privateError')
  .classList.remove('show');

 // Existing room creation function
 createRoom();
}

function joinPrivateRoom(){

 const code = document.getElementById('joinRoomCode').value.trim();

 if(!code){
  alert('Please enter a room code!');
  return;
 }

 alert('Room joining will be connected with Firebase next.');
}
// ===== FIREBASE GOOGLE SIGN-IN =====

window.ludoGoogleLogin = async function () {
  try {
    const provider = new firebase.auth.GoogleAuthProvider();
    const result = await firebase.auth().signInWithPopup(provider);

    console.log("Login successful:", result.user.uid);
    alert("Google Login Successful!");
  } catch (error) {
    console.error("Google Login Error:", error);
    alert("Login Error: " + error.message);
  }
};
// ===== GOOGLE LOGIN BUTTON =====
window.addEventListener("load", function () {
  const profile = document.querySelector(".profile");

  if (!profile) {
    console.log("Profile section not found");
    return;
  }

  const loginBtn = document.createElement("button");
  loginBtn.textContent = "Google Login";
  loginBtn.style.cssText =
    "background:#4285f4;color:white;border:0;padding:10px 14px;border-radius:12px;font-weight:bold;";

  loginBtn.onclick = window.ludoGoogleLogin;
  profile.appendChild(loginBtn);
});
// ===== SCREEN NAVIGATION FIX =====

window.showScreen = function(screenId) {
  const screens = document.querySelectorAll(".screen");

  screens.forEach(screen => {
    screen.classList.remove("active");
  });

  const target = document.getElementById(screenId);

  if (!target) {
    console.error("Screen not found:", screenId);
    return;
  }

  target.classList.add("active");

  // Bottom navigation active state
  document.querySelectorAll(".bottom .nav").forEach(btn => {
    btn.classList.remove("active");
  });

  if (screenId === "home") {
    document.querySelector(".bottom .nav:nth-child(1)")?.classList.add("active");
  }
};
// ===== GOOGLE LOGIN FIX =====

window.ludoGoogleLogin = async function () {
  try {
    if (!window.firebase || !firebase.auth) {
      alert("Firebase Auth SDK load nahi hua!");
      return;
    }

    const provider = new firebase.auth.GoogleAuthProvider();

    const result = await firebase.auth().signInWithPopup(provider);

    alert("Google Login Successful! Welcome " + result.user.displayName);

    console.log("Logged in UID:", result.user.uid);

  } catch (error) {
    console.error("Google Login Error:", error);
    alert("Google Login Error: " + error.message);
  }
};
