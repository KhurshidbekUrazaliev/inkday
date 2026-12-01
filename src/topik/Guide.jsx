import exam from '../data/ko/topik/exam.json';
import { formatDate, sittingName } from './dates.js';
import { LevelScale, TopikPage } from './Shell.jsx';

const SKILL = { listening: 'Listening', reading: 'Reading', writing: 'Writing', speaking: 'Speaking' };
const byId = Object.fromEntries(exam.formats.map((f) => [f.id, f]));

function FormatTable({ format }) {
  return (
    <article className="card glance__card">
      <header>
        <h3 className="h3">{format.name} <span className="muted">· {format.mode}</span></h3>
        <span className="muted">{format.levels} · {format.minutes} min · out of {format.max}</span>
      </header>
      <table className="ttable">
        <caption className="visually-hidden">{format.name}, {format.mode}: sections</caption>
        <thead><tr><th scope="col">Section</th><th scope="col">Questions</th><th scope="col">Time</th><th scope="col">Points</th></tr></thead>
        <tbody>
          {format.sections.map((s) => (
            <tr key={s.skill}><th scope="row">{SKILL[s.skill]}</th><td className="num">{s.questions}</td><td className="num">{s.minutes} min</td><td className="num">{s.points}</td></tr>
          ))}
        </tbody>
      </table>
      {format.sessions && <p className="muted tsmall">{format.sessions}</p>}
      <LevelScale format={format} />
    </article>
  );
}

const TOC = [
  ['format', 'Format'], ['levels', 'Levels and scores'], ['writing', 'How writing is scored'], ['schedule', '2027 dates'],
  ['fees', 'Fees and registration'], ['papers', 'Past papers'], ['materials', 'Which materials are real'], ['related', 'Related tests'],
];

export default function Guide() {
  return (
    <TopikPage
      eyebrow="TOPIK preparation"
      title="The TOPIK exam guide"
      titleKo="한국어능력시험 안내"
      lede="What the test looks like, how it is scored, when it runs and what it costs, with links to the official sources. Check topik.go.kr before you register: dates and fees can change."
    >
      <nav className="toc" aria-label="On this page">
        {TOC.map(([id, label]) => <a key={id} href={`#${id}`} className="chip">{label}</a>)}
      </nav>

      <section className="tsection" id="format" aria-labelledby="format-title">
        <h2 className="h2" id="format-title">Format</h2>
        <p className="lede-sm">TOPIK I is for beginners and awards Levels 1–2. TOPIK II is for intermediate and advanced learners and awards Levels 3–6. Both run on paper (PBT) and on computer (IBT), and TOPIK Speaking is a separate test.</p>
        <div className="glance">
          <FormatTable format={byId['I-PBT']} />
          <FormatTable format={byId['II-PBT']} />
          <FormatTable format={byId['I-IBT']} />
          <FormatTable format={byId['II-IBT']} />
        </div>
      </section>

      <section className="tsection" id="levels" aria-labelledby="levels-title">
        <h2 className="h2" id="levels-title">Levels and scores</h2>
        <ul className="facts">{exam.facts.map((f) => <li key={f}>{f}</li>)}</ul>
        <div className="card glance__card">
          <h3 className="h3">TOPIK Speaking</h3>
          <p className="muted">6 questions in 30 minutes, out of 200, on computer. A separate score report.</p>
          <LevelScale format={byId.Speaking} />
        </div>
        <h3 className="h3 tsection--sm">What the levels are used for</h3>
        <ul className="facts">{exam.uses.map((u) => <li key={u}>{u}</li>)}</ul>
        <p className="muted tsmall">Each university, employer and visa office sets its own required level. Check with them.</p>
      </section>

      <section className="tsection" id="writing" aria-labelledby="writing-title">
        <h2 className="h2" id="writing-title">How writing is scored</h2>
        <div className="glance">
          {['q53', 'q54'].map((q) => {
            const r = exam.writingRubric[q];
            return (
              <article key={q} className="card glance__card">
                <h3 className="h3">{q.toUpperCase()}: {r.points} points</h3>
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
        <p className="muted tsmall">{exam.writingRubric.note} <a href={exam.sources.writingGuide} target="_blank" rel="noopener noreferrer">Official writing guide (PDF)</a></p>
      </section>

      <section className="tsection" id="schedule" aria-labelledby="schedule-title">
        <h2 className="h2" id="schedule-title">2027 test dates in Korea</h2>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="2027 test dates (scrolls sideways)">
          <table className="ttable">
            <caption className="visually-hidden">TOPIK 2027 schedule in Korea</caption>
            <thead><tr><th scope="col">Test</th><th scope="col">Korea registration</th><th scope="col">Test date</th><th scope="col">Results</th></tr></thead>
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
        <h2 className="h2" id="fees-title">Fees and registration</h2>
        <div className="glance">
          <article className="card glance__card">
            <h3 className="h3">Fees in Korea</h3>
            <table className="ttable">
              <caption className="visually-hidden">TOPIK fees in Korea</caption>
              <tbody>
                {exam.fees.korea.map((f) => <tr key={f.test}><th scope="row">{f.test}</th><td className="num">{f.fee}</td></tr>)}
              </tbody>
            </table>
            <p className="muted tsmall">{exam.fees.note}</p>
          </article>
          <article className="card glance__card">
            <h3 className="h3">How to register</h3>
            <ul className="facts">{exam.registration.map((r) => <li key={r}>{r}</li>)}</ul>
          </article>
        </div>
      </section>

      <section className="tsection" id="papers" aria-labelledby="papers-title">
        <h2 className="h2" id="papers-title">Official past papers</h2>
        <p>NIIED has released these paper tests, free on topik.go.kr with audio and answer keys. Save the most recent ones for full mock exams near your test date.</p>
        <ul className="paper-list" role="list">
          {exam.pastPapers.map((p) => <li key={p} className="chip">{p}</li>)}
        </ul>
        <p><a className="btn" href={exam.sources.pastPapers} target="_blank" rel="noopener noreferrer">Open the past-paper archive on topik.go.kr</a></p>
      </section>

      <section className="tsection" id="materials" aria-labelledby="materials-title">
        <h2 className="h2" id="materials-title">Which materials are real</h2>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Which materials are real (scrolls sideways)">
          <table className="ttable">
            <caption className="visually-hidden">How to read practice material labels</caption>
            <thead><tr><th scope="col">Material</th><th scope="col">Where</th><th scope="col">What it is</th></tr></thead>
            <tbody>
              {exam.legitimate.map((l) => <tr key={l.kind}><th scope="row">{l.kind}</th><td>{l.where}</td><td>{l.verdict}</td></tr>)}
            </tbody>
          </table>
        </div>
      </section>

      <section className="tsection" id="related" aria-labelledby="related-title">
        <h2 className="h2" id="related-title">Related tests and changes</h2>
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
        <h2 className="h2" id="sources-title">Official sources</h2>
        <ul className="facts">
          <li><a href={exam.sources.topik} target="_blank" rel="noopener noreferrer">topik.go.kr</a>: registration, schedules, results, past papers</li>
          <li><a href={exam.sources.niied} target="_blank" rel="noopener noreferrer">NIIED TOPIK overview</a>: format, scoring and uses</li>
          <li><a href={exam.sources.ibtListening} target="_blank" rel="noopener noreferrer">IBT tutorial</a> and <a href={exam.sources.ibtWriting} target="_blank" rel="noopener noreferrer">IBT writing tutorial</a>: try the computer interface</li>
          <li><a href={exam.sources.writingGuide} target="_blank" rel="noopener noreferrer">TOPIK II writing guide</a> and <a href={exam.sources.wongojiGuide} target="_blank" rel="noopener noreferrer">원고지 guide</a> (PDF)</li>
        </ul>
        <p className="muted tsmall">{exam.note}</p>
      </section>
    </TopikPage>
  );
}
