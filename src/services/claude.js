const CLAUDE_API_URL = 'https://api.anthropic.com/v1/messages';
const CLAUDE_MODEL = 'claude-sonnet-4-6';

const GEMINI_MODEL = 'gemini-2.0-flash';
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const MAX_RESUME_CHARS = 10000;

export async function analyzeResume(jobDescription, resume, criteria, apiKey, provider = 'claude') {
  const systemPrompt = `You are an expert HR recruiter and technical hiring manager. Evaluate resumes against job descriptions with precision and objectivity.

Always respond with valid JSON only — no markdown, no explanation, just the raw JSON object.`;

  const userPrompt = buildUserPrompt(jobDescription, resume, criteria);

  const text = provider === 'gemini'
    ? await callGemini(systemPrompt, userPrompt, apiKey)
    : await callClaude(systemPrompt, userPrompt, apiKey);

  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Unexpected response format from AI');

  return JSON.parse(jsonMatch[0]);
}

async function callClaude(systemPrompt, userPrompt, apiKey) {
  const response = await fetch(CLAUDE_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: CLAUDE_MODEL,
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || `Claude API error ${response.status}`);
  }

  const data = await response.json();
  return data.content[0]?.text || '';
}

async function callGemini(systemPrompt, userPrompt, apiKey) {
  const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: { maxOutputTokens: 1024 },
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || `Gemini API error ${response.status}`);
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

function buildUserPrompt(jobDescription, resume, criteria) {
  const criteriaLines = buildCriteriaLines(criteria);

  return `Evaluate this resume against the job description.

JOB DESCRIPTION (${jobDescription.title || 'Untitled'}):
${jobDescription.content}

RESUME (file: ${resume.name}):
${resume.content.slice(0, MAX_RESUME_CHARS)}${resume.content.length > MAX_RESUME_CHARS ? '\n[... truncated ...]' : ''}
${criteriaLines.length > 0 ? `\nADDITIONAL CRITERIA:\n${criteriaLines.join('\n')}` : ''}

Respond with this exact JSON (no other text):
{
  "score": <integer 1–5>,
  "recommendation": "<APPROVE|REVIEW|REJECT>",
  "summary": "<2–3 sentence overall assessment>",
  "strengths": ["<strength>", "<strength>"],
  "gaps": ["<gap or concern>"],
  "highlights": {
    "experience_years": "<estimated total relevant years, e.g. ~4 years>",
    "education": "<highest education level>",
    "top_skills": ["<skill1>", "<skill2>", "<skill3>"]
  }
}

Scoring:
5 = Exceptional – exceeds all key requirements
4 = Strong – meets most requirements, minor gaps
3 = Moderate – meets some requirements, notable gaps
2 = Weak – missing several key requirements
1 = Poor – does not meet core requirements

Auto-decision: score 4–5 → APPROVE, score 3 → REVIEW, score 1–2 → REJECT`;
}

function buildCriteriaLines(criteria) {
  const lines = [];
  if (criteria.requireMinExperience) lines.push(`- Minimum ${criteria.minYears} year(s) of relevant experience required`);
  if (criteria.requireLeadership)    lines.push('- Leadership or management experience is required');
  if (criteria.requireDegree)        lines.push("- Bachelor's degree or higher is required");
  if (criteria.checkGaps)            lines.push('- Flag employment gaps longer than 6 months');
  if (criteria.prioritizeCulture)    lines.push('- Assess and emphasize culture fit indicators');
  if (criteria.remotePreference)     lines.push('- Candidate must demonstrate remote work capability');
  if (criteria.customText?.trim())   lines.push(`- Additional: ${criteria.customText.trim()}`);
  return lines;
}
