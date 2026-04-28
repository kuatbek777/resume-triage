import m from 'mithril';
import { appState } from '../App.js';
import { deleteJobDescription, getJobDescriptions } from '../services/storage.js';
import { parseFile } from '../services/fileParser.js';

async function handleJDFileUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const content = await parseFile(file);
    appState.jobDescriptionText = content;
    appState.jobTitle = appState.jobTitle || file.name.replace(/\.[^.]+$/, '');
    appState.selectedJobId = null;
    m.redraw();
  } catch (err) {
    alert(`Could not read file: ${err.message}`);
  }
  e.target.value = '';
}

const JobDescriptionPanel = {
  view() {
    const { jdTab, savedJobDescriptions, jobDescriptionText, jobTitle, selectedJobId } = appState;

    return m('div', { class: 'bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col h-full' }, [

      // Header
      m('div', { class: 'px-5 py-4 border-b border-gray-100' }, [
        m('h2', { class: 'text-base font-semibold text-gray-800' }, 'Job Description'),
        m('p', { class: 'text-xs text-gray-500 mt-0.5' }, 'Paste, upload, or choose from history'),
      ]),

      // Tabs
      m('div', { class: 'flex border-b border-gray-100' }, [
        m('button', {
          class: `flex-1 py-2.5 text-sm font-medium transition-colors ${jdTab === 'paste'
            ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/40'
            : 'text-gray-500 hover:text-gray-700'}`,
          onclick() { appState.jdTab = 'paste'; },
        }, 'Paste / Upload'),
        m('button', {
          class: `flex-1 py-2.5 text-sm font-medium transition-colors relative ${jdTab === 'saved'
            ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/40'
            : 'text-gray-500 hover:text-gray-700'}`,
          onclick() { appState.jdTab = 'saved'; },
        }, [
          'Saved',
          savedJobDescriptions.length > 0 && m('span', {
            class: 'ml-1 px-1.5 py-0.5 text-xs bg-indigo-100 text-indigo-600 rounded-full',
          }, savedJobDescriptions.length),
        ]),
      ]),

      // Content
      m('div', { class: 'flex-1 p-5 overflow-auto' },
        jdTab === 'paste'
          ? m('div', { class: 'flex flex-col gap-3 h-full' }, [
              m('input', {
                class: 'w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300',
                type: 'text',
                placeholder: 'Job title (optional, used for saving)',
                value: jobTitle,
                oninput(e) { appState.jobTitle = e.target.value; },
              }),
              m('textarea', {
                class: 'flex-1 w-full min-h-48 px-3 py-2 border border-gray-200 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-indigo-300',
                placeholder: 'Paste the full job description here…',
                value: jobDescriptionText,
                oninput(e) {
                  appState.jobDescriptionText = e.target.value;
                  appState.selectedJobId = null;
                },
              }),
              m('div', { class: 'flex items-center gap-2' }, [
                m('div', { class: 'flex-1 border-t border-gray-200' }),
                m('label', {
                  class: 'cursor-pointer text-xs text-indigo-600 hover:text-indigo-800 font-medium whitespace-nowrap',
                  for: 'jd-file-input',
                }, 'or upload a file (PDF / DOCX / TXT)'),
                m('div', { class: 'flex-1 border-t border-gray-200' }),
              ]),
              m('input', {
                id: 'jd-file-input',
                type: 'file',
                accept: '.txt,.pdf,.docx,.doc,.md',
                class: 'hidden',
                onchange: handleJDFileUpload,
              }),
            ])
          : m('div', { class: 'space-y-2' },
              savedJobDescriptions.length === 0
                ? m('div', { class: 'text-center py-12' }, [
                    m('p', { class: 'text-sm text-gray-400' }, 'No saved descriptions yet.'),
                    m('p', { class: 'text-xs text-gray-400 mt-1' }, 'Descriptions are auto-saved after analysis.'),
                  ])
                : savedJobDescriptions.map(jd =>
                    m('div', {
                      key: jd.id,
                      class: `group p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedJobId === jd.id
                          ? 'border-indigo-400 bg-indigo-50'
                          : 'border-gray-200 hover:border-indigo-300 hover:bg-gray-50'
                      }`,
                      onclick() {
                        appState.selectedJobId = jd.id;
                        appState.jobDescriptionText = jd.content;
                        appState.jobTitle = jd.title;
                        appState.jdTab = 'paste';
                      },
                    }, [
                      m('div', { class: 'flex items-start justify-between gap-2' }, [
                        m('div', { class: 'min-w-0' }, [
                          m('p', { class: 'text-sm font-medium text-gray-800 truncate' }, jd.title),
                          m('p', { class: 'text-xs text-gray-400 mt-0.5' },
                            new Date(jd.savedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })),
                        ]),
                        m('button', {
                          class: 'opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 flex-shrink-0 transition-opacity',
                          title: 'Delete',
                          onclick(e) {
                            e.stopPropagation();
                            deleteJobDescription(jd.id);
                            appState.savedJobDescriptions = getJobDescriptions();
                            if (appState.selectedJobId === jd.id) {
                              appState.selectedJobId = null;
                              appState.jobDescriptionText = '';
                              appState.jobTitle = '';
                            }
                          },
                        },
                          m('svg', { class: 'w-4 h-4', fill: 'currentColor', viewBox: '0 0 20 20' },
                            m('path', {
                              'fill-rule': 'evenodd', 'clip-rule': 'evenodd',
                              d: 'M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z',
                            })
                          )
                        ),
                      ]),
                    ])
                  )
            )
      ),
    ]);
  },
};

export default JobDescriptionPanel;
