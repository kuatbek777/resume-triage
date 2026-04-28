import m from 'mithril';
import { appState } from '../App.js';
import { parseFile, formatFileSize } from '../services/fileParser.js';

async function addFiles(files) {
  for (const file of files) {
    if (file.size > 10 * 1024 * 1024) {
      alert(`"${file.name}" is too large (max 10 MB)`);
      continue;
    }
    if (appState.resumes.some(r => r.name === file.name)) continue;
    try {
      const content = await parseFile(file);
      appState.resumes.push({ name: file.name, content, size: file.size });
    } catch (err) {
      alert(`Could not read "${file.name}": ${err.message}`);
    }
  }
  m.redraw();
}

const ResumeUploadPanel = () => {
  let isDragging = false;

  return {
    view() {
      const { resumes } = appState;

      return m('div', { class: 'bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col h-full' }, [

        // Header
        m('div', { class: 'px-5 py-4 border-b border-gray-100 flex items-center justify-between' }, [
          m('div', [
            m('h2', { class: 'text-base font-semibold text-gray-800' }, 'Resumes'),
            m('p', { class: 'text-xs text-gray-500 mt-0.5' },
              resumes.length === 0
                ? 'Upload one or more resume files'
                : `${resumes.length} file${resumes.length !== 1 ? 's' : ''} ready`
            ),
          ]),
          resumes.length > 0 && m('button', {
            class: 'text-xs text-red-400 hover:text-red-600 font-medium transition-colors',
            onclick() { appState.resumes = []; },
          }, 'Clear all'),
        ]),

        m('div', { class: 'flex-1 p-5 flex flex-col gap-4 overflow-auto' }, [

          // Drop zone
          m('div', {
            class: `border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer ${
              isDragging
                ? 'border-indigo-400 bg-indigo-50 scale-[1.01]'
                : 'border-gray-300 hover:border-indigo-300 hover:bg-gray-50'
            }`,
            ondragover(e) { e.preventDefault(); isDragging = true; m.redraw(); },
            ondragleave() { isDragging = false; m.redraw(); },
            ondrop(e) {
              e.preventDefault();
              isDragging = false;
              addFiles(Array.from(e.dataTransfer.files));
            },
            onclick() { document.getElementById('resume-file-input').click(); },
          }, [
            m('svg', {
              class: 'w-10 h-10 mx-auto mb-3 text-gray-400',
              fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24',
            },
              m('path', {
                'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-width': '1.5',
                d: 'M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12',
              })
            ),
            m('p', { class: 'text-sm font-medium text-gray-700' }, 'Drop resumes here'),
            m('p', { class: 'text-xs text-gray-400 mt-1' }, 'or click to browse'),
            m('p', { class: 'text-xs text-gray-400 mt-1' }, 'PDF · DOCX · TXT  (max 10 MB each)'),
          ]),

          m('input', {
            id: 'resume-file-input',
            type: 'file',
            multiple: true,
            accept: '.pdf,.docx,.doc,.txt,.md',
            class: 'hidden',
            onchange(e) {
              addFiles(Array.from(e.target.files));
              e.target.value = '';
            },
          }),

          // File list
          resumes.length > 0 && m('div', { class: 'space-y-2' },
            resumes.map((resume, i) =>
              m('div', {
                key: resume.name,
                class: 'flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200 group',
              }, [
                // File icon
                m('svg', { class: 'w-5 h-5 text-gray-400 flex-shrink-0', fill: 'currentColor', viewBox: '0 0 20 20' },
                  m('path', {
                    'fill-rule': 'evenodd', 'clip-rule': 'evenodd',
                    d: 'M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z',
                  })
                ),
                m('div', { class: 'flex-1 min-w-0' }, [
                  m('p', { class: 'text-sm font-medium text-gray-800 truncate' }, resume.name),
                  m('p', { class: 'text-xs text-gray-400' }, formatFileSize(resume.size)),
                ]),
                m('button', {
                  class: 'opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 flex-shrink-0 transition-opacity',
                  title: 'Remove',
                  onclick() { appState.resumes.splice(i, 1); },
                },
                  m('svg', { class: 'w-4 h-4', fill: 'currentColor', viewBox: '0 0 20 20' },
                    m('path', {
                      'fill-rule': 'evenodd', 'clip-rule': 'evenodd',
                      d: 'M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z',
                    })
                  )
                ),
              ])
            )
          ),
        ]),
      ]);
    },
  };
};

export default ResumeUploadPanel;
