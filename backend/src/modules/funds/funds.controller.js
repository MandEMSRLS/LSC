const pool = require("../../db");

const addLscFunds = async (req, res) => {
  try {
    let { lsc_id, amount, date, funds_source_id } = req.body;

    // ✅ Validation
    if (!lsc_id) {
      return res.status(400).json({ error: 'LSC ID is required' });
    }

    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({ error: 'Valid amount is required' });
    }

    if (!date) {
      return res.status(400).json({ error: 'Date is required' });
    }

    //  Clean data
    amount = Number(amount);

    const result = await pool.query(
      `INSERT INTO lscs_funds (lsc_id, funds_source_id, amount, received_date)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [lsc_id, funds_source_id, amount, date]
    );

    res.status(201).json({
      message: 'Funds added successfully',
      data: result.rows[0],
    });

  } catch (err) {
    console.error('Add funds error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

//get all funds source
const getfundsSources = async (req, res) => {
  try {
    const fundsSource = await pool.query(
      `SELECT * from funds_source ORDER BY source_name`);
    res.json({ fundsSources: fundsSource.rows });
  } catch (error) {
    console.error('Error fetching funds sources:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { addLscFunds, getfundsSources };