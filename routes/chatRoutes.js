const express = require("express");
const router = express.Router();
const chatController = require("../controllers/chatController");
const verifyToken = require("../middleware/authMiddleware");

router.post("/createConversations", verifyToken, chatController.createConversation);
router.get("/messages/:conversationId", verifyToken, chatController.getMessages);
router.get("/conversations", verifyToken, chatController.getConversations);
router.post("/sendMessages", verifyToken, chatController.sendMessage);
router.delete("/conversations/:conversationId", verifyToken, chatController.deleteConversation);

module.exports = router;
