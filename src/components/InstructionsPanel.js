import m from 'mithril';
import { appState } from '../App.js';

const CHECKBOXES = [
  { key: 'requireLeadership', label: 'Require leadership / management experience' },
  { key: 'requireDegree', label: "Require Bachelor's degree or higher" },
  { key: 'checkGaps', label: 'Flag employment gaps > 6 months' },
  { key: 'prioritizeCulture', label: 'Assess culture fit indicators' },
  { key: 'remotePreference', label: 'Remote work capability required' },
];

const InstructionsPanel = {
  view() {
    const { criteria } = appState;

    return m('div', { class: 'bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col h-full' }, [

      // Header
      m('div', { class: 'px-5 py-4 border-b border-gray-100' }, [
        m('h2', { class: 'text-base font-semibold text-gray-800' }, 'Analysis Criteria'),
        m('p', { class: 'text-xs text-gray-500 mt-0.5' }, 'Influence how Claude evaluates candidates'),
      ]),

      // Body
      m('div', { class: 'flex-1 p-5 space-y-4 overflow-auto' }, [

        // Min experience (checkbox + number)
        m('div', { class: 'flex items-center gap-3' }, [
          m('input', {
            id: 'req-exp',
            type: 'checkbox',
            class: 'w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-400',
            checked: criteria.requireMinExperience,
            onchange(e) { criteria.requireMinExperience = e.target.checked; },
          }),
          m('label', { for: 'req-exp', class: 'flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none' }, [
            'Minimum',
            m('input', {
              type: 'number',
              min: 1,
              max: 30,
              value: criteria.minYears,
              disabled: !criteria.requireMinExperience,
              class: 'w-14 px-2 py-0.5 text-sm border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-indigo-300 disabled:opacity-40 disabled:cursor-not-allowed text-center',
              oninput(e) { criteria.minYears = Math.max(1, parseInt(e.target.value) || 1); },
            }),
            'years of experience',
          ]),
        ]),

        // Other checkboxes
        ...CHECKBOXES.map(({ key, label }) =>
          m('div', { class: 'flex items-start gap-3' }, [
            m('input', {
              id: `crit-${key}`,
              type: 'checkbox',
              class: 'w-4 h-4 mt-0.5 text-indigo-600 rounded border-gray-300 focus:ring-indigo-400',
              checked: criteria[key],
              onchange(e) { criteria[key] = e.target.checked; },
            }),
            m('label', {
              for: `crit-${key}`,
              class: 'text-sm text-gray-700 cursor-pointer select-none leading-tight',
            }, label),
          ])
        ),

        // Divider
        m('div', { class: 'border-t border-gray-100 pt-3' }, [
          m('label', { class: 'block text-sm font-medium text-gray-700 mb-1.5' }, 'Custom instructions'),
          m('textarea', {
            class: 'w-full px-3 py-2 text-sm border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-indigo-300 placeholder-gray-400',
            rows: 5,
            placeholder: 'e.g. "Prefer candidates with fintech startup experience" or "This role is fast-paced — look for adaptability signals"',
            value: criteria.customText,
            oninput(e) { criteria.customText = e.target.value; },
          }),
        ]),

        // Info note
        m('p', { class: 'text-xs text-gray-400 bg-gray-50 rounded-lg p-3 leading-relaxed' },
          'These criteria are included in the prompt sent to Claude. The more specific you are, the more relevant the analysis will be.'
        ),
      ]),
    ]);
  },
};

export default InstructionsPanel;
