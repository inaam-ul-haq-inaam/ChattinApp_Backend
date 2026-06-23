const express = require("express");
const router = express.Router();
const stickerController = require("../controllers/stickerController");
const verifyToken = require("../middleware/authMiddleware");

// Route to fetch all stickers from cloudinary
// GET /api/stickers
router.get("/", verifyToken, stickerController.getStickers);

module.exports = router;
