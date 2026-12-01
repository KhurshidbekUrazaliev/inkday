import { TLink } from './Motion.jsx';
import { useCourse } from '../hooks/useCourse.js';
import { BRAND } from '../data/brand.js';
import { UZBEK_LIVE, t } from '../i18n/index.js';
import { LocaleSwitch } from './LocaleSwitch.jsx';

export function Footer() {
  const course = useCourse();
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer__top">
          <p className="footer__motto">
            <span lang={course.lang} dir={course.dir}>{course.motto}</span>
            <span className="footer__sub">
              {t('{course}: ten words a day, {days} days, {words} words.', { course: course.name, days: course.days.length, words: course.allWords.length })}
            </span>
          </p>
          <ul className="footer__links">
            <li><TLink to={course.path('/course')}>{t('Course')}</TLink></li>
            <li><TLink to={course.path('/letters')}>{t('Letters')}</TLink></li>
            <li><TLink to={course.path('/review')} native={course.reviewNative} en="Review">{t('Review')}</TLink></li>
            {course.id === 'ko' && <li><TLink to="/topik">{t('TOPIK preparation')}</TLink></li>}
            <li><TLink to="/install">{t('Install app')}</TLink></li>
            <li><TLink to="/privacy">{t('Privacy')}</TLink></li>
            <li><TLink to="/terms">{t('Terms')}</TLink></li>
          </ul>
        </div>
        <div className="footer__legal">
          <span>© {new Date().getFullYear()} {BRAND}</span>
          {UZBEK_LIVE && <LocaleSwitch />}
          <span>
            {t('Developed by Khurshidbek')} · <a href="mailto:ummahfaris@gmail.com">ummahfaris@gmail.com</a>
          </span>
          <span>
            {t('No account needed. Your profile and progress stay on this device.')}{' '}
            <TLink to={`${course.path('/progress')}#backup`}>{t('Back up your progress')}</TLink>
          </span>
        </div>
      </div>
    </footer>
  );
}
