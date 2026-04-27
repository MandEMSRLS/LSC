const pool = require("../../db");


//admin dashboard
const getAdminDashboard = async (req, res) => {
  try {
    // BASIC COUNTS
    const districts = await pool.query('SELECT COUNT(*) FROM districts');
    const blocks = await pool.query('SELECT COUNT(*) FROM blocks');
    const lscs = await pool.query('SELECT id, is_active FROM lscs');
    const services = await pool.query('SELECT id FROM service_items');
    const lscServices = await pool.query('SELECT lsc_id, service_item_id FROM lsc_services');
    const totalAnchor= await pool.query("SELECT count(*) FROM users WHERE role='ANCHOR' and is_active = true");

    const lscList = lscs.rows;
    const lscServiceList = lscServices.rows;
    const serviceList = services.rows;
    const activeLSCs = lscList.filter(l => l.is_active).length;
    const inactiveLSCs = lscList.length - activeLSCs;
    const lscWithServices = new Set(lscServiceList.map(ls => ls.lsc_id));
    const serviceUsed = new Set(lscServiceList.map(ls => ls.service_item_id));

    const stats = {
      districts: Number(districts.rows[0].count),
      blocks: Number(blocks.rows[0].count),
      totalLSCs: lscList.length,
      activeLSCs,
      inactiveLSCs,
      services: serviceList.length,
      totalAnchor: totalAnchor.rows[0].count,
    };

    res.json({ stats });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

//anchor dashboard
const getAnchorDashboard = async (req, res) => {
  try {

    const userId = req.user.id;

    // BASIC COUNTS
    const district_block = await pool.query(`select u.district_id, d.name as district_name,u.block_id, b.name as block_name from users u
    inner join districts d on u.district_id=d.id
    inner join blocks b on u.block_id=b.id 
    where u.id=$1`, [userId]);

    //lsc counts for the anchor(Active, Inactive, Total)
    const lscs = await pool.query(`SELECT 
    COUNT(*) OVER() AS total_lsc,
    COUNT(*) FILTER (WHERE is_active = true) OVER() AS active_lsc,
    COUNT(*) FILTER (WHERE is_active = false) OVER() AS inactive_lsc
    FROM lscs l
    WHERE l.anchor_id = $1`, [userId]);

    const stats = {
      district_block: district_block.rows[0] || {},
      lscs: lscs.rows[0]?.total_lsc || 0,
      activeLSCs: lscs.rows[0]?.active_lsc || 0,
      inactiveLSCs: lscs.rows[0]?.inactive_lsc || 0,
    };

    res.json({ stats });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

//block dashboard
const getBlockDashboard = async (req, res) => {
  try {

    const userId = req.user.id;

    // BASIC COUNTS
    const district_block = await pool.query(`select u.district_id, d.name as district_name,u.block_id, b.name as block_name from users u
    inner join districts d on u.district_id=d.id
    inner join blocks b on u.block_id=b.id 
    where u.id=$1`, [userId]);

    const data = district_block.rows[0];
    const block_id = data.block_id;

    //lsc counts for the anchor(Active, Inactive, Total)
    const lscs = await pool.query(`SELECT 
    COUNT(*) OVER() AS total_lsc,
    COUNT(*) FILTER (WHERE is_active = true) OVER() AS active_lsc,
    COUNT(*) FILTER (WHERE is_active = false) OVER() AS inactive_lsc
    FROM lscs l
    WHERE l.block_id = $1`, [block_id]);

    const stats = {
      district_block: district_block.rows[0],
      lscs: lscs.rows[0].total_lsc,
      activeLSCs: lscs.rows[0].active_lsc,
      inactiveLSCs: lscs.rows[0].inactive_lsc,

    };

    res.json({ stats });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

//district dashboard
const getDistrictDashboard = async (req, res) => {
  try {

    const userId = req.user.id;

    // BASIC COUNTS
    const district_block = await pool.query(`select u.district_id, d.name as district_name,u.block_id, b.name as block_name from users u
    inner join districts d on u.district_id=d.id
    LEFT join blocks b on u.block_id=b.id 
    where u.id=$1`, [userId]);

    const data = district_block.rows[0];
    const district_id = data.district_id;

    // count all anchor in that district
    const lscs = await pool.query(`SELECT 
    COUNT(*) OVER() AS total_lsc,
    COUNT(*) FILTER (WHERE is_active = true) OVER() AS active_lsc,
    COUNT(*) FILTER (WHERE is_active = false) OVER() AS inactive_lsc
    FROM lscs l
    WHERE l.district_id = $1`, [district_id]);

    const Totalblock=await pool.query(`select count(*) as total_block from blocks where district_id=$1;`, [district_id]);   
      
    const stats = {
      district_block: district_block.rows[0],
      lscs: lscs.rows[0].total_lsc,
      activeLSCs: lscs.rows[0].active_lsc,
      inactiveLSCs: lscs.rows[0].inactive_lsc,
      totalBlocks: Totalblock.rows[0].total_block,
    };

    res.json({ stats });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { getAdminDashboard, getAnchorDashboard, getBlockDashboard, getDistrictDashboard };