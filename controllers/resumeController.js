const fs = require('fs/promises');
const { getDatabase } = require('../database/database');
const { parseResume } = require('../services/resumeParser');
const { scoreResume } = require('../services/scoringService');

function showUpload(req, res) {
  const jobs = getDatabase().prepare('SELECT id, job_title, department FROM jobs ORDER BY created_at DESC').all();
  res.render('resumes/upload', { title: 'Upload Resumes', jobs });
}

async function uploadResumes(req, res) {
  const db = getDatabase();
  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(req.body.job_id);
  if (!job) {
    await Promise.all((req.files || []).map((file) => fs.unlink(file.path).catch(() => {})));
    req.session.error = 'Select a valid job opening.';
    return res.redirect('/resumes/upload');
  }
  if (!req.files || req.files.length === 0) {
    req.session.error = 'Select at least one PDF or DOCX resume.';
    return res.redirect('/resumes/upload');
  }

  const insertCandidate = db.prepare(`
    INSERT INTO candidates (job_id, name, email, phone, education, experience, skills, resume_file, resume_text)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertScore = db.prepare(`
    INSERT INTO resume_scores (job_id, candidate_id, required_skill_score, preferred_skill_score,
      experience_score, education_score, keyword_score, final_score, matched_skills, missing_skills, status, remarks)
    VALUES (@job_id, @candidate_id, @required_skill_score, @preferred_skill_score, @experience_score,
      @education_score, @keyword_score, @final_score, @matched_skills, @missing_skills, @status, @remarks)
  `);

  let uploaded = 0;
  const failures = [];
  for (const file of req.files) {
    try {
      const candidate = await parseResume(file.path, file.originalname);
      const score = scoreResume(job, candidate);
      const save = db.transaction(() => {
        const result = insertCandidate.run(
          job.id, candidate.name, candidate.email, candidate.phone, candidate.education,
          candidate.experience, candidate.skills.join(', '), file.filename, candidate.text
        );
        insertScore.run({ ...score, job_id: job.id, candidate_id: result.lastInsertRowid });
      });
      save();
      uploaded += 1;
    } catch (error) {
      failures.push(`${file.originalname}: ${error.message}`);
      await fs.unlink(file.path).catch(() => {});
    }
  }

  if (uploaded) req.session.success = `${uploaded} resume${uploaded === 1 ? '' : 's'} uploaded and scored.`;
  if (failures.length) req.session.error = failures.join(' | ');
  res.redirect(`/jobs/${job.id}/candidates`);
}

module.exports = { showUpload, uploadResumes };
