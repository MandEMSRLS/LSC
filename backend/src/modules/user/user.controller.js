//  function can be used by   admin, district, block to create users.

const pool = require("../../db");
const bcrypt = require("bcrypt");


//before create check from which i role it comes. and do the inset accordingly.
const createUser = async (req, res) => {
  const { name, email, password, district_id, block_id, role } = req.body;
  const userId = req.user.id;

  let finalName = "";

  if(role === "DISTRICT") finalName = "District Admin";
  if(role === "BLOCK") finalName = "Block Admin";
  if(role === "ANCHOR") finalName  = "LSC Anchor";

  const normalizedEmail = email?.toLowerCase().trim(); // convert email to lower case and trim whitespace

  //  Basic validation
  if (!normalizedEmail || !password) {
    return res.status(400).json({
      error: "Email and password are required",
    });
  }

  try {
    // Get current user's role
    const userResult = await pool.query(
      "SELECT role FROM users WHERE id = $1",
      [userId]);

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    const currentRole = userResult.rows[0].role;

    //  ADMIN → must provide district
    if (currentRole === "ADMIN") {
    
      if (!district_id) {
        return res.status(400).json({
          error: "District is required",
        });
      }
    }

    //  DISTRICT → must provide district + block
    if (currentRole === "DISTRICT") {
     
      if (!district_id || !block_id) {
        return res.status(400).json({
          error: "District and Block are required",
        });
      }
    }

    //  BLOCK → must provide district + block
    if (currentRole === "BLOCK") {
     
      if (!district_id || !block_id) {
        return res.status(400).json({
          error: "District and Block are required",
        });
      }
    }

    //  Check if user already exists
    const existing = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [normalizedEmail]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({
        error: "User already exists",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert into PostgreSQL
    const result = await pool.query(
      `INSERT INTO users (name, email, password, district_id, block_id, role)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, email, district_id, block_id, role`,
      [finalName, normalizedEmail, hashedPassword, district_id || null, block_id || null, role || null]
    );

    return res.status(201).json({
      success: true,
      user: result.rows[0],
    });

  } catch (err) {
    console.error("CREATE USER ERROR:", err);

    return res.status(500).json({
      error: "Server error",
    });
  }
};


const getAllUsers = async (req, res) => {
  try {
    const userId = req.user.id;

    //  Get current user info
    const userResult = await pool.query(
      `SELECT role, district_id, block_id 
       FROM users 
       WHERE id = $1`,
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    const { role, district_id, block_id } = userResult.rows[0];

    let whereClause = '';
    let params = [];

    //  ADMIN → get ALL users (no filter)
    if (role === "ADMIN") {
      whereClause = `WHERE u.role <> $1 `; 
      params = ["ADMIN"];
    }

    //  DISTRICT → only BLOCK users in same district
    else if (role === "DISTRICT") {
      whereClause = `WHERE u.role = $1 AND u.district_id = $2`;
      params = ["BLOCK", district_id];
    }

    //  BLOCK → only ANCHOR users in same block
    else if (role === "BLOCK") {
      whereClause = `WHERE u.role = $1 AND u.block_id = $2`;
      params = ["ANCHOR", block_id];
    }

    else {
      return res.status(403).json({ error: "Unauthorized role" });
    }

    //  Single query (optimized)
    const result = await pool.query(
      `SELECT 
        u.id AS user_id,
        u.name, 
        u.email, 
        u.phone, 
        u.role, 
        u.is_active,
        u.district_id, 
        d.name AS "districtName",
        u.block_id,
        b.name AS "blockName"
      FROM users u 
      LEFT JOIN districts d ON d.id = u.district_id 
      LEFT JOIN blocks b ON b.id = u.block_id
      ${whereClause}
      ORDER BY u.name`,
      params
    );

    return res.json({
      users: result.rows,
    });

  } catch (error) {
    console.error('Error fetching data:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

const resetPassword = async (req, res) => {
  const { user_id, password } = req.body;

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
      "UPDATE users SET password = $1 WHERE id = $2 RETURNING id",
      [hashedPassword, user_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    return res.json({ success: true });
  } catch (error) {
    console.error("Error resetting password:", error);
    return res.status(500).json({ error: "Server error" });
  }
};

const deleteUser = async (req, res) => {
  const { user_id } = req.body;

  try {
    if (!user_id) {
      return res.status(400).json({ error: "User ID is required" });
    }

    // ✅ Check if user exists
    const existingUser = await pool.query(
      "SELECT id, is_active FROM users WHERE id = $1",
      [user_id]
    );

    if (existingUser.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    const currentStatus = existingUser.rows[0].is_active;

    // ✅ Toggle status
    const newStatus = !currentStatus;

    await pool.query(
      "UPDATE users SET is_active = $1 WHERE id = $2",
      [newStatus, user_id]
    );

    return res.json({
      success: true,
      message: newStatus
        ? "User activated successfully"
        : "User deactivated successfully",
      is_active: newStatus, // optional (useful for frontend)
    });

  } catch (error) {
    console.error("Error updating user status:", error);
    return res.status(500).json({ error: "Server error" });
  }
};

module.exports = { createUser, getAllUsers, resetPassword, deleteUser };