import { CLASSES, SUBJECTS, LANGUAGES } from '../constants';

// Class / subject / language pickers shared by every tool.
export default function ContextBar({ value, onChange, hide = [] }) {
  const set = (k) => (e) => onChange({ ...value, [k]: k === 'classLevel' ? Number(e.target.value) : e.target.value });
  return (
    <div className="ctx">
      <label>
        <span>Class</span>
        <select value={value.classLevel} onChange={set('classLevel')}>
          {CLASSES.map((c) => <option key={c} value={c}>Class {c}</option>)}
        </select>
      </label>
      {!hide.includes('subject') && (
        <label>
          <span>Subject</span>
          <select value={value.subject} onChange={set('subject')}>
            {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
      )}
      <label>
        <span>Language</span>
        <select value={value.language} onChange={set('language')}>
          {LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
        </select>
      </label>
    </div>
  );
}
