import { exam } from './content.js';
import { formatDate, sittingName } from './dates.js';
import { LevelScale, TopikPage } from './Shell.jsx';
import { skillName } from './data.js';
import { t, tc, tx } from '../i18n/index.js';

const skill = (id) => (id === 'speaking' ? tc('skill', 'Speaking') : skillName(id));
// The test mode is kept in English in the data, because the code filters on it; this is how it reads.
const modeName = (mode) => ({ Paper: t('Paper'), Computer: t('Computer'), 'Computer (IBT)': t('Computer (IBT)') })[mode] ?? mode;
const byId = Object.fromEntries(exam.formats.map((f) => [f.id, f]));

function FormatTable({ format }) {
  return (
    <article className="card glance__card">
      <header>
        <h3 className="h3">{format.name} <span className="muted">· {modeName(format.mode)}</span></h3>
        <span className="muted">{format.levels} · {t('{n} min', { n: format.minutes })} · {t('out of {max}', { max: format.max })}</span>
      </header>
      <table className="ttable">
        <caption className="visually-hidden">{t('{exam}, {mode}: sections', { exam: format.name, mode: modeName(format.mode) })}</caption>
        <thead><tr><th scope="col">{t('Section')}</th><th scope="col">{t('Questions')}</th><th scope="col">{t('Time')}</th><th scope="col">{t('Points')}</th></tr></thead>
        <tbody>
          {format.sections.map((s) => (
            <tr key={s.skill}><th scope="row">{skill(s.skill)}</th><td className="num">{s.questions}</td><td className="num">{t('{n} min', { n: s.minutes })}</td><td className="num">{s.points}</td></tr>
          ))}
        </tbody>
      </table>
      {format.sessions && <p className="muted tsmall">{format.sessions}</p>}
      <LevelScale format={format} />
    </article>
  );
}

const TOC = () => [
  ['format', t('Format')], ['levels', t('Levels and scores')], ['writing', t('How writing is scored')], ['schedule', t('2027 dates')],
  ['fees', t('Fees and registration')], ['papers', t('Past papers')], ['materials', t('Which materials are real')], ['related', t('Related tests')],
];

export default function Guide() {
  return (
    <TopikPage
      eyebrow={t('TOPIK preparation')}
      title={t('The TOPIK exam guide')}
      titleKo="한국어능력시험 안내"
      lede={t('What the test looks like, how it is scored, when it runs and what it costs, with links to the official sources. Check topik.go.kr before you register: dates and fees can change.')}
    >
      <nav className="toc" aria-label={t('On this page')}>
        {TOC().map(([id, label]) => <a key={id} href={`#${id}`} className="chip">{label}</a>)}
      </nav>

      <section className="tsection" id="format" aria-labelledby="format-title">
        <h2 className="h2" id="format-title">{t('Format')}</h2>
        <p className="lede-sm">{t('TOPIK I is for beginners and awards Levels 1–2. TOPIK II is for intermediate and advanced learners and awards Levels 3–6. Both run on paper (PBT) and on computer (IBT), and TOPIK Speaking is a separate test.')}</p>
        <div className="glance">
          <FormatTable format={byId['I-PBT']} />
          <FormatTable format={byId['II-PBT']} />
          <FormatTable format={byId['I-IBT']} />
          <FormatTable format={byId['II-IBT']} />
        </div>
      </section>

      <section className="tsection" id="levels" aria-labelledby="levels-title">
        <h2 className="h2" id="levels-title">{t('Levels and scores')}</h2>
        <ul className="facts">{exam.facts.map((f) => <li key={f}>{f}</li>)}</ul>
        <div className="card glance__card">
          <h3 className="h3">TOPIK Speaking</h3>
          <p className="muted">{t('6 questions in 30 minutes, out of 200, on computer. A separate score report.')}</p>
          <LevelScale format={byId.Speaking} />
        </div>
        <h3 className="h3 tsection--sm">{t('What the levels are used for')}</h3>
        <ul className="facts">{exam.uses.map((u) => <li key={u}>{u}</li>)}</ul>
        <p className="muted tsmall">{t('Each university, employer and visa office sets its own required level. Check with them.')}</p>
      </section>

      <section className="tsection" id="writing" aria-labelledby="writing-title">
        <h2 className="h2" id="writing-title">{t('How writing is scored')}</h2>
        <div className="glance">
          {['q53', 'q54'].map((q) => {
            const r = exam.writingRubric[q];
            return (
              <article key={q} className="card glance__card">
                <h3 className="h3">{t('{q}: {n} points', { q: q === 'q53' ? t('Q53') : t('Q54'), n: r.points })}</h3>
                <ul className="bars" role="list">
                  {r.parts.map((p) => (
                    <li key={p.name} className="bars__row">
                      <span>{p.name}</span>
                      <span className="bars__track" aria-hidden="true"><span style={{ width: `${(p.points / r.points) * 100}%` }} /></span>
                      <span className="num">{p.points}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
        <p className="muted tsmall">{exam.writingRubric.note} <a href={exam.sources.writingGuide} target="_blank" rel="noopener noreferrer">{t('Official writing guide (PDF)')}</a></p>
      </section>

      <section className="tsection" id="schedule" aria-labelledby="schedule-title">
        <h2 className="h2" id="schedule-title">{t('2027 test dates in Korea')}</h2>
        <div className="table-scroll" tabIndex={0} role="region" aria-label={t('2027 test dates (scrolls sideways)')}>
          <table className="ttable">
            <caption className="visually-hidden">{t('TOPIK 2027 schedule in Korea')}</caption>
            <thead><tr><th scope="col">{t('Test')}</th><th scope="col">{t('Korea registration')}</th><th scope="col">{t('Test date')}</th><th scope="col">{t('Results')}</th></tr></thead>
            <tbody>
              {exam.schedule.sittings.map((s) => (
                <tr key={s.id}>
                  <th scope="row">{sittingName(s)}{s.note ? <span className="muted"> ({s.note})</span> : null}</th>
                  <td>{s.register}</td>
                  <td>{formatDate(s.date)}</td>
                  <td>{s.results}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted tsmall">{exam.schedule.note}</p>
      </section>

      <section className="tsection" id="fees" aria-labelledby="fees-title">
        <h2 className="h2" id="fees-title">{t('Fees and registration')}</h2>
        <div className="glance">
          <article className="card glance__card">
            <h3 className="h3">{t('Fees in Korea')}</h3>
            <table className="ttable">
              <caption className="visually-hidden">{t('TOPIK fees in Korea')}</caption>
              <tbody>
                {exam.fees.korea.map((f) => <tr key={f.test}><th scope="row">{f.test}</th><td className="num">{f.fee}</td></tr>)}
              </tbody>
            </table>
            <p className="muted tsmall">{exam.fees.note}</p>
          </article>
          <article className="card glance__card">
            <h3 className="h3">{t('How to register')}</h3>
            <ul className="facts">{exam.registration.map((r) => <li key={r}>{r}</li>)}</ul>
          </article>
        </div>
      </section>

      <section className="tsection" id="papers" aria-labelledby="papers-title">
        <h2 className="h2" id="papers-title">{t('Official past papers')}</h2>
        <p>{t('NIIED has released these paper tests, free on topik.go.kr with audio and answer keys. Save the most recent ones for full mock exams near your test date.')}</p>
        <ul className="paper-list" role="list">
          {exam.pastPapers.map((p) => <li key={p} className="chip">{p}</li>)}
        </ul>
        <p><a className="btn" href={exam.sources.pastPapers} target="_blank" rel="noopener noreferrer">{t('Open the past-paper archive on topik.go.kr')}</a></p>
      </section>

      <section className="tsection" id="materials" aria-labelledby="materials-title">
        <h2 className="h2" id="materials-title">{t('Which materials are real')}</h2>
        <div className="table-scroll" tabIndex={0} role="region" aria-label={t('Which materials are real (scrolls sideways)')}>
          <table className="ttable">
            <caption className="visually-hidden">{t('How to read practice material labels')}</caption>
            <thead><tr><th scope="col">{t('Material')}</th><th scope="col">{t('Where')}</th><th scope="col">{t('What it is')}</th></tr></thead>
            <tbody>
              {exam.legitimate.map((l) => <tr key={l.kind}><th scope="row">{l.kind}</th><td>{l.where}</td><td>{l.verdict}</td></tr>)}
            </tbody>
          </table>
        </div>
      </section>

      <section className="tsection" id="related" aria-labelledby="related-title">
        <h2 className="h2" id="related-title">{t('Related tests and changes')}</h2>
        <div className="glance glance--3">
          {exam.related.map((r) => (
            <article key={r.name} className="card glance__card">
              <h3 className="h3">{r.name}</h3>
              <p>{r.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="tsection" aria-labelledby="sources-title">
        <h2 className="h2" id="sources-title">{t('Official sources')}</h2>
        <ul className="facts">
          <li><a href={exam.sources.topik} target="_blank" rel="noopener noreferrer">topik.go.kr</a>: {t('registration, schedules, results, past papers')}</li>
          <li><a href={exam.sources.niied} target="_blank" rel="noopener noreferrer">{t('NIIED TOPIK overview')}</a>: {t('format, scoring and uses')}</li>
          <li>{tx('{tutorial} and {writing}: try the computer interface', { tutorial: <a href={exam.sources.ibtListening} target="_blank" rel="noopener noreferrer">{t('IBT tutorial')}</a>, writing: <a href={exam.sources.ibtWriting} target="_blank" rel="noopener noreferrer">{t('IBT writing tutorial')}</a> })}</li>
          <li>{tx('{guide} and {wongoji} (PDF)', { guide: <a href={exam.sources.writingGuide} target="_blank" rel="noopener noreferrer">{t('TOPIK II writing guide')}</a>, wongoji: <a href={exam.sources.wongojiGuide} target="_blank" rel="noopener noreferrer">{t('원고지 guide')}</a> })}</li>
        </ul>
        <p className="muted tsmall">{exam.note}</p>
      </section>
    </TopikPage>
  );
}
