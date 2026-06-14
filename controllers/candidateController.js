const fs = require('fs');
const path = require('path');
const { getDatabase } = require('../database/database');

function listCandidates(req, res) {
  const db = getDatabase();
  const q = String(req.query.q || '').trim();
  const status = String(req.query.status || '').trim();
  const jobId = String(req.query.job_id || '').trim();
  const values = [];
  const conditions = [];

  if (q) {
    const like = `%${q}%`;
    conditions.push('(c.name LIKE ? OR c.email LIKE ? OR c.phone LIKE ? OR c.skills LIKE ? OR j.job_title LIKE ?)');
    values.push(like, like, like, like, like);
  }
  if (status) {
    conditions.push('rs.status = ?');
    values.push(status);
  }
  if (jobId) {
    conditions.push('c.job_id = ?');
    values.push(jobId);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const candidates = db.prepare(`
    SELECT c.*, j.job_title, rs.final_score, rs.status, rs.matched_skills
    FROM candidates c JOIN jobs j ON j.id = c.job_id
    JOIN resume_scores rs ON rs.candidate_id = c.id
    ${where} ORDER BY rs.final_score DESC, c.created_at DESC
  `).all(...values);
  const jobs = db.prepare('SELECT id, job_title FROM jobs ORDER BY job_title').all();
  const title = req.path === '/shortlisted' ? 'Shortlisted Candidates' : 'Candidates';
  res.render('candidates/index', { title, candidates, jobs, filters: { q, status, job_id: jobId } });
}

function shortlisted(req, res) {
  req.query.status = 'Shortlisted';
  return listCandidates(req, res);
}

function candidateDetails(req, res) {
  const candidate = getDatabase().prepare(`
    SELECT c.*, j.job_title, j.department, j.required_skills, j.preferred_skills,
      j.min_experience, j.education AS required_education, j.location,
      rs.required_skill_score, rs.preferred_skill_score, rs.experience_score,
      rs.education_score, rs.keyword_score, rs.final_score, rs.matched_skills,
      rs.missing_skills, rs.status, rs.remarks
    FROM candidates c JOIN jobs j ON j.id = c.job_id
    JOIN resume_scores rs ON rs.candidate_id = c.id WHERE c.id = ?
  `).get(req.params.id);
  if (!candidate) return res.status(404).render('errors/404', { title: 'Candidate Not Found' });
  res.render('candidates/details', { title: candidate.name, candidate });
}

function updateCandidate(req, res) {
  const allowed = ['Shortlisted', 'Review', 'Rejected', 'Interview Scheduled'];
  const status = String(req.body.status || '');
  const remarks = String(req.body.remarks || '').trim();
  if (!allowed.includes(status)) {
    req.session.error = 'Select a valid candidate status.';
    return res.redirect(`/candidates/${req.params.id}`);
  }
  const result = getDatabase().prepare('UPDATE resume_scores SET status = ?, remarks = ? WHERE candidate_id = ?')
    .run(status, remarks, req.params.id);
  req.session[result.changes ? 'success' : 'error'] = result.changes ? 'Candidate status and remarks updated.' : 'Candidate not found.';
  res.redirect(`/candidates/${req.params.id}`);
}

function viewResume(req, res) {
  const candidate = getDatabase().prepare('SELECT resume_file FROM candidates WHERE id = ?').get(req.params.id);
  if (!candidate) return res.status(404).render('errors/404', { title: 'Resume Not Found' });
  const filePath = path.join(__dirname, '..', 'uploads', 'resumes', path.basename(candidate.resume_file));
  if (!fs.existsSync(filePath)) return res.status(404).render('errors/404', { title: 'Resume File Not Found' });
  res.sendFile(filePath);
}

function deleteCandidate(req, res) {
  const db = getDatabase();
  const candidate = db.prepare('SELECT resume_file FROM candidates WHERE id = ?').get(req.params.id);
  if (!candidate) {
    req.session.error = 'Candidate not found.';
    return res.redirect('/candidates');
  }
  db.prepare('DELETE FROM candidates WHERE id = ?').run(req.params.id);
  const filePath = path.join(__dirname, '..', 'uploads', 'resumes', path.basename(candidate.resume_file));
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  req.session.success = 'Candidate record deleted.';
  res.redirect('/candidates');
}

module.exports = { listCandidates, shortlisted, candidateDetails, updateCandidate, viewResume, deleteCandidate };
