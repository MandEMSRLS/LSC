const service = require("../services/userService");

exports.getUsers = async (req, res) => {
  try {
    const data = await service.getUsers(req.query);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};