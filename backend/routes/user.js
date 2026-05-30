const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const db = require('../models/db');
const { extractText } = require('../utils/fileExtractor');

// User portal landing
router.get('/', (req, res) => {
  const company = db.getCompanyInfo();
  const jobs = db.getJobRoles(true);
  res.sendFile(require('path').join(__dirname, '../../frontend/public/user.html'));
});

// API: Get company info for user portal
router.get('/info', (req, res) => {
  const company = db.getCompanyInfo();
  const jobs = db.getJobRoles(true);
  res.json({ company, jobs });
});

// API: Submit application
router.post('/apply', upload.single('resume'), async (req, res) => {
  try {
    const { name, email, phone, linkedin, github, jobRoleId, coverLetter } = req.body;

    if (!name || !email || !phone || !jobRoleId || !req.file) {
      return res.status(400).json({ success: false, message: 'All required fields must be filled.' });
    }

    const jobs = db.getJobRoles(true);
    const job = jobs.find(j => j.id === jobRoleId);
    if (!job) return res.status(404).json({ success: false, message: 'Job role not found.' });

    // Check duplicate
    const existing = db.getApplications().find(a => a.email === email && a.jobRoleId === jobRoleId);
    if (existing) {
      return res.status(409).json({ success: false, message: 'You have already applied for this role.' });
    }

    const resumePath = req.file.path;
    const resumeOriginalName = req.file.originalname;

    const application = db.createApplication({
      name, email, phone, linkedin: linkedin || '', github: github || '',
      jobRoleId, jobTitle: job.title, department: job.department,
      coverLetter: coverLetter || '',
      resumePath, resumeOriginalName,
      status: 'pending'
    });

    // Notify company
    const notif = db.addNotification({
      target: 'company',
      type: 'new_application',
      title: 'New Application Received',
      body: `${name} applied for ${job.title}`,
      applicationId: application.id,
      icon: '📄'
    });

    const io = req.app.get('io');
    io.to('company').emit('notification', notif);

    res.json({ success: true, message: 'Application submitted successfully!', applicationId: application.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
});

// API: Track application status
router.get('/track/:email', (req, res) => {
  const apps = db.getApplications().filter(a => a.email === req.params.email);
  const result = apps.map(a => ({
    id: a.id,
    jobTitle: a.jobTitle,
    status: a.status,
    appliedAt: a.appliedAt,
    messages: a.messages || []
  }));
  res.json({ applications: result });
});

// API: Get user notifications (by email)
router.get('/notifications/:email', (req, res) => {
  const notifs = db.getNotifications('user').filter(n => !n.userEmail || n.userEmail === req.params.email);
  res.json({ notifications: notifs });
});

module.exports = router;
