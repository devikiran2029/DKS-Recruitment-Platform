const fs = require('fs-extra');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

const DB_PATH = './data/db.json';

function readDB() {
  return fs.readJsonSync(DB_PATH);
}

function writeDB(data) {
  fs.writeJsonSync(DB_PATH, data, { spaces: 2 });
}

function initDB() {
  const defaultDB = {
    company: {
      name: "DKS Technologies",
      logo: "DKS",
      tagline: "Building Tomorrow's Workforce",
      about: "DKS is a leading technology company focused on innovation and talent.",
      website: "https://dks.com",
      industry: "Technology",
      location: "Bangalore, India"
    },
    admins: [
      {
        id: uuidv4(),
        name: "Admin DKS",
        email: "admin@dks.com",
        password: bcrypt.hashSync("DKS@2024", 10),
        role: "super_admin",
        createdAt: new Date().toISOString()
      }
    ],
    jobRoles: [
      {
        id: uuidv4(),
        title: "Full Stack Developer",
        department: "Engineering",
        type: "Full-time",
        experience: "2-5 years",
        skills: ["javascript", "react", "node.js", "sql", "html", "css"],
        description: "Build scalable web applications using modern tech stack.",
        vacancies: 3,
        active: true,
        createdAt: new Date().toISOString()
      },
      {
        id: uuidv4(),
        title: "Data Scientist",
        department: "Data & AI",
        type: "Full-time",
        experience: "3-6 years",
        skills: ["python", "machine learning", "sql", "pandas", "tensorflow"],
        description: "Drive AI-powered insights from complex datasets.",
        vacancies: 2,
        active: true,
        createdAt: new Date().toISOString()
      },
      {
        id: uuidv4(),
        title: "DevOps Engineer",
        department: "Infrastructure",
        type: "Full-time",
        experience: "2-4 years",
        skills: ["docker", "kubernetes", "aws", "linux", "ci/cd", "git"],
        description: "Manage cloud infrastructure and deployment pipelines.",
        vacancies: 1,
        active: true,
        createdAt: new Date().toISOString()
      },
      {
        id: uuidv4(),
        title: "UI/UX Designer",
        department: "Design",
        type: "Full-time",
        experience: "1-3 years",
        skills: ["figma", "css", "html", "user research", "prototyping"],
        description: "Craft beautiful user experiences for DKS products.",
        vacancies: 2,
        active: true,
        createdAt: new Date().toISOString()
      }
    ],
    applications: [],
    notifications: [],
    messages: []
  };
  writeDB(defaultDB);
  return defaultDB;
}

// Application CRUD
function getApplications() {
  return readDB().applications || [];
}

function getApplicationById(id) {
  return getApplications().find(a => a.id === id);
}

function createApplication(data) {
  const db = readDB();
  const app = {
    id: uuidv4(),
    ...data,
    status: 'pending',
    analysisResult: null,
    messages: [],
    appliedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  db.applications.push(app);
  writeDB(db);
  return app;
}

function updateApplication(id, updates) {
  const db = readDB();
  const idx = db.applications.findIndex(a => a.id === id);
  if (idx === -1) return null;
  db.applications[idx] = { ...db.applications[idx], ...updates, updatedAt: new Date().toISOString() };
  writeDB(db);
  return db.applications[idx];
}

// Job Roles CRUD
function getJobRoles(activeOnly = false) {
  const db = readDB();
  return activeOnly ? (db.jobRoles || []).filter(j => j.active) : (db.jobRoles || []);
}

function addJobRole(data) {
  const db = readDB();
  const role = { id: uuidv4(), ...data, active: true, createdAt: new Date().toISOString() };
  db.jobRoles.push(role);
  writeDB(db);
  return role;
}

function updateJobRole(id, updates) {
  const db = readDB();
  const idx = db.jobRoles.findIndex(j => j.id === id);
  if (idx === -1) return null;
  db.jobRoles[idx] = { ...db.jobRoles[idx], ...updates };
  writeDB(db);
  return db.jobRoles[idx];
}

function deleteJobRole(id) {
  const db = readDB();
  const idx = db.jobRoles.findIndex(j => j.id === id);
  if (idx === -1) return false;
  db.jobRoles[idx].active = false;
  writeDB(db);
  return true;
}

// Notifications
function addNotification(data) {
  const db = readDB();
  const notif = { id: uuidv4(), ...data, read: false, createdAt: new Date().toISOString() };
  db.notifications.unshift(notif);
  if (db.notifications.length > 200) db.notifications = db.notifications.slice(0, 200);
  writeDB(db);
  return notif;
}

function getNotifications(target) {
  const db = readDB();
  return (db.notifications || []).filter(n => n.target === target || n.target === 'all');
}

function markNotificationRead(id) {
  const db = readDB();
  const idx = db.notifications.findIndex(n => n.id === id);
  if (idx !== -1) { db.notifications[idx].read = true; writeDB(db); }
}

// Messages
function addMessage(applicationId, data) {
  const db = readDB();
  const app = db.applications.find(a => a.id === applicationId);
  if (!app) return null;
  const msg = { id: uuidv4(), ...data, sentAt: new Date().toISOString() };
  if (!app.messages) app.messages = [];
  app.messages.push(msg);
  writeDB(db);
  return msg;
}

// Company Info
function getCompanyInfo() {
  return readDB().company;
}

function updateCompanyInfo(data) {
  const db = readDB();
  db.company = { ...db.company, ...data };
  writeDB(db);
  return db.company;
}

// Admins
function getAdmins() {
  return readDB().admins || [];
}

function findAdmin(email) {
  return getAdmins().find(a => a.email === email);
}

module.exports = {
  initDB, readDB, writeDB,
  getApplications, getApplicationById, createApplication, updateApplication,
  getJobRoles, addJobRole, updateJobRole, deleteJobRole,
  addNotification, getNotifications, markNotificationRead,
  addMessage,
  getCompanyInfo, updateCompanyInfo,
  getAdmins, findAdmin
};
