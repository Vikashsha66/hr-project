const PDFDocument = require('pdfkit');
const { getDatabase } = require('../database/database');

function reportRows(filters = {}) {
  const values = [];
  const conditions = [];
  if (filters.status) {
    conditions.push('rs.status = ?');
    values.push(filters.status);
  }
  if (filters.job_id) {
    conditions.push('c.job_id = ?');
    values.push(filters.job_id);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  return getDatabase().prepare(`
    SELECT c.id, c.name, c.email, c.phone, c.skills, c.experience, c.education,
      j.job_title, j.department, rs.final_score, rs.status, rs.matched_skills, rs.missing_skills, rs.remarks
    FROM candidates c JOIN jobs j ON j.id = c.job_id
    JOIN resume_scores rs ON rs.candidate_id = c.id
    ${where} ORDER BY rs.final_score DESC, c.name ASC
  `).all(...values);
}

function reports(req, res) {
  const status = String(req.query.status || '');
  const jobId = String(req.query.job_id || '');
  const db = getDatabase();
  const rows = reportRows({ status, job_id: jobId });
  const jobs = db.prepare('SELECT id, job_title FROM jobs ORDER BY job_title').all();
  const skillSummary = db.prepare(`
    SELECT matched_skills FROM resume_scores WHERE matched_skills != ''
  `).all().flatMap((row) => row.matched_skills.split(',').map((skill) => skill.trim()).filter(Boolean));
  const skillCounts = Object.entries(skillSummary.reduce((acc, skill) => {
    acc[skill] = (acc[skill] || 0) + 1;
    return acc;
  }, {})).sort((a, b) => b[1] - a[1]).slice(0, 10);
  res.render('reports/index', { title: 'Reports', rows, jobs, skillCounts, filters: { status, job_id: jobId } });
}

function csvEscape(value) {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function exportCsv(req, res) {
  const rows = reportRows({ status: req.query.status, job_id: req.query.job_id });
  const headers = ['Candidate', 'Email', 'Phone', 'Job', 'Department', 'Experience', 'Education', 'Skills', 'Score', 'Status', 'Matched Skills', 'Missing Skills', 'Remarks'];
  const body = rows.map((row) => [
    row.name, row.email, row.phone, row.job_title, row.department, row.experience,
    row.education, row.skills, row.final_score, row.status, row.matched_skills,
    row.missing_skills, row.remarks
  ].map(csvEscape).join(','));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="candidate-report.csv"');
  res.send(`\uFEFF${headers.join(',')}\n${body.join('\n')}`);
}

function exportPdf(req, res) {
  const rows = reportRows({ status: req.query.status, job_id: req.query.job_id });
  const doc = new PDFDocument({ size: 'A4', margin: 40 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="candidate-report.pdf"');
  doc.pipe(res);
  doc.fontSize(18).text('Local HR Resume Shortlisting Portal', { align: 'center' });
  doc.fontSize(12).text('Candidate Report', { align: 'center' });
  doc.moveDown();
  doc.fontSize(9).fillColor('#444').text(`Generated: ${new Date().toLocaleString()} | Records: ${rows.length}`);
  doc.moveDown();
  rows.forEach((row, index) => {
    if (doc.y > 730) doc.addPage();
    doc.fillColor('#111').fontSize(11).text(`${index + 1}. ${row.name} - ${row.final_score}% (${row.status})`);
    doc.fillColor('#444').fontSize(9).text(`${row.job_title} | ${row.email || 'No email'} | ${row.phone || 'No phone'}`);
    doc.text(`Matched: ${row.matched_skills || 'None'} | Missing: ${row.missing_skills || 'None'}`);
    doc.moveDown(0.7);
  });
  doc.end();
}

module.exports = { reports, exportCsv, exportPdf };
