const bcrypt = require('bcryptjs');
const { getDatabase } = require('../database/database');

function showLogin(req, res) {
  res.render('auth/login', { title: 'Admin Login', layout: 'layouts/auth' });
}

function login(req, res) {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!email || !password) {
    req.session.error = 'Email and password are required.';
    return res.redirect('/login');
  }

  const user = getDatabase().prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    req.session.error = 'Invalid email or password.';
    return res.redirect('/login');
  }

  req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
  req.session.success = 'Welcome back.';
  res.redirect('/dashboard');
}

function logout(req, res) {
  req.session.destroy(() => res.redirect('/login'));
}

function showProfile(req, res) {
  const user = getDatabase().prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?').get(req.session.user.id);
  res.render('auth/profile', { title: 'Settings & Profile', user });
}

function updateProfile(req, res) {
  const db = getDatabase();
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const newPassword = String(req.body.new_password || '');

  if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(email)) {
    req.session.error = 'Enter a valid name and email address.';
    return res.redirect('/profile');
  }

  const duplicate = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(email, req.session.user.id);
  if (duplicate) {
    req.session.error = 'That email address is already in use.';
    return res.redirect('/profile');
  }

  if (newPassword && newPassword.length < 6) {
    req.session.error = 'A new password must contain at least 6 characters.';
    return res.redirect('/profile');
  }

  if (newPassword) {
    db.prepare('UPDATE users SET name = ?, email = ?, password = ? WHERE id = ?')
      .run(name, email, bcrypt.hashSync(newPassword, 12), req.session.user.id);
  } else {
    db.prepare('UPDATE users SET name = ?, email = ? WHERE id = ?').run(name, email, req.session.user.id);
  }

  req.session.user = { ...req.session.user, name, email };
  req.session.success = 'Profile updated successfully.';
  res.redirect('/profile');
}

module.exports = { showLogin, login, logout, showProfile, updateProfile };
