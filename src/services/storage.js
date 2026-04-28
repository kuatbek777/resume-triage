const JOBS_KEY = 'resume_triage_jobs';
const API_KEY_KEY = 'resume_triage_api_key';
const GEMINI_KEY_KEY = 'resume_triage_gemini_key';
const PROVIDER_KEY = 'resume_triage_provider';

export function getJobDescriptions() {
  try {
    return JSON.parse(localStorage.getItem(JOBS_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveJobDescription(title, content) {
  const jobs = getJobDescriptions();
  const existing = jobs.find(j => j.content === content);
  if (existing) return existing;

  const newJob = {
    id: Date.now().toString(),
    title: title || `Job – ${new Date().toLocaleDateString()}`,
    content,
    savedAt: new Date().toISOString(),
  };
  jobs.unshift(newJob);
  localStorage.setItem(JOBS_KEY, JSON.stringify(jobs.slice(0, 30)));
  return newJob;
}

export function deleteJobDescription(id) {
  const jobs = getJobDescriptions().filter(j => j.id !== id);
  localStorage.setItem(JOBS_KEY, JSON.stringify(jobs));
}

export function getStoredApiKey() {
  return localStorage.getItem(API_KEY_KEY) || '';
}

export function setStoredApiKey(key) {
  localStorage.setItem(API_KEY_KEY, key);
}

export function getStoredGeminiKey() {
  return localStorage.getItem(GEMINI_KEY_KEY) || '';
}

export function setStoredGeminiKey(key) {
  localStorage.setItem(GEMINI_KEY_KEY, key);
}

export function getStoredProvider() {
  return localStorage.getItem(PROVIDER_KEY) || 'claude';
}

export function setStoredProvider(provider) {
  localStorage.setItem(PROVIDER_KEY, provider);
}
