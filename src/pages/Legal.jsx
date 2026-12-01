import { BRAND } from '../data/brand.js';
import { locale } from '../i18n/index.js';

// Legal pages are whole texts, so each language has its own version rather than per-sentence keys.
const mail = <a href="mailto:ummahfaris@gmail.com">ummahfaris@gmail.com</a>;

const PRIVACY = {
  en: (
    <>
      <h1 className="display">Privacy</h1>
      <p>Last updated 1 December 2026.</p>
      <h2>What is stored</h2>
      <p>Your profile (the name you enter, the language you are learning and your daily goal), your practice progress (which words you answered, when they are due for review, your streak), your TOPIK practice (lesson scores, mock test answers and results, including anything you write, and the review notebook), your light or dark theme choice, whether practice sound effects are on, and the interface language you picked. All of it is saved in your browser’s local storage on your device. They are never sent to us or anyone else.</p>
      <h2>Backup files</h2>
      <p>If you download a backup, the file holds your profile, your practice progress and your TOPIK practice. It is made on your device and saved wherever you choose; it is not sent to us. Anyone with the file can read what is in it, so keep it as you would any personal file. Restoring a backup reads the file on your device and replaces what is saved in that browser.</p>
      <h2>No accounts, no tracking</h2>
      <p>Signing in only saves a name on your own device: there is no account, password or email. The site has no analytics, no advertising and no tracking cookies.</p>
      <h2>Third parties</h2>
      <p>The site is hosted on GitHub Pages, which may log basic request data such as IP addresses as described in GitHub’s privacy statement. Fonts are loaded from the jsDelivr CDN (Pretendard) and Google Fonts (Noto Serif KR), which receive your IP address when the fonts download. Pronunciation plays short recorded audio files served from this site, made in advance with an open text-to-speech model. If a file can’t load, your device’s built-in speech voice is used instead, and that audio is generated on your device.</p>
      <h2>Deleting your data</h2>
      <p>Clear this site’s data in your browser settings to remove all saved progress.</p>
      <h2>Contact</h2>
      <p>Questions about privacy: email Khurshidbek at {mail}.</p>
    </>
  ),
  uz: (
    <>
      <h1 className="display">Maxfiylik</h1>
      <p>Oxirgi yangilanish: 2026-yil 1-dekabr.</p>
      <h2>Nimalar saqlanadi</h2>
      <p>Profilingiz (kiritgan ismingiz, oʻrganayotgan tilingiz va kunlik maqsadingiz), mashq natijalaringiz (qaysi soʻzlarga javob berganingiz, ularni qachon takrorlash kerakligi, ketma-ket kunlaringiz), TOPIK mashqlaringiz (darslar boʻyicha ballar, sinov testlaridagi javoblar va natijalar, jumladan yozgan matnlaringiz, hamda xatolar daftari), yorugʻ yoki qorongʻi mavzu tanlovingiz, mashqdagi tovush effektlari yoqilgan-yoqilmaganligi va tanlagan interfeys tilingiz. Bularning barchasi qurilmangizdagi brauzerning mahalliy xotirasida (local storage) saqlanadi. Ular hech qachon bizga yoki boshqa birovga yuborilmaydi.</p>
      <h2>Zaxira fayllari</h2>
      <p>Zaxira nusxani yuklab olsangiz, faylda profilingiz, mashq natijalaringiz va TOPIK mashqlaringiz boʻladi. Fayl qurilmangizda yaratiladi va siz tanlagan joyda saqlanadi; u bizga yuborilmaydi. Faylga ega boʻlgan har kim uning ichidagini oʻqiy oladi, shuning uchun uni boshqa shaxsiy fayllaringiz kabi saqlang. Tiklashda fayl qurilmangizda oʻqiladi. Undagi profil, mashq va TOPIK maʼlumotlari shu brauzerdagi tegishli maʼlumotlar oʻrnini egallaydi.</p>
      <h2>Hisob ham, kuzatuv ham yoʻq</h2>
      <p>Kirish uchun hisob ochish, parol yoki elektron pochta manzilini kiritish talab qilinmaydi. Kiritgan ismingiz faqat qurilmangizda saqlanadi. Saytda analitika, reklama va kuzatuvchi cookie fayllari yoʻq.</p>
      <h2>Uchinchi tomonlar</h2>
      <p>Sayt GitHub Pagesʼda joylashgan. GitHub oʻzining maxfiylik bayonotida yozilganidek, IP manzil kabi soʻrovlar haqidagi oddiy maʼlumotlarni qayd etishi mumkin. Shriftlar jsDelivr CDN (Pretendard) va Google Fonts (Noto Serif KR) orqali yuklanadi; shriftlar yuklanayotganda ular IP manzilingizni oladi. Talaffuz audioyozuvlari matnni nutqqa aylantiruvchi ochiq model yordamida oldindan tayyorlangan va shu saytdan yuklanadi. Fayl yuklanmasa, qurilmangizning nutq sintezatori matnni qurilmaning oʻzida ovoz chiqarib oʻqiydi.</p>
      <h2>Maʼlumotlaringizni oʻchirish</h2>
      <p>Saqlangan barcha natijalarni oʻchirish uchun brauzer sozlamalarida shu sayt maʼlumotlarini tozalang.</p>
      <h2>Bogʻlanish</h2>
      <p>Maxfiylik boʻyicha savollar boʻlsa, Khurshidbekka {mail} manziliga yozing.</p>
    </>
  ),
};

const TERMS = {
  en: (
    <>
      <h1 className="display">Terms of use</h1>
      <p>Last updated 28 November 2026.</p>
      <h2>Using the site</h2>
      <p>{BRAND} is a free study tool. You may use it for personal learning. Please don’t copy the site or its word lists to republish them elsewhere.</p>
      <h2>Accuracy</h2>
      <p>Word lists are checked carefully, but mistakes can happen. Translations give the common meanings of a word, not every meaning. If you find an error, please report it.</p>
      <h2>No warranty</h2>
      <p>The site is provided as is, without any warranty. Your saved progress lives in your browser and can be lost if browser data is cleared.</p>
      <h2>Owner and contact</h2>
      {/* TODO(owner): add the country the site is run from, if wanted. */}
      <p>The site is developed and run by Khurshidbek. To report an error in a word list or ask a question, email {mail}.</p>
    </>
  ),
  uz: (
    <>
      <h1 className="display">Foydalanish shartlari</h1>
      <p>Oxirgi yangilanish: 2026-yil 28-noyabr.</p>
      <h2>Saytdan foydalanish</h2>
      <p>{BRAND} bepul oʻquv vositasidir. Undan shaxsiy taʼlim uchun foydalanishingiz mumkin. Iltimos, saytni yoki undagi soʻzlar roʻyxatini boshqa joyda qayta eʼlon qilish uchun nusxalamang.</p>
      <h2>Aniqlik</h2>
      <p>Soʻzlar roʻyxati sinchiklab tekshiriladi, lekin xatolar boʻlishi mumkin. Tarjimalarda soʻzning hamma emas, eng koʻp ishlatiladigan maʼnolari berilgan. Xato topsangiz, iltimos, xabar bering.</p>
      <h2>Kafolat yoʻq</h2>
      <p>Sayt hech qanday kafolatsiz, “boricha” taqdim etiladi. Saqlangan natijalaringiz brauzeringizda turadi va brauzer maʼlumotlari tozalansa, yoʻqolishi mumkin.</p>
      <h2>Egasi va bogʻlanish</h2>
      <p>Saytni Khurshidbek ishlab chiqqan va yuritadi. Soʻzlar roʻyxatidagi xato haqida xabar berish yoki savol berish uchun {mail} manziliga yozing.</p>
    </>
  ),
};

export function Privacy() {
  return (
    <article className="prose-page wrap">
      <div className="prose">{PRIVACY[locale()] ?? PRIVACY.en}</div>
    </article>
  );
}

export function Terms() {
  return (
    <article className="prose-page wrap">
      <div className="prose">{TERMS[locale()] ?? TERMS.en}</div>
    </article>
  );
}
