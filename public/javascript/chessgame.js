const socket = io();

let gameActive = false;

const statusElement = document.createElement("div");
statusElement.innerText = "Waiting for other player...";
statusElement.className =
  "fixed inset-0 flex items-center justify-center text-white text-2xl bg-black/60 z-50";
document.body.appendChild(statusElement);

const playerBadge = document.getElementById("playerBadge");
const turnIndicator = document.getElementById("turnIndicator");
const restartBtn = document.getElementById("restartBtn");
const moveHistoryEl = document.getElementById("moveHistory");

let moveCount = 1;


const chess = new Chess();
const boardElement = document.querySelector('.chessboard');

// socket.emit("hello")
// socket.on("my shiffo", function(){
//       console.log("My Shiffo received")
// })

let draggedPiece = null;
let sourceSquare = null;
let playerRole = null;


const updateTurnIndicator = () => {
  const turn = chess.turn() === "w" ? "White" : "Black";
  turnIndicator.innerText = `Turn: ${turn}`;
};

const addMoveToHistory = (move) => {
  const li = document.createElement("li");

  if (chess.turn() === "b") {
    li.innerText = `${moveCount}. ${move.from} → ${move.to}`;
  } else {
    li.innerText = `... ${move.from} → ${move.to}`;
    moveCount++;
  }

  moveHistoryEl.appendChild(li);
  moveHistoryEl.scrollTop = moveHistoryEl.scrollHeight;
};

restartBtn.addEventListener("click", () => {
  socket.emit("restartGame");

  chess.reset();          // local reset
  updateTurnIndicator(); // turn = White
  renderBoard();
});

const renderBoard = () => {
      const board = chess.board();
      boardElement.innerHTML = "";
      board.forEach((row, rowindex) => {
       row.forEach((square, squareindex) => {
        const squareElement = document.createElement("div");
        squareElement.classList.add("square",
         (rowindex + squareindex) % 2 === 0 ? "light" : "dark"
         );

         squareElement.dataset.row = rowindex;
         squareElement.dataset.col = squareindex;
           

         if (square) {
          const pieceElement = document.createElement("div");
          pieceElement.classList.add("piece", square.color === "w" ? "white" : "black" 
          );
          
           pieceElement.innerText = getPieceUnicode(square);
           pieceElement.draggable = gameActive && playerRole === square.color;

         
           pieceElement.addEventListener("dragstart", (e) => {
            if (pieceElement.draggable) {
               draggedPiece = pieceElement;
               sourceSquare = { row: rowindex, col: squareindex }; 
               e.dataTransfer.setData("text/plain", "");
            }
      });

      pieceElement.addEventListener("dragend", (e) =>{
            draggedPiece = null;
            sourceSquare = null;

      });
      
      squareElement.appendChild(pieceElement);
      };
    
      squareElement.addEventListener("dragover", function (e) {
         e.preventDefault();
      });

      squareElement.addEventListener("drop", function (e) {
         e.preventDefault();
         if (draggedPiece)  {
            const targetSource = {
                  row: parseInt(squareElement.dataset.row),
                  col: parseInt(squareElement.dataset.col),
            };
            handleMove(sourceSquare, targetSource); 
         }
      });
      boardElement.appendChild(squareElement);
      });
   });   

   if(playerRole === 'b'){
      boardElement.classList.add("flipped");
   }
   else{
      boardElement.classList.remove("flipped");
   }
};
    
const handleMove = (source, target) => {
      const move = {
            from: `${String.fromCharCode(97 + source.col)}${8 - source.row}`,
            to: `${String.fromCharCode(97 + target.col)}${8 - target.row}`,
            promotion: "q"
      };

      socket.emit("move", move);
};

const getPieceUnicode = (piece) => {

 const unicodePieces = {
       // Black pieces (Solid)
        p: "♙",
        k: "♔",
        q: "♕",
        r: "♖",
        b: "♗",              
        n: "♘",
        // White pieces (Outline)
        P: "♟",
        K: "♚",
        Q: "♛",
        R: "♜",
        B: "♝",
        N: "♞",
 };
    return unicodePieces[piece.type] || "";   
};
  
socket.on("playerRole", function (role) {
  playerRole = role;
  playerBadge.innerText =
    role === "w" ? "You are: White" : "You are: Black";
  restartBtn.classList.remove("hidden");
  renderBoard();
});

socket.on("spectatorRole", function () {
  playerRole = null;
  playerBadge.innerText = "You are: Spectator";
  restartBtn.classList.add("hidden");
  renderBoard();
});

socket.on("boardstate", function (fen) {
  chess.load(fen);
  updateTurnIndicator();
  renderBoard();
});

socket.on("move", function (move) {
  chess.move(move);
  addMoveToHistory(move);
  updateTurnIndicator();
  renderBoard();
});


socket.on("waiting", () => {
  gameActive = false;

  if (playerRole) {
    statusElement.style.display = "flex";
  } else {
    statusElement.style.display = "none"; // spectator
  }

  renderBoard();
});


socket.on("gameStart", () => {
  gameActive = true;
  statusElement.style.display = "none";
  updateTurnIndicator();
  renderBoard();
});

socket.on("resetHistory", () => {
  moveHistoryEl.innerHTML = "";
  moveCount = 1;

  chess.reset();
  updateTurnIndicator();
  renderBoard();
});



renderBoard();
