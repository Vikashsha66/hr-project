const { getDatabase } = require('../database/database');

function dashboard(req, res) {
  const db = getDatabase();
  const counts = {
    jobs: db.prepare('SELECT COUNT(*) AS count FROM jobs').get().count,
    resumes: db.prepare('SELECT COUNT(*) AS count FROM candidates').get().count,
    shortlisted: db.prepare("SELECT COUNT(*) AS count FROM resume_scores WHERE status = 'Shortlisted'").get().count,
    review: db.prepare("SELECT COUNT(*) AS count FROM resume_scores WHERE status = 'Review'").get().count,
    rejected: db.prepare("SELECT COUNT(*) AS count FROM resume_scores WHERE status = 'Rejected'").get().count
  };
  const recentCandidates = db.prepare(`
    SELECT c.id, c.name, c.created_at, j.job_title, rs.final_score, rs.status
    FROM candidates c JOIN jobs j ON j.id = c.job_id
    JOIN resume_scores rs ON rs.candidate_id = c.id
    ORDER BY c.created_at DESC LIMIT 6
  `).all();
  const recentJobs = db.prepare(`
    SELECT j.*, COUNT(c.id) AS candidate_count
    FROM jobs j LEFT JOIN candidates c ON c.job_id = j.id
    GROUP BY j.id ORDER BY j.created_at DESC LIMIT 6
  `).all();
  res.render('dashboard/index', { title: 'Dashboard', counts, recentCandidates, recentJobs });
}

module.exports = { dashboard };
