//server.js
require("dotenv").config();
const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const app = express();

app.use(express.json());

const db = require("./config/db");
const socketMiddleware = require("./middleware/socketMiddleware");
const chatHandler = require("./sockets/chatHandler");

const authRoutes = require("./routes/authRoutes");
const profileRoutes = require("./routes/profileRoutes");
const friendRoutes = require("./routes/friendRoutes");
const chatRoutes = require("./routes/chatRoutes");
const taskRoutes = require("./routes/taskRoutes");
const stickerRoutes = require("./routes/stickerRoutes");

const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
  },
});

app.use(socketMiddleware(io));

// Mount routes
app.use("/api", authRoutes);
app.use("/api", profileRoutes);
app.use("/api", friendRoutes);
app.use("/api", chatRoutes);
app.use("/api/stickers", stickerRoutes);
// app.use("/api/tasks", taskRoutes); // existing route

// Initialize socket handlers
chatHandler(io);

server.listen(8080, function () {
  console.log("Server running on port 8080...");
});
