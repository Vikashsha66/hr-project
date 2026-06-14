const fs = require('fs/promises');
const path = require('path');
const { PDFParse } = require('pdf-parse');
const mammoth = require('mammoth');

const KNOWN_SKILLS = [
  'javascript', 'typescript', 'node.js', 'nodejs', 'express', 'react', 'angular', 'vue',
  'html', 'css', 'bootstrap', 'python', 'java', 'c++', 'c#', '.net', 'php', 'laravel',
  'sql', 'mysql', 'postgresql', 'sqlite', 'mongodb', 'redis', 'git', 'github', 'docker',
  'kubernetes', 'aws', 'azure', 'linux', 'rest api', 'graphql', 'machine learning',
  'data analysis', 'power bi', 'tableau', 'excel', 'communication', 'leadership',
  'project management', 'agile', 'scrum', 'testing', 'selenium', 'figma'
];

function cleanText(text) {
  return String(text || '')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function extractText(filePath) {
  const extension = path.extname(filePath).toLowerCase();
  const buffer = await fs.readFile(filePath);

  if (extension === '.pdf') {
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      return cleanText(result.text);
    } finally {
      await parser.destroy();
    }
  }
  if (extension === '.docx') {
    const result = await mammoth.extractRawText({ buffer });
    return cleanText(result.value);
  }
  throw new Error('Only PDF and DOCX resumes are supported.');
}

function extractEmail(text) {
  return (text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i) || [''])[0];
}

function extractPhone(text) {
  const matches = text.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,6}/g) || [];
  return matches.map((value) => value.trim()).find((value) => value.replace(/\D/g, '').length >= 10) || '';
}

function extractName(text, fallbackName) {
  const ignored = /resume|curriculum|vitae|profile|email|phone|contact/i;
  const line = text
    .split('\n')
    .map((item) => item.trim())
    .find((item) => item.length >= 3 && item.length <= 60 && !ignored.test(item) && !item.includes('@') && !/\d{4,}/.test(item));
  if (line) return line.replace(/[^a-z .'-]/gi, '').replace(/\s+/g, ' ').trim();
  return fallbackName.replace(/[_-]+/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

function extractSkills(text) {
  const lower = text.toLowerCase();
  const found = KNOWN_SKILLS.filter((skill) => {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(lower);
  });
  return [...new Set(found.map((skill) => (skill === 'nodejs' ? 'node.js' : skill)))];
}

function extractEducation(text) {
  const options = [
    ['PhD', /\b(ph\.?d|doctorate)\b/i],
    ['MCA', /\bm\.?c\.?a\b|master of computer applications/i],
    ['MBA', /\bm\.?b\.?a\b|master of business administration/i],
    ['M.Tech', /\bm\.?\s?tech\b|master of technology/i],
    ['M.Sc', /\bm\.?\s?sc\b|master of science/i],
    ['B.Tech', /\bb\.?\s?tech\b|bachelor of technology/i],
    ['B.E.', /\bb\.?e\.?\b|bachelor of engineering/i],
    ['BCA', /\bb\.?c\.?a\b|bachelor of computer applications/i],
    ['B.Sc', /\bb\.?\s?sc\b|bachelor of science/i],
    ['Bachelor Degree', /\bbachelor'?s? degree\b/i],
    ['Master Degree', /\bmaster'?s? degree\b/i]
  ];
  const found = options.find(([, pattern]) => pattern.test(text));
  return found ? found[0] : '';
}

function extractExperience(text) {
  const values = [];
  const pattern = /(?:experience\s*(?:of|:)?\s*)?(\d+(?:\.\d+)?)\+?\s*(?:years?|yrs?)/gi;
  let match;
  while ((match = pattern.exec(text)) !== null) values.push(Number(match[1]));
  return values.length ? Math.max(...values.filter((value) => value <= 50)) : 0;
}

async function parseResume(filePath, originalName) {
  const text = await extractText(filePath);
  if (!text) throw new Error(`No readable text was found in ${originalName}.`);
  const fallbackName = path.parse(originalName).name;
  return {
    name: extractName(text, fallbackName) || 'Unknown Candidate',
    email: extractEmail(text),
    phone: extractPhone(text),
    skills: extractSkills(text),
    education: extractEducation(text),
    experience: extractExperience(text),
    text
  };
}

module.exports = { parseResume, extractText, extractSkills, extractEducation, extractExperience };
