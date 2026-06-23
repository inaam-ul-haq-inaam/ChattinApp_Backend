const express = require("express");
const router = express.Router();
const profileController = require("../controllers/profileController");
const verifyToken = require("../middleware/authMiddleware");

router.get("/profile", verifyToken, profileController.getProfile);
router.put("/updateProfile", verifyToken, profileController.updateProfile);
router.delete("/delete-account", verifyToken, profileController.deleteAccount);

module.exports = router;
