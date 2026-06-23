const db = require("../config/db");
const jwt = require("jsonwebtoken");

//signup
const signup = async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({
      success: false,
      message: "Please provide username and password",
    });
  }

  try {
    if (email) {
      // Check if email already exists
      const [existingUsers] = await db
        .promise()
        .query("SELECT xid FROM users WHERE email = ?", [email]);

      if (existingUsers.length > 0) {
        return res.status(400).json({
          success: false,
          message: "Already registered this email",
        });
      }
    }

    let uniqueXid = null;
    let isUnique = false;

    while (!isUnique) {
      const randomId = Math.floor(100000000 + Math.random() * 900000000);

      const [rows] = await db
        .promise()
        .query("SELECT xid FROM users WHERE xid = ?", [randomId]);

      if (rows.length === 0) {
        uniqueXid = randomId;
        isUnique = true;
      }
    }

    const insertQuery = `
      INSERT INTO users (xid, username, email, password) 
      VALUES (?, ?, ?, ?)
    `;

    await db
      .promise()
      .query(insertQuery, [uniqueXid, username, email || null, password]);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: {
        xid: uniqueXid,
        username,
        email: email || null,
      },
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(400).json({
        success: false,
        message: "Already registered this email",
      });
    }

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// LOGIN
const login = function (req, res) {
  const { xid, password } = req.body;

  if (!xid || !password) {
    return res.status(400).json({ message: "Plz enter xid and Password" });
  }

  const query = "SELECT * FROM Users WHERE xid = ?";

  db.query(query, [xid], function (err, result) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    if (result.length === 0) {
      return res.status(404).json({ message: "No user found" });
    }

    const user = result[0];

    if (user.password !== password) {
      return res.status(401).json({ message: "Wrong password" });
    }

    const tokenPayload = { userId: user.xid };
    const secretKey = "my_secret_key";
    const token = jwt.sign(tokenPayload, secretKey, { expiresIn: "5d" });

    res.status(200).json({
      message: "Login successful",
      token: token,
      user: {
        xid: user.xid,
        username: user.username,
        email: user.email,
      },
    });
  });
};

module.exports = {
  signup,
  login,
};
