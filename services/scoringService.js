const STOP_WORDS = new Set([
  'and', 'the', 'with', 'for', 'from', 'that', 'this', 'will', 'are', 'our', 'you',
  'your', 'have', 'has', 'job', 'role', 'work', 'team', 'skills', 'required', 'preferred',
  'candidate', 'experience', 'years', 'looking', 'into', 'using', 'must', 'should'
]);

function splitSkills(value) {
  return String(value || '')
    .split(/[,;\n|]/)
    .map((skill) => skill.trim().toLowerCase())
    .filter(Boolean);
}

function containsPhrase(text, phrase) {
  const normalizedText = ` ${String(text).toLowerCase().replace(/[^a-z0-9+#.]+/g, ' ')} `;
  const normalizedPhrase = phrase.toLowerCase().replace(/[^a-z0-9+#.]+/g, ' ').trim();
  return normalizedPhrase && normalizedText.includes(` ${normalizedPhrase} `);
}

function getKeywords(description) {
  const counts = {};
  String(description || '').toLowerCase().match(/[a-z][a-z0-9+#.]{2,}/g)?.forEach((word) => {
    if (!STOP_WORDS.has(word)) counts[word] = (counts[word] || 0) + 1;
  });
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([word]) => word);
}

function ratioScore(matches, total, weight) {
  if (!total) return weight;
  return (matches / total) * weight;
}

function scoreResume(job, candidate) {
  const resumeText = `${candidate.text} ${candidate.skills.join(' ')}`.toLowerCase();
  const required = splitSkills(job.required_skills);
  const preferred = splitSkills(job.preferred_skills);
  const matchedRequired = required.filter((skill) => containsPhrase(resumeText, skill));
  const missingRequired = required.filter((skill) => !containsPhrase(resumeText, skill));
  const matchedPreferred = preferred.filter((skill) => containsPhrase(resumeText, skill));

  const requiredSkillScore = ratioScore(matchedRequired.length, required.length, 50);
  const preferredSkillScore = ratioScore(matchedPreferred.length, preferred.length, 15);

  const minimumExperience = Number(job.min_experience) || 0;
  const candidateExperience = Number(candidate.experience) || 0;
  const experienceScore = minimumExperience === 0
    ? 15
    : Math.min(candidateExperience / minimumExperience, 1) * 15;

  const educationRequired = String(job.education || '').trim();
  const educationScore = !educationRequired
    ? 10
    : containsPhrase(`${candidate.education} ${candidate.text}`, educationRequired) ? 10 : 0;

  const keywords = getKeywords(job.job_description);
  const matchedKeywords = keywords.filter((keyword) => containsPhrase(resumeText, keyword));
  const keywordScore = ratioScore(matchedKeywords.length, keywords.length, 10);

  const finalScore = Math.round((requiredSkillScore + preferredSkillScore + experienceScore + educationScore + keywordScore) * 100) / 100;
  const shortlistMark = Number(job.shortlist_score) || 70;
  const status = finalScore >= shortlistMark ? 'Shortlisted' : finalScore >= 50 ? 'Review' : 'Rejected';

  const reasoning = [
    `${matchedRequired.length}/${required.length || 0} required skills matched`,
    `${matchedPreferred.length}/${preferred.length || 0} preferred skills matched`,
    `${candidateExperience} of ${minimumExperience} required years detected`,
    educationScore ? 'education requirement matched' : 'education requirement not detected',
    `${matchedKeywords.length}/${keywords.length} description keywords matched`
  ].join('; ');

  return {
    required_skill_score: requiredSkillScore,
    preferred_skill_score: preferredSkillScore,
    experience_score: experienceScore,
    education_score: educationScore,
    keyword_score: keywordScore,
    final_score: finalScore,
    matched_skills: [...new Set([...matchedRequired, ...matchedPreferred])].join(', '),
    missing_skills: missingRequired.join(', '),
    status,
    remarks: reasoning
  };
}

module.exports = { scoreResume, splitSkills, getKeywords };
