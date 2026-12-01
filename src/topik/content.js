// The TOPIK catalog, exam facts and resource directory in the interface language.
// Uzbek pages lay src/data/ko/topik/uz/*.json over the English files (see src/i18n/overlay.js).
import catalogEn from '../data/ko/topik/catalog.json';
import examEn from '../data/ko/topik/exam.json';
import resourcesEn from '../data/ko/topik/resources.json';
import catalogUz from '../data/ko/topik/uz/catalog.json';
import examUz from '../data/ko/topik/uz/exam.json';
import resourcesUz from '../data/ko/topik/uz/resources.json';
import { locale } from '../i18n/index.js';
import { overlay } from '../i18n/overlay.js';

const uz = locale() === 'uz';
export const catalog = uz ? overlay(catalogEn, catalogUz) : catalogEn;
export const exam = uz ? overlay(examEn, examUz) : examEn;
export const resources = uz ? overlay(resourcesEn, resourcesUz) : resourcesEn;
