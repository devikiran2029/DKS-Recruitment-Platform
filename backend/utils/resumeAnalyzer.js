// DKS Resume Intelligence Engine

const SKILLS_DB = {
  languages: ["python", "java", "javascript", "typescript", "c++", "c#", "ruby", "go", "rust", "kotlin", "swift", "php", "r", "scala", "perl"],
  frontend: ["react", "vue", "angular", "html", "css", "tailwind", "sass", "next.js", "svelte", "redux", "graphql", "webpack", "figma"],
  backend: ["node.js", "django", "flask", "spring", "express", "fastapi", "laravel", "rails", "asp.net", "rest api"],
  database: ["sql", "mysql", "postgresql", "mongodb", "redis", "sqlite", "oracle", "cassandra", "elasticsearch"],
  data_ml: ["machine learning", "deep learning", "tensorflow", "pytorch", "pandas", "numpy", "scikit-learn", "tableau", "power bi", "spark", "hadoop", "nlp", "computer vision"],
  devops: ["docker", "kubernetes", "aws", "azure", "gcp", "git", "ci/cd", "jenkins", "terraform", "linux", "ansible", "nginx"],
  soft: ["leadership", "communication", "teamwork", "problem solving", "agile", "scrum", "project management", "mentoring", "critical thinking"]
};

const EXPERIENCE_PATTERNS = {
  senior: ["senior", "lead", "principal", "architect", "head of", "director", "manager", "vp", "10+", "9+", "8+", "7+", "6+ years"],
  mid: ["mid-level", "5 years", "4 years", "3 years", "3-5", "4-6", "associate"],
  junior: ["junior", "entry", "fresher", "graduate", "intern", "0-2", "1 year", "2 years", "recent grad"]
};

const EDUCATION_PATTERNS = {
  phd: ["phd", "doctorate", "ph.d"],
  masters: ["masters", "m.tech", "mba", "m.s.", "m.e.", "postgraduate"],
  bachelors: ["bachelor", "b.tech", "b.e.", "b.sc", "undergraduate", "degree"],
  diploma: ["diploma", "certificate course", "polytechnic"]
};

function analyzeResume(resumeText, jobRole) {
  const text = resumeText.toLowerCase();
  const words = text.split(/\s+/);
  const wordCount = words.length;

  // === SKILL EXTRACTION ===
  const foundSkills = {};
  const allFoundSkills = [];
  Object.entries(SKILLS_DB).forEach(([cat, skills]) => {
    foundSkills[cat] = skills.filter(s => text.includes(s.toLowerCase()));
    allFoundSkills.push(...foundSkills[cat]);
  });

  // === JOB ROLE SKILL MATCHING ===
  let roleMatch = { score: 0, matched: [], missing: [], bonus: [] };
  if (jobRole && jobRole.skills) {
    const required = jobRole.skills.map(s => s.toLowerCase());
    roleMatch.matched = required.filter(s => allFoundSkills.includes(s) || text.includes(s));
    roleMatch.missing = required.filter(s => !roleMatch.matched.includes(s));
    roleMatch.score = required.length > 0 ? Math.round((roleMatch.matched.length / required.length) * 100) : 0;
    
    // Bonus skills (related but not required)
    const allPossible = Object.values(SKILLS_DB).flat();
    roleMatch.bonus = allPossible.filter(s => 
      !required.includes(s) && allFoundSkills.includes(s)
    ).slice(0, 8);
  }

  // === EXPERIENCE LEVEL ===
  let experienceLevel = "Entry Level";
  let expScore = 10;
  if (EXPERIENCE_PATTERNS.senior.some(k => text.includes(k))) { experienceLevel = "Senior"; expScore = 30; }
  else if (EXPERIENCE_PATTERNS.mid.some(k => text.includes(k))) { experienceLevel = "Mid-Level"; expScore = 20; }
  else if (EXPERIENCE_PATTERNS.junior.some(k => text.includes(k))) { experienceLevel = "Junior"; expScore = 12; }

  // === EDUCATION ===
  let education = "Not Specified";
  let eduScore = 0;
  if (EDUCATION_PATTERNS.phd.some(k => text.includes(k))) { education = "PhD"; eduScore = 15; }
  else if (EDUCATION_PATTERNS.masters.some(k => text.includes(k))) { education = "Master's"; eduScore = 12; }
  else if (EDUCATION_PATTERNS.bachelors.some(k => text.includes(k))) { education = "Bachelor's"; eduScore = 10; }
  else if (EDUCATION_PATTERNS.diploma.some(k => text.includes(k))) { education = "Diploma"; eduScore = 7; }

  // === CERTIFICATIONS ===
  const certKeywords = ["certified", "certification", "aws certified", "google cloud", "azure certified", "pmp", "cissp", "cfa", "oracle certified", "comptia"];
  const certs = certKeywords.filter(c => text.includes(c));

  // === RESUME QUALITY ===
  const hasEmail = /[\w.-]+@[\w.-]+\.\w+/.test(resumeText);
  const hasPhone = /[\+]?[\d\s\-\(\)]{10,}/.test(resumeText);
  const hasLinkedIn = text.includes("linkedin");
  const hasGitHub = text.includes("github");
  const hasProjects = text.includes("project");
  const hasAchievements = ["award", "achievement", "recognition", "honor", "ranked"].some(k => text.includes(k));
  const hasQuantifiedImpact = /\d+%|\d+ (users|clients|team|projects|systems)/.test(text);

  const qualityScore = [hasEmail, hasPhone, hasLinkedIn, hasGitHub, hasProjects, hasAchievements, hasQuantifiedImpact]
    .filter(Boolean).length * 2;

  // Resume length check
  let resumeLength = "Optimal";
  if (wordCount < 150) resumeLength = "Too Short";
  else if (wordCount > 1200) resumeLength = "Too Long";

  // === FINAL SCORE ===
  const skillScore = Math.min(allFoundSkills.length * 3, 35);
  const matchScore = Math.min(roleMatch.score * 0.2, 20);
  const totalScore = Math.min(skillScore + matchScore + expScore + eduScore + qualityScore, 100);

  // === ELIGIBILITY ===
  let eligibility = "Not Eligible";
  let eligibilityColor = "#ef4444";
  let eligibilityNote = "Resume does not meet minimum requirements for this role.";

  if (totalScore >= 75 && roleMatch.score >= 70) {
    eligibility = "Highly Eligible";
    eligibilityColor = "#10b981";
    eligibilityNote = "Excellent match! Strongly recommend for interview.";
  } else if (totalScore >= 55 && roleMatch.score >= 50) {
    eligibility = "Eligible";
    eligibilityColor = "#3b82f6";
    eligibilityNote = "Good match. Recommend for technical screening.";
  } else if (totalScore >= 35 || roleMatch.score >= 35) {
    eligibility = "Partially Eligible";
    eligibilityColor = "#f59e0b";
    eligibilityNote = "Some gaps found. May need additional screening.";
  }

  // === RECOMMENDATIONS ===
  const recommendations = [];
  if (roleMatch.missing.length > 0) {
    recommendations.push({ type: "skill_gap", text: `Missing key skills: ${roleMatch.missing.slice(0, 3).join(", ")}`, priority: "high" });
  }
  if (!hasQuantifiedImpact) {
    recommendations.push({ type: "improvement", text: "Add quantified achievements (e.g., improved performance by 40%)", priority: "medium" });
  }
  if (!hasGitHub && !hasLinkedIn) {
    recommendations.push({ type: "improvement", text: "Add GitHub/LinkedIn profile links", priority: "low" });
  }
  if (resumeLength !== "Optimal") {
    recommendations.push({ type: "format", text: `Resume is ${resumeLength.toLowerCase()} — aim for 400-800 words`, priority: "medium" });
  }
  if (certs.length === 0) {
    recommendations.push({ type: "improvement", text: "Add relevant certifications to boost credibility", priority: "low" });
  }

  return {
    totalScore,
    eligibility,
    eligibilityColor,
    eligibilityNote,
    roleMatch,
    foundSkills,
    allFoundSkills,
    skillCount: allFoundSkills.length,
    experienceLevel,
    education,
    certs,
    wordCount,
    resumeLength,
    qualityChecks: { hasEmail, hasPhone, hasLinkedIn, hasGitHub, hasProjects, hasAchievements, hasQuantifiedImpact },
    recommendations,
    analyzedAt: new Date().toISOString()
  };
}

module.exports = { analyzeResume, SKILLS_DB };
