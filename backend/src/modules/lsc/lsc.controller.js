
const pool = require("../../db");


// Create LSC
const createLSC = async (req, res) => {
  const client = await pool.connect();

  try {
    const { categories = [], services = [], lsc } = req.body;
    const userId = req.user.id; // from token

    if (!lsc) {
      return res.status(400).json({ error: "LSC data is required" });
    }

    await client.query('BEGIN');

    // Insert into LSC table
    const lscResult = await client.query(
      `INSERT INTO lscs (
        lsc_name,
        date_of_establishment,
        district_id,
        block_id,
        village,
        gp,
        clf_code,
        clf_name,
        clf_formation_date,
        operator_name,
        address,
        staff_count,
        bank_name,
        account_no,
        ifsc,
        branch,
        has_building,
        has_furniture,
        contact_details,
        latitude,
        longitude,
        is_active,
        anchor_id
      )
      VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,
        $11,$12,$13,$14,$15,$16,$17,$18,$19,$20,
        $21,$22,$23
      )
      RETURNING id`,
      [
        lsc.lsc_name,
        lsc.date_of_establishment,
        lsc.district_id,
        lsc.block_id,
        lsc.village,
        lsc.gp,
        lsc.clf_code,
        lsc.clf_name,
        lsc.clf_formation_date,
        lsc.operator_name,
        lsc.address,
        lsc.staff_count,
        lsc.bank_name,
        lsc.account_no,
        lsc.ifsc,
        lsc.branch,
        lsc.has_building,
        lsc.has_furniture,
        lsc.contact_details,
        lsc.latitude,
        lsc.longitude,
        lsc.is_active,
        userId
      ]
    );

    const lscId = lscResult.rows[0].id;

    // ✅ Bulk insert categories (FAST)
    if (categories.length > 0) {
      const categoryValues = categories
        .map((_, i) => `($1, $${i + 2})`)
        .join(',');

      await client.query(
        `INSERT INTO lsc_services_categories (lsc_id, service_categories_item_id)
         VALUES ${categoryValues}`,
        [lscId, ...categories]
      );
    }

    // ✅ Bulk insert services (FAST)
    if (services.length > 0) {
      const serviceValues = services
        .map((_, i) => `($1, $${i + 2})`)
        .join(',');

      await client.query(
        `INSERT INTO lsc_services (lsc_id, service_item_id)
         VALUES ${serviceValues}`,
        [lscId, ...services]
      );
    }

    await client.query('COMMIT');

    res.json({
      message: "LSC created successfully",
      lsc_id: lscId
    });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error creating LSC:', err);
    res.status(500).json({ error: 'Failed to create LSC' });
  } finally {
    client.release();
  }
};


const getlSC = async (req, res) => {
  try {
    const userId = req.user.id; // from token

    const userResult = await pool.query(
      `SELECT role, district_id, block_id FROM users WHERE id = $1`,
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    const { role, district_id, block_id } = userResult.rows[0];

    // ✅ Base query
    let query = `
      SELECT 
        l.id, l.district_id, d.name as district_name,
        l.block_id, b.name as block_name,
        l.gp, l.village, l.lsc_name,
        l.date_of_establishment, l.clf_code, l.clf_name,
        l.clf_formation_date, l.operator_name,
        l.address, l.staff_count,
        l.bank_name, l.account_no, l.ifsc, l.branch,
        l.has_building, l.has_furniture,
        l.contact_details, l.latitude, l.longitude,
        l.is_active, l.block_status, l.block_remarks,
        l.district_status, l.district_remarks,
        l.state_status, l.state_remarks,
        l.anchor_id
      FROM lscs l
      INNER JOIN districts d ON d.id = l.district_id
      INNER JOIN blocks b ON b.id = l.block_id
    `;

    let values = [];

    // ✅ Apply filters based on role
    if (role === "ANCHOR") {
      query += ` WHERE l.anchor_id = $1`;
      values = [userId];
    } else if (role === "BLOCK") {
      query += ` WHERE l.block_id = $1`;
      values = [block_id];
    } else if (role === "DISTRICT") {
      query += ` WHERE l.district_id = $1`;
      values = [district_id];
    } 
    // ADMIN → no filter

    const result = await pool.query(query, values);

    return res.json(result.rows);

  } catch (err) {
    console.error("ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
};

// GET /api/lsc/:id
const getLSCById = async (req, res) => {
  try {
    const { id } = req.params;

    const lscResult = await pool.query(`
      SELECT l.*, d.name AS district_name, b.name AS block_name
      FROM lscs l
      LEFT JOIN districts d ON d.id = l.district_id
      LEFT JOIN blocks b ON b.id = l.block_id
      WHERE l.id = $1
    `, [id]);

    if (lscResult.rows.length === 0) {
      return res.status(404).json({ message: "LSC not found" });
    }

    const lsc = lscResult.rows[0];

    // categories
    const categories = await pool.query(`
      SELECT service_categories_item_id 
      FROM lsc_services_categories 
      WHERE lsc_id = $1
    `, [id]);

    // services
    const services = await pool.query(`
      SELECT service_item_id 
      FROM lsc_services 
      WHERE lsc_id = $1
    `, [id]);

    return res.json({
      ...lsc,
      categories: categories.rows.map(r => r.service_categories_item_id),
      services: services.rows.map(r => r.service_item_id),
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

//update lsc
const updateLSC = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const {
      services = [],
      categories = [],
      ...form
    } = req.body;

    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // ✅ ✅ ALLOWED FIELDS ONLY (VERY IMPORTANT)
      const allowedFields = [
        'district_id',
        'block_id',
        'gp',
        'village',
        'lsc_name',
        'date_of_establishment',
        'clf_code',
        'clf_name',
        'clf_formation_date',
        'operator_name',
        'address',
        'staff_count',
        'bank_name',
        'account_no',
        'ifsc',
        'branch',
        'has_building',
        'has_furniture',
        'contact_details',
        'latitude',
        'longitude',
        'is_active'
      ];

      let updateFields = [];
      let values = [];
      let index = 1;

      for (let key in form) {
        if (allowedFields.includes(key)) {
          updateFields.push(`${key} = $${index}`);
          values.push(form[key]);
          index++;
        }
      }

      // ✅ ADD TRACKING
      updateFields.push(`updated_by = $${index}`);
      values.push(userId);
      index++;

      updateFields.push(`updated_datetime = NOW()`);
      updateFields.push(`block_status = 'PENDING'`);
      updateFields.push(`block_remarks = NULL`);
      updateFields.push(`district_status = 'PENDING'`);
      updateFields.push(`district_remarks = NULL`);
      updateFields.push(`state_status = 'PENDING'`);
      updateFields.push(`state_remarks = NULL`);


      if (updateFields.length > 0) {
        await client.query(
          `UPDATE lscs 
           SET ${updateFields.join(', ')} 
           WHERE id = $${index}`,
          [...values, id]
        );
      }

      // ✅ SERVICES
      await client.query(
        `DELETE FROM lsc_services WHERE lsc_id = $1`,
        [id]
      );

      if (services.length > 0) {
        const serviceValues = services
          .map((s, i) => `($1, $${i + 2})`)
          .join(',');

        await client.query(
          `INSERT INTO lsc_services (lsc_id, service_item_id) VALUES ${serviceValues}`,
          [id, ...services]
        );
      }

      // ✅ CATEGORIES
      await client.query(
        `DELETE FROM lsc_services_categories WHERE lsc_id = $1`,
        [id]
      );

      if (categories.length > 0) {
        const catValues = categories
          .map((c, i) => `($1, $${i + 2})`)
          .join(',');

        await client.query(
          `INSERT INTO lsc_services_categories (lsc_id, service_categories_item_id) VALUES ${catValues}`,
          [id, ...categories]
        );
      }

      await client.query('COMMIT');

      return res.json({
        success: true,
        message: "Successfully updated"
      });

    } catch (err) {
      await client.query('ROLLBACK');
      console.error("ERROR:", err);

      return res.status(500).json({
        error: "Update failed"
      });
    } finally {
      client.release();
    }

  } catch (err) {
    console.error("ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
};


// Update Reject/Approve status (Block/District/State)
const updateStatus = async (req, res) => {
  const { id } = req.params;
  const { status, remarks } = req.body;

  try {
    const userId = req.user.id;

    // ✅ Get role from DB
    const userRes = await pool.query(
      'SELECT role FROM users WHERE id = $1',
      [userId]
    );

    if (userRes.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const role = userRes.rows[0].role;

    let statusColumn = '';
    let remarksColumn = '';

    // ✅ Role-based column mapping
    if (role === 'BLOCK') {
      statusColumn = 'block_status';
      remarksColumn = 'block_remarks';
    } else if (role === 'DISTRICT') {
      statusColumn = 'district_status';
      remarksColumn = 'district_remarks';
    } else if (role === 'ADMIN') {
      statusColumn = 'state_status';
      remarksColumn = 'state_remarks';
    } else {
      return res.status(403).json({ message: 'Unauthorized role' });
    }

    // ✅ Validation: remarks required for rejection
    if (status === 'REJECTED' && !remarks?.trim()) {
      return res.status(400).json({
        message: 'Remarks required for rejection'
      });
    }

    // ✅ Hierarchy check
    if (role === 'DISTRICT') {
      const check = await pool.query(
        'SELECT block_status FROM lscs WHERE id = $1',
        [id]
      );

      if (check.rows[0].block_status !== 'APPROVED') {
        return res.status(400).json({
          message: 'Block must approve first'
        });
      }
    }

    if (role === 'ADMIN') {
      const check = await pool.query(
        'SELECT district_status FROM lscs WHERE id = $1',
        [id]
      );

      if (check.rows[0].district_status !== 'APPROVED') {
        return res.status(400).json({
          message: 'District must approve first'
        });
      }
    }

    // ✅ Update query
    const query = `
      UPDATE lscs
      SET ${statusColumn} = $1,
          ${remarksColumn} = $2
      WHERE id = $3
      RETURNING *
    `;

    const result = await pool.query(query, [
      status,
      remarks || '',
      id
    ]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'LSC not found' });
    }

    res.json({
      success: true,
      message: `${role} ${status}`,
      data: result.rows[0]
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};



module.exports = {
  createLSC, getlSC, getLSCById, updateLSC, updateStatus
};

