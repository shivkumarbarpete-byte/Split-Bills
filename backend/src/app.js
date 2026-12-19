// Express app setup: middleware and API routes (no server listen here so tests can import it).
const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json());

// Simple health check route
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/auth', require('./routes/authRoutes'));
app.use('/groups', require('./routes/groupRoutes'));

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Global error handler (handles invalid JSON body and unexpected errors)
app.use((err, req, res, _next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON in request body' });
  }
  console.error('Unhandled error:', err.message);
  res.status(500).json({ message: 'Server error' });
});

module.exports = app;
