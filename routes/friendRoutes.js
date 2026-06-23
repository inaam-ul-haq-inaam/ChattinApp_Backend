const express = require("express");
const router = express.Router();
const friendController = require("../controllers/friendController");
const verifyToken = require("../middleware/authMiddleware");

router.post("/add-friend", verifyToken, friendController.addFriend);
router.post("/delete-friend", verifyToken, friendController.deleteFriend);
router.post("/update-friend-name", verifyToken, friendController.updateFriendName);
router.get("/friends", verifyToken, friendController.getFriends);

module.exports = router;
