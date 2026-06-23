const db = require("../config/db");

// PROFILE
const getProfile = function (req, res) {
  const loggedInUserId = req.user.userId;

  const query = "SELECT xid, username, email FROM Users WHERE xid = ?";

  db.query(query, [loggedInUserId], function (err, result) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    if (result.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({
      message: "Data fetched",
      user: result[0],
    });
  });
};

// update profile
const updateProfile = async function (req, res) {
  const { name, email } = req.body;
  const userId = req.user ? req.user.userId : null;

  if (!name && email === undefined) {
    return res.status(400).json({
      success: false,
      message: "Provide name to update",
    });
  }

  try {
    let query = "UPDATE users SET ";
    const queryParams = [];

    if (name && email !== undefined) {
      query += "username = ?, email = ? ";
      queryParams.push(name, email);
    } else if (name) {
      query += "username = ? ";
      queryParams.push(name);
    } else if (email !== undefined) {
      query += "email = ? ";
      queryParams.push(email);
    }

    query += "WHERE xid = ?";
    queryParams.push(userId);

    const [result] = await db.promise().query(query, queryParams);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// delete account
const deleteAccount = async (req, res) => {
  console.log("MIDDLEWARE SE AAYA HUA USER DATA:", req.user);

  const userId = req.user ? req.user.userId : null;
  console.log("EXTRACTED USER ID:", userId);

  try {
    const query = "DELETE FROM users WHERE xid = ?";

    const [result] = await db.promise().query(query, [userId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Account deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  deleteAccount,
};
