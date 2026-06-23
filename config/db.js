// db.js
const mysql = require("mysql2");

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "1234",
  database: "work_db",
});

db.connect(function (err) {
  if (err) {
    console.log("Database connection error: ", err.message);
  } else {
    console.log("Connection Build Success");
  }
});

module.exports = db;
