require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const logger = require('./middleware/logger');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/auth');
const slotRoutes = require('./routes/slotRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS and parse incoming JSON request bodies
app.use(cors());
app.use(express.json());

// Log every incoming request before routes
app.use(logger);

// Serve static frontend files from /public
app.use(express.static(path.join(__dirname, 'public')));

// API health / welcome endpoint
app.get('/api', (req, res) => {
  res.json({
    message: 'Welcome to Slotify API',
    version: '1.0.0',
  });
});

// Mount auth and slot routes
app.use('/auth', authRoutes);
app.use('/slots', slotRoutes);

// 404 handler for any route that does not match above
app.use((req, res) => {
  res.status(404).json({
    message: 'Route not found',
  });
});

// Global error-handling middleware
app.use(errorHandler);

// Connect to MongoDB first, then start listening
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Slotify server running on http://localhost:${PORT}`);
  });
});
