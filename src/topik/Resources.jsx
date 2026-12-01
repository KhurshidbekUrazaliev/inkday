import { useState } from 'react';
import data from '../data/ko/topik/resources.json';
import { TopikPage } from './Shell.jsx';

const FILTERS = [
  ['all', 'All'], ['listening', 'Listening'], ['reading', 'Reading'], ['writing', 'Writing'],
  ['vocabulary', 'Vocabulary'], ['grammar', 'Grammar'], ['exam', 'Exam information'],
];
const host = (url) => new URL(url).hostname.replace(/^www\./, '');

export default function Resources() {
  const [skill, setSkill] = useState('all');
  const [freeOnly, setFreeOnly] = useState(false);
  const match = (r) => (skill === 'all' || r.skills.includes(skill)) && (!freeOnly || /free/i.test(r.cost));
  return (
    <TopikPage
      eyebrow="TOPIK preparation"
      title="Resources"
      titleKo="학습 자료"
      lede="Where to find real past papers, free official courses and the best outside practice. Official means published by NIIED, the TOPIK office or a Korean government institute; everything else is unofficial and labelled so."
    >
      <div className="filters" role="group" aria-label="Filter resources">
        {FILTERS.map(([id, label]) => (
          <button key={id} type="button" className="chip chip--btn" aria-pressed={skill === id} onClick={() => setSkill(id)}>{label}</button>
        ))}
        <label className="toggle">
          <input type="checkbox" checked={freeOnly} onChange={(e) => setFreeOnly(e.target.checked)} /> Free only
        </label>
      </div>

      {data.groups.map((g) => {
        const items = data.items.filter((r) => r.group === g.id && match(r));
        if (!items.length) return null;
        return (
          <section key={g.id} className="tsection" aria-labelledby={`g-${g.id}`}>
            <h2 className="h2" id={`g-${g.id}`}>{g.title}</h2>
            <p className="muted res-intro">{g.intro}</p>
            <ul className="res-grid" role="list">
              {items.map((r) => (
                <li key={r.id}>
                  <a className="res card" href={r.url} target="_blank" rel="noopener noreferrer">
                    <span className="res__top">
                      {r.official ? <span className="badge badge--good">Official</span> : <span className="badge">Unofficial</span>}
                      <span className="muted">{r.cost}</span>
                      <span className="muted">Levels {r.levels}</span>
                    </span>
                    <b className="res__name">{r.name}</b>
                    <span className="res__best">{r.bestFor}</span>
                    <span className="muted res__note">{r.note}</span>
                    <span className="res__host">{host(r.url)}<span className="visually-hidden"> (opens in a new tab)</span></span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <section className="tsection" aria-labelledby="search-title">
        <h2 className="h2" id="search-title">Search in Korean to find more</h2>
        <dl className="phrases">
          {data.searchTerms.map((t) => <div key={t.ko}><dt lang="ko">{t.ko}</dt><dd>{t.en}</dd></div>)}
        </dl>
        <p className="muted tsmall">Avoid anything sold as “leaked” recent questions. NIIED forbids leaking or reproducing TOPIK questions. {data.note}</p>
      </section>
    </TopikPage>
  );
}
