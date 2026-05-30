require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const http = require('http');
const { Server } = require('socket.io');
const fs = require('fs-extra');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Ensure data directories exist
fs.ensureDirSync('./data');
fs.ensureDirSync('./uploads/resumes');
if (!fs.existsSync('./data/db.json')) {
  const { initDB } = require('./backend/models/db');
  initDB();
}

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'frontend/public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use(session({
  secret: process.env.SESSION_SECRET || 'dks-secret-2024',
  
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));

// Template engine - simple EJS-like
app.set('views', path.join(__dirname, 'frontend/views'));
app.set('view engine', 'ejs');

// Routes
const userRoutes = require('./backend/routes/user');
const companyRoutes = require('./backend/routes/company');
const apiRoutes = require('./backend/routes/api');

app.use('/user', userRoutes);
app.use('/company', companyRoutes);
app.use('/api', apiRoutes);

// Home
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend/public', 'index.html'));
});

// Socket.IO for real-time notifications
io.on('connection', (socket) => {
  socket.on('join-room', (roomId) => {
    socket.join(roomId);
  });
  socket.on('disconnect', () => {});
});

// Make io accessible in routes
app.set('io', io);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`\n🚀 DKS Platform running at http://localhost:${PORT}`);
  console.log(`   Company Login: http://localhost:${PORT}/company/login`);
  console.log(`   User Portal:   http://localhost:${PORT}/user\n`);
  console.log(`   Default Admin: admin@dks.com / DKS@2024`);
});

module.exports = { app, io };
