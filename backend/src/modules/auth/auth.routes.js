const express = require("express");
const router = express.Router();
const { authenticate } = require("./auth.middleware");
const { register, login, getMe } = require("./auth.controller");

router.post("/register", register);
router.post("/login", login);
router.get("/me", authenticate, getMe);

module.exports = router;