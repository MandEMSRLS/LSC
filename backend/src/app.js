require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Import Routes
const lscRoutes = require("./modules/lsc/lsc.routes");
const authRoutes = require("./modules/auth/auth.routes");
const dashboardRoutes = require('./modules/dashboard/dashboard.routes');
const publicRoutes = require('./modules/public/public.routes');
const userRoutes = require('./modules/user/user.routes');
const categoriesRoutes = require('./modules/categories/categories.routes');
const fundsRoutes = require('./modules/funds/funds.routes');


// Use Routes
app.use("/api/lsc", lscRoutes);
app.use("/api/auth", authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/user', userRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/funds', fundsRoutes);

// Health check (very useful)
app.get("/", (req, res) => {
  res.send("API is running...");
});

module.exports = app;