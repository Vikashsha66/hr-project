require('dotenv').config();

const fs = require('fs');
const path = require('path');
const express = require('express');
const session = require('express-session');
const expressLayouts = require('express-ejs-layouts');
const { initializeDatabase } = require('./database/database');

const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const jobRoutes = require('./routes/jobRoutes');
const resumeRoutes = require('./routes/resumeRoutes');
const candidateRoutes = require('./routes/candidateRoutes');
const reportRoutes = require('./routes/reportRoutes');

const app = express();
const port = Number(process.env.PORT) || 3000;

fs.mkdirSync(path.join(__dirname, 'uploads', 'resumes'), { recursive: true });
initializeDatabase();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layouts/main');

app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/vendor/bootstrap', express.static(path.join(__dirname, 'node_modules', 'bootstrap', 'dist')));
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'local-academic-portal-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 8 * 60 * 60 * 1000 }
  })
);

app.use((req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  res.locals.currentPath = req.path;
  res.locals.success = req.session.success || null;
  res.locals.error = req.session.error || null;
  delete req.session.success;
  delete req.session.error;
  next();
});

app.use('/', authRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/jobs', jobRoutes);
app.use('/resumes', resumeRoutes);
app.use('/candidates', candidateRoutes);
app.use('/reports', reportRoutes);

app.use((req, res) => {
  res.status(404).render('errors/404', { title: 'Page Not Found' });
});

app.use((err, req, res, next) => {
  console.error(err);
  const message = err.message || 'An unexpected error occurred.';
  if (req.path.startsWith('/resumes/upload')) {
    req.session.error = message;
    return res.redirect('/resumes/upload');
  }
  res.status(err.status || 500).render('errors/500', { title: 'Error', message });
});

app.listen(port, () => {
  console.log(`Local HR Resume Shortlisting Portal running at http://localhost:${port}`);
});

module.exports = app;
