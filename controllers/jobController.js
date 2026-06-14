const fs = require('fs');
const path = require('path');
const { getDatabase } = require('../database/database');

function normalizeJob(body) {
  return {
    job_title: String(body.job_title || '').trim(),
    department: String(body.department || '').trim(),
    required_skills: String(body.required_skills || '').trim(),
    preferred_skills: String(body.preferred_skills || '').trim(),
    min_experience: Number(body.min_experience) || 0,
    education: String(body.education || '').trim(),
    location: String(body.location || '').trim(),
    job_description: String(body.job_description || '').trim(),
    shortlist_score: Number(body.shortlist_score) || 70
  };
}

function validateJob(job) {
  if (!job.job_title || !job.department || !job.required_skills || !job.job_description) {
    return 'Job title, department, required skills, and description are required.';
  }
  if (job.min_experience < 0 || job.shortlist_score < 0 || job.shortlist_score > 100) {
    return 'Experience and shortlisting percentage must be valid values.';
  }
  return null;
}

function listJobs(req, res) {
  const jobs = getDatabase().prepare(`
    SELECT j.*, COUNT(c.id) AS candidate_count
    FROM jobs j LEFT JOIN candidates c ON c.job_id = j.id
    GROUP BY j.id ORDER BY j.created_at DESC
  `).all();
  res.render('jobs/index', { title: 'Job Openings', jobs });
}

function showCreate(req, res) {
  res.render('jobs/form', { title: 'Add Job Opening', job: {}, action: '/jobs', submitLabel: 'Create Job' });
}

function createJob(req, res) {
  const job = normalizeJob(req.body);
  const error = validateJob(job);
  if (error) {
    req.session.error = error;
    return res.redirect('/jobs/new');
  }
  getDatabase().prepare(`
    INSERT INTO jobs (job_title, department, required_skills, preferred_skills, min_experience, education, location, job_description, shortlist_score)
    VALUES (@job_title, @department, @required_skills, @preferred_skills, @min_experience, @education, @location, @job_description, @shortlist_score)
  `).run(job);
  req.session.success = 'Job opening created successfully.';
  res.redirect('/jobs');
}

function showEdit(req, res) {
  const job = getDatabase().prepare('SELECT * FROM jobs WHERE id = ?').get(req.params.id);
  if (!job) return res.status(404).render('errors/404', { title: 'Job Not Found' });
  res.render('jobs/form', { title: 'Edit Job Opening', job, action: `/jobs/${job.id}/edit`, submitLabel: 'Update Job' });
}

function updateJob(req, res) {
  const job = normalizeJob(req.body);
  const error = validateJob(job);
  if (error) {
    req.session.error = error;
    return res.redirect(`/jobs/${req.params.id}/edit`);
  }
  const result = getDatabase().prepare(`
    UPDATE jobs SET job_title=@job_title, department=@department, required_skills=@required_skills,
    preferred_skills=@preferred_skills, min_experience=@min_experience, education=@education,
    location=@location, job_description=@job_description, shortlist_score=@shortlist_score WHERE id=@id
  `).run({ ...job, id: req.params.id });
  if (!result.changes) return res.status(404).render('errors/404', { title: 'Job Not Found' });
  req.session.success = 'Job opening updated. Existing resume scores were left unchanged.';
  res.redirect('/jobs');
}

function jobCandidates(req, res) {
  const db = getDatabase();
  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(req.params.id);
  if (!job) return res.status(404).render('errors/404', { title: 'Job Not Found' });
  const candidates = db.prepare(`
    SELECT c.*, rs.final_score, rs.status, rs.matched_skills, rs.missing_skills
    FROM candidates c JOIN resume_scores rs ON rs.candidate_id = c.id
    WHERE c.job_id = ? ORDER BY rs.final_score DESC
  `).all(job.id);
  res.render('jobs/candidates', { title: `${job.job_title} Candidates`, job, candidates });
}

function deleteJob(req, res) {
  const db = getDatabase();
  const files = db.prepare('SELECT resume_file FROM candidates WHERE job_id = ?').all(req.params.id);
  const result = db.prepare('DELETE FROM jobs WHERE id = ?').run(req.params.id);
  if (result.changes) {
    files.forEach(({ resume_file }) => {
      const filePath = path.join(__dirname, '..', 'uploads', 'resumes', path.basename(resume_file));
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    });
    req.session.success = 'Job and its candidate records were deleted.';
  } else {
    req.session.error = 'Job opening not found.';
  }
  res.redirect('/jobs');
}

module.exports = { listJobs, showCreate, createJob, showEdit, updateJob, deleteJob, jobCandidates };
