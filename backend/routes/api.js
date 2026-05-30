const express = require('express');
const router = express.Router();
const db = require('../models/db');

// Public: Get active jobs
router.get('/jobs', (req, res) => {
  res.json({ jobs: db.getJobRoles(true) });
});

// Public: Company info
router.get('/company', (req, res) => {
  res.json({ company: db.getCompanyInfo() });
});

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

module.exports = router;
