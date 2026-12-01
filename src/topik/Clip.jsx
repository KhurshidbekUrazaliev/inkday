import { useEffect, useRef, useState } from 'react';
import { t, tn } from '../i18n/index.js';
import { Play, Speaker } from '../components/Icons.jsx';
import { bestKoreanVoice } from '../lib/speech.js';
import { audioUrl } from './data.js';

// Speak a script with the device voice when the recording cannot load (offline, first visit).
function speakScript(script, rate, onEnd) {
  const synth = window.speechSynthesis;
  if (!synth) return onEnd();
  synth.cancel();
  const voice = bestKoreanVoice(synth.getVoices());
  script.forEach((line, i) => {
    const u = new SpeechSynthesisUtterance(line.text);
    u.lang = 'ko-KR';
    if (voice) u.voice = voice;
    u.rate = rate;
    u.pitch = line.who === '남' ? 0.8 : line.who === '여' ? 1.15 : 1;
    if (i === script.length - 1) u.onend = onEnd;
    synth.speak(u);
  });
}

/**
 * The recording for a listening item. `limit` caps the plays (mock tests); `plays` is how many
 * have been used. Practice allows a slower replay.
 */
export function Clip({ item, limit = Infinity, plays = 0, onPlay, slowOption = true, label = t('Play the recording') }) {
  const clipId = item.audio.clip ?? item.id;
  const audio = useRef(null);
  const [state, setState] = useState('idle'); // idle | playing | done
  const [progress, setProgress] = useState(0);
  const [slow, setSlow] = useState(false);
  const left = limit === Infinity ? null : Math.max(0, limit - plays);

  useEffect(() => {
    const a = new window.Audio(audioUrl(clipId));
    a.preload = 'auto';
    a.addEventListener('timeupdate', () => setProgress(a.duration ? a.currentTime / a.duration : 0));
    a.addEventListener('ended', () => {
      setState('done');
      setProgress(1);
    });
    audio.current = a;
    return () => {
      a.pause();
      a.src = '';
      window.speechSynthesis?.cancel();
    };
  }, [clipId]);

  const play = () => {
    if (left === 0 || state === 'playing') return;
    const a = audio.current;
    setState('playing');
    setProgress(0);
    onPlay?.();
    const fallback = () => speakScript(item.audio.script, slow ? 0.75 : 0.95, () => {
      setState('done');
      setProgress(1);
    });
    if (!a || a.error) return fallback();
    a.currentTime = 0;
    a.playbackRate = slow ? 0.8 : 1;
    a.play().catch(fallback);
  };

  return (
    <div className="clip" data-state={state}>
      <button type="button" className="clip__play btn btn--accent" onClick={play} disabled={left === 0 || state === 'playing'}>
        {state === 'playing' ? <Speaker /> : <Play />}
        {state === 'playing' ? t('Playing…') : state === 'done' ? t('Play again') : label}
      </button>
      <div className="clip__bar" aria-hidden="true"><span style={{ transform: `scaleX(${progress})` }} /></div>
      {left !== null && <span className="clip__left muted">{tn(left, '{n} play left', '{n} plays left')}</span>}
      {slowOption && limit === Infinity && (
        <label className="clip__slow">
          <input type="checkbox" checked={slow} onChange={(e) => setSlow(e.target.checked)} /> {t('Slower')}
        </label>
      )}
      <span className="visually-hidden" aria-live="polite">{state === 'playing' ? t('Recording playing') : state === 'done' ? t('Recording finished') : ''}</span>
    </div>
  );
}
