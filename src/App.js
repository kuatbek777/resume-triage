import m from 'mithril';
import Header from './components/Header.js';
import JobDescriptionPanel from './components/JobDescriptionPanel.js';
import InstructionsPanel from './components/InstructionsPanel.js';
import ResumeUploadPanel from './components/ResumeUploadPanel.js';
import ResultsPanel from './components/ResultsPanel.js';
import { analyzeResume } from './services/claude.js';
import {
  getJobDescriptions, saveJobDescription,
  getStoredApiKey, getStoredGeminiKey, getStoredProvider,
} from './services/storage.js';

// Shared application state — mutate directly, Mithril redraws on events / manual m.redraw()
export const appState = {
  // Provider selection persisted across sessions
  provider: getStoredProvider(), // 'claude' | 'gemini'

  // API keys: env variable takes priority, then localStorage
  claudeApiKey: (import.meta.env.VITE_CLAUDE_API_KEY || '').trim() || getStoredApiKey(),
  geminiApiKey: (import.meta.env.VITE_GEMINI_API_KEY || '').trim() || getStoredGeminiKey(),

  // Job description
  savedJobDescriptions: getJobDescriptions(),
  selectedJobId: null,
  jobDescriptionText: '',
  jobTitle: '',
  jdTab: 'paste',

  // Uploaded resumes
  resumes: [],

  // Analysis criteria
  criteria: {
    requireMinExperience: false,
    minYears: 3,
    requireLeadership: false,
    requireDegree: false,
    checkGaps: false,
    prioritizeCulture: false,
    remotePreference: false,
    customText: '',
  },

  // Analysis state
  results: [],
  isAnalyzing: false,
  progress: { current: 0, total: 0 },
  error: null,
};

export function currentApiKey() {
  return appState.provider === 'gemini' ? appState.geminiApiKey : appState.claudeApiKey;
}

async function handleAnalyze() {
  const s = appState;
  const apiKey = currentApiKey();
  if (!s.jobDescriptionText.trim() || s.resumes.length === 0 || !apiKey || s.isAnalyzing) return;

  s.isAnalyzing = true;
  s.results = [];
  s.progress = { current: 0, total: s.resumes.length };
  s.error = null;
  m.redraw();

  const jobDescription = { title: s.jobTitle, content: s.jobDescriptionText };

  for (let i = 0; i < s.resumes.length; i++) {
    const resume = s.resumes[i];
    try {
      const analysis = await analyzeResume(jobDescription, resume, s.criteria, apiKey, s.provider);
      s.results.push({ resume, analysis });
    } catch (err) {
      s.results.push({ resume, error: err.message });
    }
    s.progress.current = i + 1;
    m.redraw();
  }

  // Sort by score descending, errors last
  s.results.sort((a, b) => {
    const sa = a.analysis?.score ?? -1;
    const sb = b.analysis?.score ?? -1;
    return sb - sa;
  });

  // Auto-save job description to history if it's new
  if (s.jobDescriptionText.trim() && !s.selectedJobId) {
    const saved = saveJobDescription(s.jobTitle, s.jobDescriptionText);
    s.savedJobDescriptions = getJobDescriptions();
    s.selectedJobId = saved.id;
  }

  s.isAnalyzing = false;
  m.redraw();
}

const App = {
  view() {
    const s = appState;
    const hasJD = s.jobDescriptionText.trim().length > 0;
    const hasResumes = s.resumes.length > 0;
    const hasKey = !!currentApiKey();
    const canAnalyze = hasJD && hasResumes && hasKey && !s.isAnalyzing;

    let btnLabel;
    if (s.isAnalyzing) {
      btnLabel = `Analyzing ${s.progress.current} / ${s.progress.total}…`;
    } else if (!hasKey) {
      btnLabel = `Add ${s.provider === 'gemini' ? 'Gemini' : 'Claude'} API key to analyze`;
    } else if (!hasJD) {
      btnLabel = 'Add a job description';
    } else if (!hasResumes) {
      btnLabel = 'Upload resumes to analyze';
    } else {
      btnLabel = `Analyze ${s.resumes.length} Resume${s.resumes.length !== 1 ? 's' : ''}`;
    }

    return m('div', { class: 'min-h-screen bg-slate-100' }, [
      m(Header),

      m('main', { class: 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6' }, [

        // Three-column setup panels
        m('div', { class: 'grid grid-cols-1 lg:grid-cols-3 gap-6' }, [
          m(JobDescriptionPanel),
          m(InstructionsPanel),
          m(ResumeUploadPanel),
        ]),

        // Error banner
        s.error && m('div', { class: 'p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700' }, s.error),

        // Analyze button
        m('div', { class: 'flex flex-col items-center gap-2' }, [
          m('button', {
            class: [
              'px-10 py-4 rounded-xl font-semibold text-base shadow-md transition-all duration-200',
              canAnalyze
                ? 'bg-indigo-600 text-white hover:bg-indigo-700 hover:shadow-xl active:scale-95 cursor-pointer'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed shadow-none',
            ].join(' '),
            disabled: !canAnalyze,
            onclick: handleAnalyze,
          }, [
            s.isAnalyzing && m('svg', {
              class: 'inline w-4 h-4 mr-2 animate-spin',
              fill: 'none', viewBox: '0 0 24 24',
            }, [
              m('circle', { class: 'opacity-25', cx: '12', cy: '12', r: '10', stroke: 'currentColor', 'stroke-width': '4' }),
              m('path', { class: 'opacity-75', fill: 'currentColor', d: 'M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z' }),
            ]),
            btnLabel,
          ]),
          // Progress bar
          s.isAnalyzing && s.progress.total > 0 && m('div', { class: 'w-64 bg-gray-200 rounded-full h-1.5 overflow-hidden' },
            m('div', {
              class: 'h-full bg-indigo-500 rounded-full transition-all duration-300',
              style: { width: `${(s.progress.current / s.progress.total) * 100}%` },
            })
          ),
        ]),

        // Results
        m(ResultsPanel),
      ]),
    ]);
  },
};

export default App;
