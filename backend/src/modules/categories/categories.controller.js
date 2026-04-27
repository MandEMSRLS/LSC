const pool = require("../../db");

const addCategory = async (req, res) => {
  try {
    let { name, category } = req.body; // ✅ NEW FIELD

    // ✅ Validation
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Category name is required' });
    }

    name = name.trim();
    category = category ? category.trim() : null;

    // ✅ Check duplicate (name only OR name + category)
    const existing = await pool.query(
      `SELECT id FROM service_categories 
       WHERE LOWER(name) = LOWER($1)`,
      [name]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Category already exists' });
    }

    // ✅ Insert with new column
    const result = await pool.query(
      `INSERT INTO service_categories (name, category) 
       VALUES ($1, $2) 
       RETURNING *`,
      [name, category]
    );

    res.status(201).json(result.rows[0]);

  } catch (err) {
    console.error('Add category error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

const updateCategory = async (req, res) => {
  try {
    let { id, name, category } = req.body; // ✅ NEW FIELD

    // ✅ Validation
    if (!id || !name || !name.trim()) {
      return res.status(400).json({ error: 'ID and name are required' });
    }

    name = name.trim();
    category = category ? category.trim() : null;

    // ✅ Check if category exists
    const existing = await pool.query(
      'SELECT id FROM service_categories WHERE id = $1',
      [id]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }

    // ✅ Check duplicate (same name + same category, exclude current)
    const duplicate = await pool.query(
      `SELECT id FROM service_categories 
       WHERE LOWER(name) = LOWER($1) 
       AND COALESCE(LOWER(category), '') = COALESCE(LOWER($2), '') 
       AND id != $3`,
      [name, category, id]
    );

    if (duplicate.rows.length > 0) {
      return res.status(400).json({ error: 'Category already exists' });
    }

    // ✅ Update (include new column)
    const result = await pool.query(
      `UPDATE service_categories 
       SET name = $1, category = $2 
       WHERE id = $3 
       RETURNING *`,
      [name, category, id]
    );

    res.json(result.rows[0]);

  } catch (err) {
    console.error('Update category error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};


//delete category
// before delete check if any service is assigned to the category, if yes then return error message with count of services assigned to that category
const deleteCategory = async (req, res) => {
  try {
    const { id } = req.body;

    if (!id) {
      return res.status(400).json({ error: 'Category ID is required' });
    }

    //  Check if services exist
    const serviceCheck = await pool.query(
      'SELECT COUNT(*) FROM service_items WHERE category_id = $1',
      [id]
    );

    const serviceCount = parseInt(serviceCheck.rows[0].count);

    if (serviceCount > 0) {
      return res.status(400).json({
        error: `Cannot delete category. ${serviceCount} services are assigned.`,
      });
    }

    // ✅ Delete
    const result = await pool.query(
      'DELETE FROM service_categories WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }

    res.json({ message: 'Category deleted successfully' });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};


//get  all categories
const getCategories = async (req, res) => {
  try {
    const categories = await pool.query(
      `SELECT sc.id, sc.name, sc.category, COUNT(s.id) AS service_count
      FROM service_categories sc
      LEFT JOIN service_items s 
      ON s.category_id = sc.id
      GROUP BY sc.id, sc.name
      ORDER BY sc.name;`);

    res.json({ categories: categories.rows });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Server error' });
  }
};


module.exports = { addCategory, updateCategory, deleteCategory, getCategories };