import m from 'mithril';
import { appState, currentApiKey } from '../App.js';
import { setStoredApiKey, setStoredGeminiKey, setStoredProvider } from '../services/storage.js';

const PROVIDERS = [
  { id: 'claude', label: 'Claude' },
  { id: 'gemini', label: 'Gemini' },
];

const Header = {
  view() {
    const { provider, claudeApiKey, geminiApiKey } = appState;
    const hasKey = !!currentApiKey();
    const isClaude = provider === 'claude';

    return m('header', { class: 'bg-indigo-700 text-white shadow-md' },
      m('div', { class: 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-6 flex-wrap' }, [

        // Logo + title
        m('div', { class: 'flex items-center gap-3' }, [
          m('svg', { class: 'w-8 h-8 flex-shrink-0', fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
            m('path', {
              'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-width': '1.8',
              d: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
            })
          ),
          m('div', [
            m('h1', { class: 'text-xl font-bold tracking-tight leading-tight' }, 'Resume Triage'),
            m('p', { class: 'text-indigo-200 text-xs leading-tight' }, 'AI-powered candidate screening'),
          ]),
        ]),

        // Right side controls
        m('div', { class: 'flex items-center gap-3 flex-wrap' }, [

          // Provider toggle
          m('div', { class: 'flex items-center bg-indigo-800 rounded-lg p-0.5' },
            PROVIDERS.map(({ id, label }) =>
              m('button', {
                class: [
                  'px-4 py-1.5 text-sm font-medium rounded-md transition-all',
                  provider === id
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-indigo-200 hover:text-white',
                ].join(' '),
                onclick() {
                  appState.provider = id;
                  setStoredProvider(id);
                },
              }, label)
            )
          ),

          // API key input (shows key for active provider)
          m('input', {
            class: 'w-56 px-3 py-1.5 text-sm bg-indigo-800 text-white placeholder-indigo-300 border border-indigo-500 rounded-lg focus:outline-none focus:border-indigo-300 focus:ring-1 focus:ring-indigo-300',
            type: 'password',
            placeholder: isClaude
              ? (claudeApiKey ? 'Claude key saved…' : 'Paste Claude API key…')
              : (geminiApiKey ? 'Gemini key saved…' : 'Paste Gemini API key…'),
            value: isClaude ? claudeApiKey : geminiApiKey,
            oninput(e) {
              const val = e.target.value.trim();
              if (isClaude) {
                appState.claudeApiKey = val;
                setStoredApiKey(val);
              } else {
                appState.geminiApiKey = val;
                setStoredGeminiKey(val);
              }
            },
          }),

          // Connection status
          m('div', {
            class: `flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg font-medium whitespace-nowrap ${
              hasKey ? 'bg-green-500/20 text-green-200' : 'bg-red-500/20 text-red-300'
            }`,
          }, [
            m('div', { class: `w-1.5 h-1.5 rounded-full ${hasKey ? 'bg-green-400' : 'bg-red-400'}` }),
            hasKey ? 'Connected' : 'No key',
          ]),

        ]),
      ])
    );
  },
};

export default Header;
