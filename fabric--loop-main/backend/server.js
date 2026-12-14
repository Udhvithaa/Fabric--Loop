require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

// Import routes
const clothingRoutes = require("./routes/clothingRoutes");
const uploadRoutes = require("./routes/uploadRoute");
const authRoutes = require("./routes/authRoutes");
const swapRoutes = require("./routes/swapRoutes");
const donationRoutes = require("./routes/donationRoutes");
const rentalRoutes = require("./routes/rentalRoutes");
const resellRoutes = require("./routes/resellRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
// Connect to the database on Vercel (runs once, then is reused)
let dbPromise;
app.use(async (req, res, next) => {
  if (process.env.VERCEL) {
    dbPromise = dbPromise || connectDB();
    await dbPromise;
  }
  next();
});

// API routes
app.use("/api/clothes", clothingRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/swaps", swapRoutes);
app.use("/api/donations", donationRoutes);
app.use("/api/rentals", rentalRoutes);
app.use("/api/resells", resellRoutes);

// Home route
app.get("/", (req, res) => {
  res.send("Fabric Loop Backend is running!");
});
// Start server (local development only)
if (!process.env.VERCEL) {
  const startServer = async () => {
    await connectDB();
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  };
  startServer();
}

module.exports = app;