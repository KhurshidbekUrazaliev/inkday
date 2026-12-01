import { useId, useMemo, useState } from 'react';
import { exam } from './content.js';
import { checkWriting, countChars, wongoji } from '../lib/topik.js';
import { t } from '../i18n/index.js';

/** Text laid out on manuscript paper, with the length markers TOPIK asks for. */
export function WongojiGrid({ text, columns = 20, marks = [] }) {
  const rows = useMemo(() => wongoji(text, columns), [text, columns]);
  const filled = rows.length ? rows : [[]];
  return (
    <div className="wongoji" lang="ko" aria-hidden="true">
      {filled.map((row, r) => (
        <div className="wongoji__row" key={r} style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
          {Array.from({ length: columns }, (_, c) => {
            const cell = row[c];
            return (
              <span key={c} className="wongoji__cell" data-kind={cell?.kind}>
                {cell?.text}
                {cell?.shared && <span className="wongoji__shared">{cell.shared}</span>}
              </span>
            );
          })}
          {marks.filter((m) => m / columns === r + 1).map((m) => <span key={m} className="wongoji__mark">{m}</span>)}
        </div>
      ))}
    </div>
  );
}

function Meter({ length, limits }) {
  const [min, max] = limits;
  const tone = length === 0 ? 'empty' : length < min ? 'short' : length > max ? 'long' : 'ok';
  return (
    <div className="meter" data-tone={tone}>
      <div className="meter__track" aria-hidden="true">
        <span className="meter__fill" style={{ width: `${Math.min(100, (length / max) * 100)}%` }} />
        <span className="meter__min" style={{ left: `${(min / max) * 100}%` }} />
      </div>
      <span className="meter__text num">{t('{n} / {min}–{max} characters', { n: length, min, max })}</span>
    </div>
  );
}

/** Self-scoring with the published rubric categories (Q53, Q54) or per blank (Q51, Q52). */
function SelfScore({ item, value, onChange }) {
  const rubric = item.kind === 'q53' || item.kind === 'q54' ? exam.writingRubric[item.kind] : null;
  if (rubric) {
    const parts = value.parts ?? rubric.parts.map(() => null);
    const set = (i, v) => {
      const next = parts.map((p, k) => (k === i ? v : p));
      onChange({ ...value, parts: next, score: next.every((p) => p != null) ? next.reduce((a, b) => a + b, 0) : null });
    };
    return (
      <fieldset className="selfscore">
        <legend>{t('Score your answer against the model ({n} points)', { n: rubric.points })}</legend>
        {rubric.parts.map((part, i) => (
          <label key={part.name} className="selfscore__row">
            <span>{part.name} <span className="muted">/ {part.points}</span></span>
            <select value={parts[i] ?? ''} onChange={(e) => set(i, e.target.value === '' ? null : Number(e.target.value))}>
              <option value="">{t('Choose')}</option>
              {Array.from({ length: part.points + 1 }, (_, n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        ))}
        <p className="muted selfscore__note">{exam.writingRubric.note}</p>
      </fieldset>
    );
  }
  const per = (item.points ?? 10) / 2;
  const marks = value.marks ?? [null, null];
  const set = (i, v) => {
    const next = marks.map((m, k) => (k === i ? v : m));
    onChange({ ...value, marks: next, score: next.every((m) => m != null) ? next.reduce((a, b) => a + b, 0) : null });
  };
  return (
    <fieldset className="selfscore">
      <legend>{t('Mark each blank against the model answer')}</legend>
      {['㉠', '㉡'].map((g, i) => (
        <div key={g} className="selfscore__row" role="radiogroup" aria-label={t('Blank {mark}', { mark: g })}>
          <span lang="ko">{g}</span>
          {[[per, t('Same idea, good grammar')], [per / 2, t('Right idea, small errors')], [0, t('Missing or wrong')]].map(([pts, label]) => (
            <label key={label} className="selfscore__opt">
              <input type="radio" name={`${item.id}-${i}`} checked={marks[i] === pts} onChange={() => set(i, pts)} />
              {label} <span className="muted">({pts})</span>
            </label>
          ))}
        </div>
      ))}
    </fieldset>
  );
}

/**
 * Writing tasks. `fill` (Q51–52) has two blanks; `essay` (Q53–54) is free text with a live
 * length meter, the form checker, a 원고지 view and, once checked, the model answer and self-scoring.
 * `value` is `{ blanks?: [string, string], text?: string, checked?: boolean, parts?, marks?, score? }`.
 */
export function WritingTask({ item, value = {}, onChange, mode }) {
  const id = useId();
  const [paper, setPaper] = useState(false);
  const set = (patch) => onChange?.({ ...value, ...patch });
  const checked = value.checked || mode === 'review' || mode === 'score';
  const exam = mode === 'exam';
  const readOnly = mode === 'review' || mode === 'score';

  if (item.type === 'fill') {
    const blanks = value.blanks ?? ['', ''];
    const warnings = item.kind === 'q52'
      ? blanks.flatMap((b, i) => checkWriting(b, { kind: 'q52' }).warnings.map((w) => ({ ...w, gap: i })))
      : [];
    return (
      <div className="writing">
        {['㉠', '㉡'].map((g, i) => (
          <div className="field writing__blank" key={g}>
            <label htmlFor={`${id}-${i}`} lang="ko">{g}</label>
            <input
              id={`${id}-${i}`}
              type="text"
              lang="ko"
              autoComplete="off"
              value={blanks[i]}
              readOnly={readOnly}
              onChange={(e) => set({ blanks: blanks.map((b, k) => (k === i ? e.target.value : b)) })}
            />
          </div>
        ))}
        {!exam && !checked && (
          <button type="button" className="btn" onClick={() => set({ checked: true })} disabled={!blanks.some((b) => b.trim())}>
            {t('Compare with the model answer')}
          </button>
        )}
        {checked && (
          <div className="explain">
            {warnings.map((w, i) => <p key={i} className="warn">{['㉠', '㉡'][w.gap]}: {w.text}</p>)}
            <dl className="model">
              {item.model.map((m, i) => (
                <div key={i}><dt lang="ko">{['㉠', '㉡'][i]}</dt><dd lang="ko">{m}</dd></div>
              ))}
            </dl>
            {item.explain && <p className="explain__text">{item.explain}</p>}
            {mode !== 'review' && <SelfScore item={item} value={value} onChange={onChange} />}
          </div>
        )}
      </div>
    );
  }

  const text = value.text ?? '';
  const prompt = [item.prompt, item.passage].filter(Boolean).join('\n');
  const result = checkWriting(text, { kind: item.kind, limits: item.limits, prompt });
  return (
    <div className="writing">
      {item.outline && !exam && (
        <details className="writing__plan">
          <summary>{t('Plan before you write')}</summary>
          <ol>{item.outline.map((o, i) => <li key={i}>{o}</li>)}</ol>
        </details>
      )}
      <div className="field">
        <label htmlFor={id}>{t('Your answer')} <span className="muted">{t('(in Korean, plain -다 style)')}</span></label>
        <textarea
          id={id}
          lang="ko"
          rows={item.kind === 'q54' ? 14 : 8}
          value={text}
          readOnly={readOnly}
          onChange={(e) => set({ text: e.target.value })}
          aria-describedby={`${id}-meter`}
        />
      </div>
      <div id={`${id}-meter`}>
        <Meter length={countChars(text)} limits={item.limits} />
      </div>
      {result.warnings.length > 0 && (
        <ul className="warns" aria-live="polite">
          {result.warnings.map((w) => <li key={w.code} className="warn">{w.text}</li>)}
        </ul>
      )}
      <button type="button" className="link-btn" onClick={() => setPaper((p) => !p)} aria-expanded={paper}>
        {paper ? t('Hide the 원고지 view') : t('Show it on 원고지')}
      </button>
      {paper && <WongojiGrid text={text} marks={item.limits} />}
      {!exam && !checked && (
        <button type="button" className="btn" onClick={() => set({ checked: true })} disabled={!text.trim()}>
          {t('Compare with the model answer')}
        </button>
      )}
      {checked && (
        <div className="explain">
          <p className="explain__verdict">{t('Model answer')}</p>
          <p className="model__essay" lang="ko">{item.model}</p>
          {item.explain && <p className="explain__text">{item.explain}</p>}
          {mode !== 'review' && <SelfScore item={item} value={value} onChange={onChange} />}
        </div>
      )}
    </div>
  );
}
