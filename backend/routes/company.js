const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../models/db');
const { requireCompanyAuth } = require('../middleware/auth');
const { extractText } = require('../utils/fileExtractor');
const { analyzeResume } = require('../utils/resumeAnalyzer');
const path = require('path');

// Company Login page
router.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, '../../frontend/public/company-login.html'));
});

// Company Login POST
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  const admin = db.findAdmin(email);
  if (!admin || !bcrypt.compareSync(password, admin.password)) {
    return res.json({ success: false, message: 'Invalid credentials.' });
  }
  req.session.admin = { id: admin.id, name: admin.name, email: admin.email, role: admin.role };
  res.json({ success: true, redirect: '/company/dashboard' });
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/company/login');
});

// Dashboard page
router.get('/dashboard', requireCompanyAuth, (req, res) => {
  res.sendFile(path.join(__dirname, '../../frontend/public/company.html'));
});

// API: Dashboard stats
router.get('/api/stats', requireCompanyAuth, (req, res) => {
  const applications = db.getApplications();
  const jobs = db.getJobRoles();
  const company = db.getCompanyInfo();

  const byStatus = {};
  const byRole = {};
  applications.forEach(a => {
    byStatus[a.status] = (byStatus[a.status] || 0) + 1;
    byRole[a.jobTitle] = (byRole[a.jobTitle] || 0) + 1;
  });

  const recentApps = [...applications]
    .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt))
    .slice(0, 5);

  res.json({
    company,
    admin: req.session.admin,
    stats: {
      total: applications.length,
      pending: (byStatus['pending'] || 0),
      shortlisted: (byStatus['shortlisted'] || 0),
      interview: (byStatus['interview'] || 0),
      rejected: (byStatus['rejected'] || 0),
      selected: (byStatus['selected'] || 0),
      analyzed: applications.filter(a => a.analysisResult).length
    },
    byRole,
    byStatus,
    recentApps: recentApps.map(a => ({
      id: a.id, name: a.name, email: a.email, jobTitle: a.jobTitle,
      status: a.status, appliedAt: a.appliedAt,
      hasAnalysis: !!a.analysisResult
    })),
    activeJobs: jobs.filter(j => j.active).length,
    jobs: jobs
  });
});

// API: All Applications (with filters)
router.get('/api/applications', requireCompanyAuth, (req, res) => {
  let apps = db.getApplications();
  const { role, status, search } = req.query;

  if (role) apps = apps.filter(a => a.jobTitle === role);
  if (status) apps = apps.filter(a => a.status === status);
  if (search) {
    const s = search.toLowerCase();
    apps = apps.filter(a => a.name.toLowerCase().includes(s) || a.email.toLowerCase().includes(s));
  }

  apps.sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt));

  res.json({
    applications: apps.map(a => ({
      id: a.id, name: a.name, email: a.email, phone: a.phone,
      linkedin: a.linkedin, github: a.github,
      jobTitle: a.jobTitle, department: a.department,
      status: a.status, appliedAt: a.appliedAt,
      resumeOriginalName: a.resumeOriginalName,
      resumePath: a.resumePath,
      hasAnalysis: !!a.analysisResult,
      analysisScore: a.analysisResult?.totalScore || null,
      eligibility: a.analysisResult?.eligibility || null,
      messages: a.messages || []
    }))
  });
});

// API: Single application detail
router.get('/api/application/:id', requireCompanyAuth, (req, res) => {
  const app = db.getApplicationById(req.params.id);
  if (!app) return res.status(404).json({ error: 'Not found' });
  res.json({ application: app });
});

// API: Analyze resume
router.post('/api/analyze/:id', requireCompanyAuth, async (req, res) => {
  try {
    const app = db.getApplicationById(req.params.id);
    if (!app) return res.status(404).json({ error: 'Application not found' });

    const jobs = db.getJobRoles();
    const jobRole = jobs.find(j => j.id === app.jobRoleId);

    const text = await extractText(app.resumePath);
    if (!text || text.trim().length < 10) {
      return res.status(400).json({ error: 'Could not extract text from resume. Try uploading TXT format.' });
    }

    const analysis = analyzeResume(text, jobRole);
    db.updateApplication(app.id, { analysisResult: analysis });

    // Add notification
    const notif = db.addNotification({
      target: 'company',
      type: 'analysis_done',
      title: 'Resume Analyzed',
      body: `${app.name}'s resume scored ${analysis.totalScore}/100 — ${analysis.eligibility}`,
      applicationId: app.id,
      icon: '🔍'
    });

    const io = req.app.get('io');
    io.to('company').emit('notification', notif);

    res.json({ success: true, analysis });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// API: Update status
router.post('/api/application/:id/status', requireCompanyAuth, (req, res) => {
  const { status } = req.body;
  const validStatuses = ['pending', 'reviewing', 'shortlisted', 'interview', 'selected', 'rejected'];
  if (!validStatuses.includes(status)) return res.status(400).json({ error: 'Invalid status' });

  const app = db.updateApplication(req.params.id, { status });
  if (!app) return res.status(404).json({ error: 'Not found' });

  // Notify user
  const statusLabels = {
    shortlisted: 'You have been shortlisted! 🎉',
    interview: 'You have been selected for an interview! 🚀',
    selected: 'Congratulations! You are selected! 🏆',
    rejected: 'Unfortunately, your application was not selected at this time.'
  };

  if (statusLabels[status]) {
    const notif = db.addNotification({
      target: 'user',
      type: 'status_update',
      title: `Application Update - ${app.jobTitle}`,
      body: statusLabels[status],
      applicationId: app.id,
      userEmail: app.email,
      icon: status === 'rejected' ? '📋' : '✉️'
    });

    const io = req.app.get('io');
    io.to(`user-${app.email}`).emit('notification', notif);
  }

  res.json({ success: true, application: app });
});

// API: Send message to applicant
router.post('/api/application/:id/message', requireCompanyAuth, (req, res) => {
  const { message, type } = req.body;
  if (!message) return res.status(400).json({ error: 'Message required' });

  const app = db.getApplicationById(req.params.id);
  if (!app) return res.status(404).json({ error: 'Not found' });

  const msg = db.addMessage(req.params.id, {
    from: 'company',
    fromName: `DKS HR - ${req.session.admin.name}`,
    message,
    type: type || 'general'
  });

  // Notify user in real-time
  const notif = db.addNotification({
    target: 'user',
    type: 'message',
    title: `Message from DKS HR`,
    body: message.slice(0, 100),
    applicationId: app.id,
    userEmail: app.email,
    icon: '💬'
  });

  const io = req.app.get('io');
  io.to(`user-${app.email}`).emit('notification', notif);
  io.to(`user-${app.email}`).emit('message', msg);

  res.json({ success: true, message: msg });
});

// API: Job Roles CRUD
router.get('/api/jobs', requireCompanyAuth, (req, res) => {
  res.json({ jobs: db.getJobRoles() });
});

router.post('/api/jobs', requireCompanyAuth, (req, res) => {
  const { title, department, type, experience, skills, description, vacancies } = req.body;
  if (!title || !department) return res.status(400).json({ error: 'Title and department required' });
  const skillsArr = typeof skills === 'string' ? skills.split(',').map(s => s.trim().toLowerCase()) : skills;
  const job = db.addJobRole({ title, department, type: type || 'Full-time', experience: experience || 'Not specified', skills: skillsArr || [], description: description || '', vacancies: parseInt(vacancies) || 1 });

  const notif = db.addNotification({ target: 'all', type: 'new_job', title: 'New Job Posted', body: `${title} - ${department}`, icon: '💼' });
  req.app.get('io').emit('notification', notif);

  res.json({ success: true, job });
});

router.put('/api/jobs/:id', requireCompanyAuth, (req, res) => {
  const { title, department, type, experience, skills, description, vacancies, active } = req.body;
  const skillsArr = skills ? (typeof skills === 'string' ? skills.split(',').map(s => s.trim().toLowerCase()) : skills) : undefined;
  const updates = { title, department, type, experience, description, vacancies: parseInt(vacancies), active };
  if (skillsArr) updates.skills = skillsArr;
  const job = db.updateJobRole(req.params.id, updates);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  res.json({ success: true, job });
});

router.delete('/api/jobs/:id', requireCompanyAuth, (req, res) => {
  db.deleteJobRole(req.params.id);
  res.json({ success: true });
});

// API: Company settings
router.get('/api/settings', requireCompanyAuth, (req, res) => {
  res.json({ company: db.getCompanyInfo() });
});

router.put('/api/settings', requireCompanyAuth, (req, res) => {
  const updated = db.updateCompanyInfo(req.body);
  res.json({ success: true, company: updated });
});

// API: Notifications
router.get('/api/notifications', requireCompanyAuth, (req, res) => {
  const notifs = db.getNotifications('company');
  res.json({ notifications: notifs });
});

router.post('/api/notifications/:id/read', requireCompanyAuth, (req, res) => {
  db.markNotificationRead(req.params.id);
  res.json({ success: true });
});

module.exports = router;
