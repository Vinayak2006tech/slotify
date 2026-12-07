const express = require('express');
const logger = require('./middleware/logger');
const slotRoutes = require('./routes/slotRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Parse incoming JSON request bodies
app.use(express.json());

// Log every incoming request before routes
app.use(logger);

// Root route: API health / welcome message
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to Slotify API',
    version: '1.0.0',
  });
});

// Mount slot routes at /slots
app.use('/slots', slotRoutes);

// 404 handler for any route that does not match above
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
  });
});

// Basic error-handling middleware (4 arguments tells Express this is an error handler)
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
  });
});

// Start the server
app.listen(PORT, () => {
  console.log(`Slotify server running on http://localhost:${PORT}`);
});
