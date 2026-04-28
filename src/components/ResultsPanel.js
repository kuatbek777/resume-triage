import m from 'mithril';
import { appState } from '../App.js';

const SCORE_STYLES = {
  5: 'bg-green-600',
  4: 'bg-green-500',
  3: 'bg-yellow-500',
  2: 'bg-orange-500',
  1: 'bg-red-500',
};

const REC_STYLES = {
  APPROVE: { bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-200' },
  REVIEW:  { bg: 'bg-yellow-100', text: 'text-yellow-700', border: 'border-yellow-200' },
  REJECT:  { bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-200' },
};

function exportCSV(results) {
  const rows = [['Candidate', 'Score', 'Recommendation', 'Summary', 'Strengths', 'Gaps', 'Experience', 'Education', 'Top Skills']];
  for (const { resume, analysis, error } of results) {
    if (error) {
      rows.push([resume.name, 'ERROR', '', error, '', '', '', '', '']);
    } else {
      rows.push([
        resume.name,
        analysis.score,
        analysis.recommendation,
        analysis.summary,
        (analysis.strengths || []).join(' | '),
        (analysis.gaps || []).join(' | '),
        analysis.highlights?.experience_years || '',
        analysis.highlights?.education || '',
        (analysis.highlights?.top_skills || []).join(', '),
      ]);
    }
  }
  const csv = rows.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `resume-triage-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// Individual expandable result card (closure component for local expand state)
const ResultCard = () => {
  let expanded = false;

  return {
    view({ attrs: { result } }) {
      const { resume, analysis, error } = result;

      if (error) {
        return m('div', { class: 'bg-white rounded-xl border border-red-200 p-5 flex items-start gap-3' }, [
          m('div', { class: 'w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0 text-red-500 font-bold' }, '!'),
          m('div', [
            m('p', { class: 'font-medium text-gray-800' }, resume.name),
            m('p', { class: 'text-sm text-red-600 mt-1' }, error),
          ]),
        ]);
      }

      const score = analysis?.score ?? 0;
      const rec = analysis?.recommendation ?? 'REVIEW';
      const scoreBg = SCORE_STYLES[score] || 'bg-gray-400';
      const recStyle = REC_STYLES[rec] || REC_STYLES.REVIEW;

      return m('div', { class: 'bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden' }, [

        // Card header (always visible, clickable to expand)
        m('div', {
          class: 'flex items-center gap-4 p-5 cursor-pointer hover:bg-gray-50 transition-colors',
          onclick() { expanded = !expanded; },
        }, [
          // Score circle
          m('div', {
            class: `w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold text-white flex-shrink-0 ${scoreBg}`,
            title: `Score: ${score}/5`,
          }, score),

          // Name + summary
          m('div', { class: 'flex-1 min-w-0' }, [
            m('p', { class: 'font-semibold text-gray-900 truncate' },
              resume.name.replace(/\.[^.]+$/, '')),
            m('p', { class: 'text-sm text-gray-500 truncate mt-0.5' }, analysis.summary),
          ]),

          // Recommendation badge + chevron
          m('div', { class: 'flex items-center gap-3 flex-shrink-0' }, [
            // Override buttons
            m('div', { class: 'flex gap-1', onclick: e => e.stopPropagation() }, [
              ['APPROVE', 'REVIEW', 'REJECT'].map(r =>
                m('button', {
                  key: r,
                  class: `text-xs px-2 py-0.5 rounded border font-medium transition-colors ${
                    rec === r
                      ? `${REC_STYLES[r].bg} ${REC_STYLES[r].text} ${REC_STYLES[r].border}`
                      : 'border-gray-200 text-gray-400 hover:border-gray-300'
                  }`,
                  onclick() { result.analysis.recommendation = r; },
                }, r)
              ),
            ]),
            // Chevron
            m('svg', {
              class: `w-5 h-5 text-gray-400 transition-transform ${expanded ? 'rotate-180' : ''}`,
              fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24',
            },
              m('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-width': '2', d: 'M19 9l-7 7-7-7' })
            ),
          ]),
        ]),

        // Expanded body
        expanded && m('div', { class: 'border-t border-gray-100 p-5 space-y-5' }, [

          // Summary
          m('p', { class: 'text-sm text-gray-700 leading-relaxed' }, analysis.summary),

          // Strengths + Gaps
          m('div', { class: 'grid grid-cols-1 sm:grid-cols-2 gap-5' }, [
            m('div', [
              m('h4', { class: 'text-sm font-semibold text-green-700 mb-2 flex items-center gap-1.5' }, [
                m('svg', { class: 'w-4 h-4', fill: 'currentColor', viewBox: '0 0 20 20' },
                  m('path', { 'fill-rule': 'evenodd', 'clip-rule': 'evenodd', d: 'M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z' })
                ),
                'Strengths',
              ]),
              m('ul', { class: 'space-y-1.5' },
                (analysis.strengths || []).map(s =>
                  m('li', { class: 'flex items-start gap-2 text-sm text-gray-600' }, [
                    m('span', { class: 'text-green-500 font-bold mt-0.5 leading-none' }, '\u2713'),
                    s,
                  ])
                )
              ),
            ]),
            m('div', [
              m('h4', { class: 'text-sm font-semibold text-red-600 mb-2 flex items-center gap-1.5' }, [
                m('svg', { class: 'w-4 h-4', fill: 'currentColor', viewBox: '0 0 20 20' },
                  m('path', { 'fill-rule': 'evenodd', 'clip-rule': 'evenodd', d: 'M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z' })
                ),
                'Gaps / Concerns',
              ]),
              m('ul', { class: 'space-y-1.5' },
                (analysis.gaps || []).map(g =>
                  m('li', { class: 'flex items-start gap-2 text-sm text-gray-600' }, [
                    m('span', { class: 'text-red-400 font-bold mt-0.5 leading-none' }, '\u2013'),
                    g,
                  ])
                )
              ),
            ]),
          ]),

          // Highlights bar
          analysis.highlights && m('div', { class: 'flex flex-wrap gap-2 pt-1' }, [
            analysis.highlights.experience_years && m('span', { class: 'text-xs bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-full px-3 py-1' },
              `Exp: ${analysis.highlights.experience_years}`),
            analysis.highlights.education && m('span', { class: 'text-xs bg-purple-50 text-purple-700 border border-purple-100 rounded-full px-3 py-1' },
              analysis.highlights.education),
            ...(analysis.highlights.top_skills || []).map(skill =>
              m('span', { class: 'text-xs bg-gray-100 text-gray-600 border border-gray-200 rounded-full px-3 py-1' }, skill)
            ),
          ]),
        ]),
      ]);
    },
  };
};

const ResultsPanel = {
  view() {
    const { results } = appState;
    if (!results.length) return null;

    const approved = results.filter(r => r.analysis?.recommendation === 'APPROVE').length;
    const review   = results.filter(r => r.analysis?.recommendation === 'REVIEW').length;
    const rejected = results.filter(r => r.analysis?.recommendation === 'REJECT').length;
    const errored  = results.filter(r => r.error).length;

    return m('div', { class: 'space-y-4' }, [

      // Summary bar
      m('div', { class: 'bg-white rounded-xl shadow-sm border border-gray-200 p-5' }, [
        m('div', { class: 'flex items-center justify-between mb-4' }, [
          m('h2', { class: 'text-lg font-semibold text-gray-800' }, 'Results'),
          m('button', {
            class: 'text-sm text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1.5 transition-colors',
            onclick() { exportCSV(results); },
          }, [
            m('svg', { class: 'w-4 h-4', fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
              m('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-width': '2', d: 'M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4' })
            ),
            'Export CSV',
          ]),
        ]),
        m('div', { class: 'grid grid-cols-2 sm:grid-cols-4 gap-4' }, [
          statCard(results.length, 'Total', 'text-gray-900', 'bg-gray-50'),
          statCard(approved, 'Approved', 'text-green-600', 'bg-green-50'),
          statCard(review,   'For Review', 'text-yellow-600', 'bg-yellow-50'),
          statCard(rejected + errored, 'Rejected', 'text-red-600', 'bg-red-50'),
        ]),
      ]),

      // Cards
      ...results.map(result => m(ResultCard, { result })),
    ]);
  },
};

function statCard(value, label, textClass, bgClass) {
  return m('div', { class: `${bgClass} rounded-lg p-4 text-center` }, [
    m('div', { class: `text-3xl font-bold ${textClass}` }, value),
    m('div', { class: 'text-xs text-gray-500 mt-1' }, label),
  ]);
}

export default ResultsPanel;
