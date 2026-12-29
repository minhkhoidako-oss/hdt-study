// HDT Study configuration
// Google Sheets CSV source for the Documents sheet.
const GOOGLE_SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSMXc05u9ydSqi-ubYTI10TJGIBE2gRkkb5nd_F2VXNKYTJd0BYxls7GxE7gl5L1H2Q8D9FUS_XvOiw/pub?output=csv';
const GOOGLE_ARTICLES_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSMXc05u9ydSqi-ubYTI10TJGIBE2gRkkb5nd_F2VXNKYTJd0BYxls7GxE7gl5L1H2Q8D9FUS_XvOiw/pub?output=csv';

// Centralized HDT Ecosystem URLs (Single Source of Truth)
const HDT_STUDY_URL = 'https://tailieu.hdt.io.vn/';
const HDT_EXAM_URL = 'https://luyende.hdt.io.vn/';
const HDT_UNI_URL = 'https://uni.hdt.io.vn/';

// Centralized HDT Official Social Media Channels (Single Source of Truth)
const HDT_SOCIAL_LINKS = {
  facebook: 'https://www.facebook.com/share/1EmwN33xhu/',
  tiktok: 'https://www.tiktok.com/@hdt.education',
  youtube: 'https://www.youtube.com/@HDT1704'
};
const HDT_SOCIAL_SAME_AS = [
  HDT_SOCIAL_LINKS.facebook,
  HDT_SOCIAL_LINKS.tiktok,
  HDT_SOCIAL_LINKS.youtube
];

if (typeof window !== 'undefined') {
  window.HDT_ECOSYSTEM_URLS = {
    study: HDT_STUDY_URL,
    exam: HDT_EXAM_URL,
    uni: HDT_UNI_URL
  };
  window.HDT_SOCIAL_LINKS = Object.freeze({ ...HDT_SOCIAL_LINKS });
  window.HDT_SOCIAL_SAME_AS = Object.freeze(HDT_SOCIAL_SAME_AS.slice());
}
