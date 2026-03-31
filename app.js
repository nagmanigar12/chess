const express = require("express");
const socket = require("socket.io");
const http = require("http");
const { Chess } = require("chess.js");
const path = require("path");

const app = express();

const server = http.createServer(app);
const io = socket(server);

let whiteTime = 300; // seconds
let blackTime = 300;
let activeTimer = null;
let activeColor = "w";

const chess = new Chess();
let players = {};
let currentPlayer = 'w';
let gameActive = false;

app.set("view engine", "ejs");
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
   res.render("index", { title: "Chess Game", });
});

io.on("connection", function (uniquesocket) {
   console.log("connected");

   //    uniquesocket.on("disconnect", function(){
   //    console.log("disconnected ")
   // })

   const startClock = () => {
  if (activeTimer) clearInterval(activeTimer);

  activeTimer = setInterval(() => {
    if (!gameActive) return;

    if (activeColor === "w") {
      whiteTime--;
    } else {
      blackTime--;
    }

    io.emit("clockUpdate", { whiteTime, blackTime });

    if (whiteTime <= 0 || blackTime <= 0) {
      clearInterval(activeTimer);
      io.emit("timeOver", activeColor === "w" ? "White" : "Black");
    }
  }, 1000);
};

const switchClock = () => {
  activeColor = chess.turn(); // whose turn now
};


   const updateGameStatus = () => {
  if (players.white && players.black) {
    gameActive = true;
    io.emit("gameStart");
    startClock(); // ⏱️ START CLOCK
  } else {
    gameActive = false;
    io.emit("waiting");
    if (activeTimer) clearInterval(activeTimer);
  }
};

   if (!players.white) {
      players.white = uniquesocket.id;
      uniquesocket.emit("playerRole", "w");
   } else if (!players.black) {
      players.black = uniquesocket.id;
      uniquesocket.emit("playerRole", "b");
   } else {
      uniquesocket.emit("spectatorRole");
   }

   updateGameStatus();

   uniquesocket.on("disconnect", function () {
      if (uniquesocket.id === players.white) {
         delete players.white;
      }
      else if (uniquesocket.id === players.black) {
         delete players.black;
      }
      
    updateGameStatus();

   })

   uniquesocket.on("move", (move) => {

      if (!gameActive) return;

      try {
         if (chess.turn() === 'w' && uniquesocket.id !== players.white) return;
         if (chess.turn() === 'b' && uniquesocket.id !== players.black) return;

         const result = chess.move(move);

         if (result) {
            currentPlayer = chess.turn();
              switchClock(); // ⏱️ correct place

            io.emit("move", move);
            io.emit("boardstate", chess.fen())
         }
         else {
            console.log("Invalid move: ", move);
            uniquesocket.emit("invalidMove", move);
         }
      }
      catch (err) {
         console.log(err);
         uniquesocket.emit("Invalid move: ", move)
      }

//    if (result) {
//   currentPlayer = chess.turn();

//   switchClock(); // ⏱️ SWITCH TIMER

//   io.emit("move", move);
//   io.emit("boardstate", chess.fen());
// }
})

  uniquesocket.on("restartGame", () => {
  if (
    uniquesocket.id !== players.white &&
    uniquesocket.id !== players.black
  )
    return;

  chess.reset();

  whiteTime = 300;
  blackTime = 300;
  activeColor = "w";

  io.emit("boardstate", chess.fen());
  io.emit("resetHistory");
  io.emit("clockUpdate", { whiteTime, blackTime });
  io.emit("gameStart");

  startClock();
});



});

//  uniquesocket.on("hello", function(){
//     //   console.log("hello dear received");
//     io.emit("my shiffo");
//     })



server.listen(3000, function () {
   console.log("listening on port 3000");
})
