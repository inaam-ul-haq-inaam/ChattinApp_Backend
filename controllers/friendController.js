const db = require("../config/db");

// add friend
const addFriend = async (req, res) => {
  const { friendXid, fname } = req.body;
  const userId = req.user ? req.user.userId : null;

  if (!friendXid) {
    return res.status(400).json({
      success: false,
      message: "Please provide friend's xID",
    });
  }

  if (parseInt(userId) === parseInt(friendXid)) {
    return res.status(400).json({
      success: false,
      message: "Cannot add himself",
    });
  }

  try {
    const [userCheck] = await db
      .promise()
      .query("SELECT xid FROM users WHERE xid = ?", [friendXid]);

    if (userCheck.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Invalid ID or user does not exist",
      });
    }

    const [friendCheck] = await db
      .promise()
      .query("SELECT id FROM friends WHERE user_id = ? AND friend_id = ?", [
        userId,
        friendXid,
      ]);

    if (friendCheck.length > 0) {
      return res.status(400).json({
        success: false,
        message: "This user is already your friend",
      });
    }

    const insertQuery =
      "INSERT INTO friends (user_id, friend_id, fname) VALUES (?, ?, ?)";
    await db.promise().query(insertQuery, [userId, friendXid, fname || null]);

    res.status(200).json({
      success: true,
      message: "Friend added successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// delete friend
const deleteFriend = async (req, res) => {
  const { friendXid } = req.body;
  const userId = req.user ? req.user.userId : null;

  if (!friendXid) {
    return res.status(400).json({
      success: false,
      message: "Please provide friend's xID",
    });
  }

  try {
    const query = "DELETE FROM friends WHERE user_id = ? AND friend_id = ?";
    const [result] = await db.promise().query(query, [userId, friendXid]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Friend not found in your friends list",
      });
    }

    res.status(200).json({
      success: true,
      message: "Friend deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// update friend custom name
const updateFriendName = async (req, res) => {
  const { friendXid, fname } = req.body;
  const userId = req.user ? req.user.userId : null;

  if (!friendXid) {
    return res.status(400).json({
      success: false,
      message: "Please provide friend's xID",
    });
  }

  try {
    const query = "UPDATE friends SET fname = ? WHERE user_id = ? AND friend_id = ?";
    await db.promise().query(query, [fname || null, userId, friendXid]);

    res.status(200).json({
      success: true,
      message: "Friend name updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//get friends
const getFriends = async (req, res) => {
  const userId = req.user ? req.user.userId : null;

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized access, token missing",
    });
  }

  try {
    const query = `
      SELECT DISTINCT u.xid, u.username, u.email, f.fname
      FROM friends f
      JOIN users u ON f.friend_id = u.xid
      WHERE f.user_id = ?
    `;

    const [friends] = await db.promise().query(query, [userId]);

    res.status(200).json({
      success: true,
      friends,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  addFriend,
  deleteFriend,
  updateFriendName,
  getFriends,
};
