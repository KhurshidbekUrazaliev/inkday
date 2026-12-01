import { Link } from 'react-router-dom';
import { ArrowRight } from '../components/Icons.jsx';
import { useTopik } from '../hooks/useTopik.js';
import { TESTS, testMeta } from './data.js';
import { OriginalNote, TopikPage } from './Shell.jsx';

const KIND = { diagnostic: 'Level check', mock: 'Mock test', section: 'Timed section' };

export default function Tests() {
  const state = useTopik();
  const history = state.tests.filter((t) => testMeta(t.id));
  return (
    <TopikPage
      eyebrow="TOPIK preparation"
      title="Mock tests"
      titleKo="모의고사"
      lede="Timed tests with the real question order, an answer sheet and limited replays. Results show your score on the official scale, an estimated level and how you did on each question type."
    >
      <ul className="tlist tests" role="list">
        {TESTS.map((t) => {
          const tries = history.filter((h) => h.id === t.slug);
          const best = tries.reduce((b, h) => (b == null || h.result.projected > b.result.projected ? h : b), null);
          return (
            <li key={t.slug}>
              <Link to={`/topik/test/${t.slug}`} className="trow card">
                <span className="chip">{KIND[t.kind]}</span>
                <span className="trow__main">
                  <b>{t.title}</b>
                  <span className="muted">{t.summary}</span>
                </span>
                <span className="trow__side muted num">
                  {t.minutes} min
                  {best && t.kind !== 'diagnostic' && <><br />Best {best.result.projected}/{best.result.fullMax}</>}
                </span>
                <ArrowRight className="trow__go" />
              </Link>
            </li>
          );
        })}
      </ul>

      <section className="tsection" aria-labelledby="how-title">
        <h2 className="h2" id="how-title">How the scores work</h2>
        <div className="teach">
          <div className="teach__block">
            <h3 className="h3">Scaled to the real exam</h3>
            <p>These mocks are shorter than the real test. Each section is scored out of 100, as on the paper test, so a result reads like a real score: out of 200 for TOPIK I and out of 300 for TOPIK II. If you skip a section, the total is projected from the sections you took.</p>
          </div>
          <div className="teach__block">
            <h3 className="h3">An estimate, not a certificate</h3>
            <p>The level uses the official cut-offs, but a short original mock cannot predict a real result exactly. Aim 10 to 20 points above the cut-off you need, and confirm with a full official past paper from topik.go.kr before test day.</p>
          </div>
        </div>
      </section>

      {history.length > 0 && (
        <section className="tsection" aria-labelledby="history-title">
          <h2 className="h2" id="history-title">Your results</h2>
          <div className="table-scroll" tabIndex={0} role="region" aria-label="Your results (scrolls sideways)">
            <table className="ttable">
              <caption className="visually-hidden">Your test results, newest first</caption>
              <thead><tr><th scope="col">Date</th><th scope="col">Test</th><th scope="col">Score</th><th scope="col">Estimated level</th><th scope="col">Time</th></tr></thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.at}>
                    <td>{new Date(h.at).toLocaleDateString('en', { day: 'numeric', month: 'short' })}</td>
                    <th scope="row">{testMeta(h.id).title}</th>
                    <td className="num">{h.result.projected} / {h.result.fullMax}</td>
                    <td>{h.result.level ? `Level ${h.result.level}` : 'Below the first level'}</td>
                    <td className="num">{Math.round(h.seconds / 60)} min</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <OriginalNote />
    </TopikPage>
  );
}

