import { useState } from 'react';
import { resources as data } from './content.js';
import { TopikPage } from './Shell.jsx';
import { t, tc } from '../i18n/index.js';

const FILTERS = () => [
  ['all', t('All')], ['listening', tc('skill', 'Listening')], ['reading', tc('skill', 'Reading')], ['writing', tc('skill', 'Writing')],
  ['vocabulary', t('Vocabulary')], ['grammar', t('Grammar')], ['exam', t('Exam information')],
];
const host = (url) => new URL(url).hostname.replace(/^www\./, '');

export default function Resources() {
  const [skill, setSkill] = useState('all');
  const [freeOnly, setFreeOnly] = useState(false);
  const match = (r) => (skill === 'all' || r.skills.includes(skill)) && (!freeOnly || /free|bepul/i.test(r.cost));
  return (
    <TopikPage
      eyebrow={t('TOPIK preparation')}
      title={t('Resources')}
      titleKo="학습 자료"
      lede={t('Where to find real past papers, free official courses and the best outside practice. Official means published by NIIED, the TOPIK office or a Korean government institute; everything else is unofficial and labelled so.')}
    >
      <div className="filters" role="group" aria-label={t('Filter resources')}>
        {FILTERS().map(([id, label]) => (
          <button key={id} type="button" className="chip chip--btn" aria-pressed={skill === id} onClick={() => setSkill(id)}>{label}</button>
        ))}
        <label className="toggle">
          <input type="checkbox" checked={freeOnly} onChange={(e) => setFreeOnly(e.target.checked)} /> {t('Free only')}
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
                      {r.official ? <span className="badge badge--good">{t('Official')}</span> : <span className="badge">{t('Unofficial')}</span>}
                      <span className="muted">{r.cost}</span>
                      <span className="muted">{t('Levels {levels}', { levels: r.levels })}</span>
                    </span>
                    <b className="res__name">{r.name}</b>
                    <span className="res__best">{r.bestFor}</span>
                    <span className="muted res__note">{r.note}</span>
                    <span className="res__host">{host(r.url)}<span className="visually-hidden"> {t('(opens in a new tab)')}</span></span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <section className="tsection" aria-labelledby="search-title">
        <h2 className="h2" id="search-title">{t('Search in Korean to find more')}</h2>
        <dl className="phrases">
          {data.searchTerms.map((term) => <div key={term.ko}><dt lang="ko">{term.ko}</dt><dd>{term.en}</dd></div>)}
        </dl>
        <p className="muted tsmall">{t('Avoid anything sold as “leaked” recent questions. NIIED forbids leaking or reproducing TOPIK questions.')} {data.note}</p>
      </section>
    </TopikPage>
  );
}
