// authMiddleware.js
const jwt = require("jsonwebtoken");

const verifyToken = function (req, res, next) {
  const authHeader = req.headers["authorization"];

  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Access Denied!" });
  }
  try {
    const secretKey = "my_secret_key";

    const verified = jwt.verify(token, secretKey);

    req.user = verified;

    next();
  } catch (err) {
    return res.status(403).json({ message: "Invalid !" });
  }
};

module.exports = verifyToken;
