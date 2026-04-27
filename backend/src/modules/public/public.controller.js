
const pool = require("../../db");


//get all district Blocks
const getDistrictBlock = async (req, res) => {
  try {
    const districts = await pool.query(
      'SELECT id, name FROM districts ORDER BY name'
    );

    const blocks = await pool.query(
      'SELECT id, name, district_id FROM blocks ORDER BY name'
    );

    res.json({
      districts: districts.rows,
      blocks: blocks.rows,
    });

  } catch (error) {
    console.error('Error fetching data:', error);
    res.status(500).json({ error: 'Server error' });
  }
};


//get district or block by ID
const getDistrictBlockByID = async (req, res) => {
  try {
    const userId = req.user.id; // from token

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

    // ANCHOR USER
    if (role === "ANCHOR") {
      const result = await pool.query(`
        SELECT 
          b.id as block_id,
          b.name as block_name,
          d.id as district_id,
          d.name as district_name
        FROM blocks b
        JOIN districts d ON b.district_id = d.id
        WHERE b.id = $1
      `, [block_id]);

      const row = result.rows[0];

      return res.json({
        type: "block",
        district: {
          id: row.district_id,
          name: row.district_name,
        },
        block: {
          id: row.block_id,
          name: row.block_name,
        },
      });
    }

    //  BLOCK USER
    if (role === "BLOCK") {
      const district = await pool.query(
        `SELECT id, name FROM districts WHERE id = $1`,
        [district_id]
      );

      const blocks = await pool.query(
        `SELECT id, name FROM blocks WHERE id = $1`,
        [block_id]
      );

      return res.json({
        type: "block",
        district: district.rows[0],
        blocks: blocks.rows,
      });
    }

    //  DISTRICT USER
    if (role === "DISTRICT") {
      const district = await pool.query(
        `SELECT id, name FROM districts WHERE id = $1`,
        [district_id]
      );

      const blocks = await pool.query(
        `SELECT id, name FROM blocks WHERE district_id = $1`,
        [district_id]
      );

      return res.json({
        type: "district",
        district: district.rows[0],
        blocks: blocks.rows,
      });
    }

    return res.status(403).json({ error: "Unauthorized" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

// get services by ids
const getServices = async (req, res) => {
  try {
    const { categoryIds } = req.query;

    if (!categoryIds) return res.json([]);

    const idsArray = categoryIds.split(',');

    const result = await pool.query(
      `SELECT id, name
       FROM service_items
       WHERE category_id = ANY($1::uuid[])
       AND is_active = true
       ORDER BY name`,
      [idsArray]
    );

    res.json(result.rows);

  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch services' });
  }
};

//get  all services
const getAllServices = async (req, res) => {
  try {
    const services = await pool.query(
      `select si.id, si.name, si.category_id,sc.name as category_name, sc.category from service_items si
      inner join  service_categories sc on sc.id=si.category_id;`
    );
    res.json({ services: services.rows });
  } catch (error) {
    console.error('Error fetching services:', error);
    res.status(500).json({ error: 'Server error' });
  }
};


const addnewServices = async (req, res) => {
  try {
    let { name, category_id } = req.body; // ✅ NEW FIELD

    // ✅ Validation
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Category name is required' });
    }

    name = name.trim();
    category_id = category_id ? category_id.trim() : null;

    // ✅ Check duplicate (name only OR name + category)
    const existing = await pool.query(
      `SELECT id FROM service_items 
       WHERE LOWER(name) = LOWER($1)`,
      [name]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'services already exists' });
    }

    // ✅ Insert with new column
    const result = await pool.query(
      `INSERT INTO service_items (name, category_id) 
       VALUES ($1, $2) 
       RETURNING *`,
      [name, category_id]
    );

    res.status(201).json(result.rows[0]);

  } catch (err) {
    console.error('Add service error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// update services

// UPDATE SERVICE
const updateService = async (req, res) => {
  try {
    let { id, name } = req.body;

    // ✅ validation
    if (!id || !name || !name.trim()) {
      return res.status(400).json({
        error: 'Service ID and name are required',
      });
    }

    name = name.trim();

    // ✅ check if service exists
    const existing = await pool.query(
      'SELECT id FROM service_items WHERE id = $1',
      [id]
    );

    if (existing.rowCount === 0) {
      return res.status(404).json({
        error: 'Service not found',
      });
    }

    // ✅ update service
    await pool.query(
      'UPDATE service_items SET name = $1 WHERE id = $2',
      [name, id]
    );

    return res.json({
      message: 'Service updated successfully',
    });

  } catch (error) {
    console.error('Update Service Error:', error);
    return res.status(500).json({
      error: 'Internal server error',
    });
  }
};


// DELETE SERVICE
const deleteService = async (req, res) => {
  try {
    const { id } = req.body;

    // ✅ validation
    if (!id) {
      return res.status(400).json({
        error: 'Service ID is required',
      });
    }

    // ✅ check if service exists
    const existing = await pool.query(
      'SELECT id FROM service_items WHERE id = $1',
      [id]
    );

    if (existing.rowCount === 0) {
      return res.status(404).json({
        error: 'Service not found',
      });
    }

    // ✅ delete service
    await pool.query(
      'DELETE FROM service_items WHERE id = $1',
      [id]
    );

    return res.json({
      message: 'Service deleted successfully',
    });

  } catch (error) {
    console.error('Delete Service Error:', error);
    return res.status(500).json({
      error: 'Internal server error',
    });
  }
};


module.exports = {
  getDistrictBlock, getDistrictBlockByID, getServices, getAllServices,addnewServices, updateService, deleteService
};
