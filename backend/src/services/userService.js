const pool = require("../db");

exports.getUsers = async ({ page = 1, limit = 50 }) => {
  const offset = (page - 1) * limit;

  const result = await pool.query(
    "SELECT id, name FROM users LIMIT $1 OFFSET $2",
    [limit, offset]
  );

  return result.rows;
};