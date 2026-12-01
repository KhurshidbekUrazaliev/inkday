import { Check, Close } from '../components/Icons.jsx';
import { isCorrect } from '../lib/topik.js';
import { Chart } from './Chart.jsx';
import { Clip } from './Clip.jsx';
import { imageUrl } from './data.js';
import { WritingTask } from './Writing.jsx';
import { t } from '../i18n/index.js';

export const MARKS = ['①', '②', '③', '④'];
const SPEAKER = { 남: () => t('Man'), 여: () => t('Woman'), 안내: () => t('Announcer') };

/** A notice, ticket, message or ad, laid out like the printed ones in the test. */
function Notice({ notice }) {
  return (
    <div className={`notice notice--${notice.style ?? 'board'}`} lang="ko">
      {notice.title && <p className="notice__title">{notice.title}</p>}
      {notice.lines?.length > 0 && (
        <dl className="notice__lines">
          {notice.lines.map((line, i) => {
            const [term, ...rest] = line.split(':');
            return rest.length ? (
              <div key={i}><dt>{term.trim()}</dt><dd><Rich text={rest.join(':').trim()} /></dd></div>
            ) : (
              <div key={i} className="notice__plain"><dd><Rich text={line} /></dd></div>
            );
          })}
        </dl>
      )}
      {notice.body && <p className="notice__body"><Rich text={notice.body} /></p>}
      {notice.footer && <p className="notice__footer">{notice.footer}</p>}
    </div>
  );
}

/** Text with the blank "(   )", gap markers ㉠–㉣, sentence tags (가)–(라) and __underlined__ parts. */
function Rich({ text }) {
  const parts = text.split(/(\(\s*\)|\(\s*[㉠㉡㉢㉣]\s*\)|㉠|㉡|㉢|㉣|\(가\)|\(나\)|\(다\)|\(라\)|__[^_]+__)/);
  return parts.map((p, i) =>
    /^\(\s*\)$/.test(p) ? <span key={i} className="blank" aria-label="blank">(&emsp;&emsp;)</span>
      : /^\(\s*[㉠㉡㉢㉣]\s*\)$/.test(p) ? <span key={i} className="blank blank--gap">( {p.replace(/[()\s]/g, '')} )</span>
        : /^[㉠㉡㉢㉣]$/.test(p) ? <span key={i} className="gap">{p}</span>
          : /^\([가나다라]\)$/.test(p) ? <b key={i} className="tag">{p}</b>
            : /^__[^_]+__$/.test(p) ? <u key={i} className="under">{p.slice(2, -2)}</u>
              : p,
  );
}

export function Script({ script }) {
  return (
    <ol className="script" lang="ko">
      {script.map((line, i) => (
        <li key={i}>
          <span className="script__who" aria-label={SPEAKER[line.who]?.() ?? line.who}>{line.who}</span>
          <span>{line.text}</span>
        </li>
      ))}
    </ol>
  );
}

function Passage({ item }) {
  return (
    <>
      {item.notice && <Notice notice={item.notice} />}
      {item.chart && item.type !== 'chart-choice' && <Chart spec={item.chart} />}
      {item.passage && (
        <div className={`passage passage--${item.passageKind ?? 'text'}`} lang="ko">
          {item.passage.split('\n').map((p, i) => <p key={i}><Rich text={p} /></p>)}
        </div>
      )}
    </>
  );
}

function Options({ item, answer, onAnswer, revealed, disabled }) {
  const stateOf = (i) => {
    if (!revealed) return answer === i ? 'chosen' : undefined;
    if (i === item.answer) return 'right';
    if (i === answer) return 'wrong';
    return 'dim';
  };
  const visual = item.type === 'picture' || item.type === 'chart-choice';
  return (
    <ul className={`choices${visual ? ' choices--visual' : ''}`} role="list">
      {item.options.map((opt, i) => {
        const state = stateOf(i);
        return (
          <li key={i}>
            <button
              type="button"
              className="choice"
              data-state={state}
              aria-pressed={answer === i}
              disabled={disabled}
              onClick={() => onAnswer(i)}
            >
              <span className="choice__mark" aria-hidden="true">{MARKS[i]}</span>
              <span className="visually-hidden">{t('Option {n}:', { n: i + 1 })} </span>
              {item.type === 'picture' ? (
                <img src={imageUrl(opt.img)} alt={opt.alt} width="320" height="240" loading="lazy" className="choice__img" />
              ) : item.type === 'chart-choice' ? (
                <Chart spec={opt} compact />
              ) : (
                <span className="choice__text" lang="ko"><Rich text={opt} /></span>
              )}
              {state === 'right' && <Check className="choice__icon" role="img" aria-hidden={false} aria-label={t('Correct answer')} />}
              {state === 'wrong' && <Close className="choice__icon" role="img" aria-hidden={false} aria-label={t('Your answer')} />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Explanation shown after answering (practice) or in the review after a test. */
export function Explain({ item, answer, example = false }) {
  const right = isCorrect(item, answer);
  return (
    <div className="explain" data-correct={example ? undefined : right}>
      <p className="explain__verdict">
        {example ? t('Answer {mark}', { mark: MARKS[item.answer] }) : answer == null ? t('Not answered. The answer is {mark}.', { mark: MARKS[item.answer] }) : right ? t('Correct.') : t('Not quite. The answer is {mark}.', { mark: MARKS[item.answer] })}
      </p>
      {item.explain && <p className="explain__text">{item.explain}</p>}
      {item.vocab?.length > 0 && (
        <dl className="explain__vocab">
          {item.vocab.map((v) => (
            <div key={v.ko}><dt lang="ko">{v.ko}</dt><dd>{v.en}</dd></div>
          ))}
        </dl>
      )}
      {item.audio && (
        <details className="explain__script">
          <summary>{t('Read the script')}</summary>
          <Script script={item.audio.script} />
        </details>
      )}
    </div>
  );
}

/**
 * One TOPIK question. `mode`: 'practice' shows the answer as soon as one is chosen; 'exam' records
 * the choice silently; 'review' shows the result. Writing items render the writing task instead.
 */
export function ItemView({ item, number, mode = 'practice', answer, onAnswer, plays, onPlay, playLimit, writing, onWriting, children, headingLevel = 3 }) {
  const Heading = `h${headingLevel}`;
  const example = mode === 'example';
  if (example) mode = 'review';
  const revealed = mode === 'review' || (mode === 'practice' && answer != null);
  const choose = (i) => {
    if (mode === 'practice' && answer != null) return;
    onAnswer?.(i);
  };
  return (
    <article className="item" aria-labelledby={`q-${item.id}`}>
      <header className="item__head">
        {number != null && <span className="item__num num" aria-hidden="true">{number}</span>}
        <div>
          <Heading className="item__prompt" id={`q-${item.id}`} lang="ko">
            {number != null && <span className="visually-hidden">{t('Question {n}.', { n: number })} </span>}
            {item.prompt}
          </Heading>
          {item.promptEn && <p className="item__prompt-en muted">{item.promptEn}</p>}
        </div>
        {mode !== 'practice' && item.points && <span className="item__points muted">{t('{n} pts', { n: item.points })}</span>}
      </header>

      {item.audio && (
        <Clip item={item} limit={mode === 'exam' ? playLimit : Infinity} plays={plays} onPlay={onPlay} />
      )}
      {item.given && (
        <div className="given" lang="ko">
          <span className="given__label">보기</span>
          <p>{item.given}</p>
        </div>
      )}
      <Passage item={item} />

      {item.type === 'fill' || item.type === 'essay' ? (
        <WritingTask item={item} value={writing} onChange={onWriting} mode={mode} />
      ) : (
        <Options item={item} answer={answer} onAnswer={choose} revealed={revealed} disabled={mode === 'review' || (mode === 'practice' && answer != null)} />
      )}
      {revealed && item.type !== 'fill' && item.type !== 'essay' && <Explain item={item} answer={answer} example={example} />}
      {children}
    </article>
  );
}
