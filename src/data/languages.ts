export interface LanguageOption {
  code: string;
  speechCode: string;
  name: string;
  nativeName: string;
  region:
    | "Southeast Asia"
    | "East Asia"
    | "South Asia"
    | "Europe"
    | "Middle East & Africa"
    | "Americas & Pacific";
  rtl?: boolean;
}

export const LANGUAGES: LanguageOption[] = [
  // Southeast Asia
  { code: "km", speechCode: "km-KH", name: "Khmer", nativeName: "ភាសាខ្មែរ", region: "Southeast Asia" },
  { code: "th", speechCode: "th-TH", name: "Thai", nativeName: "ไทย", region: "Southeast Asia" },
  { code: "vi", speechCode: "vi-VN", name: "Vietnamese", nativeName: "Tiếng Việt", region: "Southeast Asia" },
  { code: "lo", speechCode: "lo-LA", name: "Lao", nativeName: "ລາວ", region: "Southeast Asia" },
  { code: "my", speechCode: "my-MM", name: "Burmese", nativeName: "မြန်មာ", region: "Southeast Asia" },
  { code: "id", speechCode: "id-ID", name: "Indonesian", nativeName: "Bahasa Indonesia", region: "Southeast Asia" },
  { code: "ms", speechCode: "ms-MY", name: "Malay", nativeName: "Bahasa Melayu", region: "Southeast Asia" },
  { code: "tl", speechCode: "fil-PH", name: "Filipino / Tagalog", nativeName: "Tagalog", region: "Southeast Asia" },
  { code: "jv", speechCode: "jv-ID", name: "Javanese", nativeName: "Basa Jawa", region: "Southeast Asia" },
  { code: "su", speechCode: "su-ID", name: "Sundanese", nativeName: "Basa Sunda", region: "Southeast Asia" },
  { code: "ceb", speechCode: "ceb-PH", name: "Cebuano", nativeName: "Sinugboanon", region: "Southeast Asia" },

  // East Asia
  { code: "zh", speechCode: "zh-CN", name: "Chinese (Simplified)", nativeName: "简体中文", region: "East Asia" },
  { code: "zh-TW", speechCode: "zh-TW", name: "Chinese (Traditional)", nativeName: "繁體中文", region: "East Asia" },
  { code: "ja", speechCode: "ja-JP", name: "Japanese", nativeName: "日本語", region: "East Asia" },
  { code: "ko", speechCode: "ko-KR", name: "Korean", nativeName: "한국어", region: "East Asia" },
  { code: "mn", speechCode: "mn-MN", name: "Mongolian", nativeName: "Монгол", region: "East Asia" },

  // South Asia
  { code: "hi", speechCode: "hi-IN", name: "Hindi", nativeName: "हिन्दी", region: "South Asia" },
  { code: "bn", speechCode: "bn-BD", name: "Bengali", nativeName: "বাংলা", region: "South Asia" },
  { code: "ta", speechCode: "ta-IN", name: "Tamil", nativeName: "தமிழ்", region: "South Asia" },
  { code: "te", speechCode: "te-IN", name: "Telugu", nativeName: "తెలుగు", region: "South Asia" },
  { code: "mr", speechCode: "mr-IN", name: "Marathi", nativeName: "मराठी", region: "South Asia" },
  { code: "gu", speechCode: "gu-IN", name: "Gujarati", nativeName: "ગુજરાતી", region: "South Asia" },
  { code: "kn", speechCode: "kn-IN", name: "Kannada", nativeName: "ಕನ್ನಡ", region: "South Asia" },
  { code: "ml", speechCode: "ml-IN", name: "Malayalam", nativeName: "മലയാളം", region: "South Asia" },
  { code: "pa", speechCode: "pa-IN", name: "Punjabi", nativeName: "ਪੰਜਾਬੀ", region: "South Asia" },
  { code: "ur", speechCode: "ur-PK", name: "Urdu", nativeName: "اردو", region: "South Asia", rtl: true },
  { code: "ne", speechCode: "ne-NP", name: "Nepali", nativeName: "नेपाली", region: "South Asia" },
  { code: "si", speechCode: "si-LK", name: "Sinhala", nativeName: "සිංහල", region: "South Asia" },

  // Americas & Pacific
  { code: "en", speechCode: "en-US", name: "English", nativeName: "English", region: "Americas & Pacific" },
  { code: "es", speechCode: "es-ES", name: "Spanish", nativeName: "Español", region: "Americas & Pacific" },
  { code: "pt", speechCode: "pt-BR", name: "Portuguese", nativeName: "Português", region: "Americas & Pacific" },
  { code: "fr-CA", speechCode: "fr-CA", name: "French (Canada)", nativeName: "Français (Canada)", region: "Americas & Pacific" },
  { code: "ht", speechCode: "ht-HT", name: "Haitian Creole", nativeName: "Kreyòl Ayisyen", region: "Americas & Pacific" },
  { code: "haw", speechCode: "haw-US", name: "Hawaiian", nativeName: "ʻŌlelo Hawaiʻi", region: "Americas & Pacific" },
  { code: "mi", speechCode: "mi-NZ", name: "Māori", nativeName: "Te Reo Māori", region: "Americas & Pacific" },

  // Europe
  { code: "fr", speechCode: "fr-FR", name: "French", nativeName: "Français", region: "Europe" },
  { code: "de", speechCode: "de-DE", name: "German", nativeName: "Deutsch", region: "Europe" },
  { code: "it", speechCode: "it-IT", name: "Italian", nativeName: "Italiano", region: "Europe" },
  { code: "nl", speechCode: "nl-NL", name: "Dutch", nativeName: "Nederlands", region: "Europe" },
  { code: "ru", speechCode: "ru-RU", name: "Russian", nativeName: "Русский", region: "Europe" },
  { code: "uk", speechCode: "uk-UA", name: "Ukrainian", nativeName: "Українська", region: "Europe" },
  { code: "pl", speechCode: "pl-PL", name: "Polish", nativeName: "Polski", region: "Europe" },
  { code: "sv", speechCode: "sv-SE", name: "Swedish", nativeName: "Svenska", region: "Europe" },
  { code: "no", speechCode: "nb-NO", name: "Norwegian", nativeName: "Norsk", region: "Europe" },
  { code: "da", speechCode: "da-DK", name: "Danish", nativeName: "Dansk", region: "Europe" },
  { code: "fi", speechCode: "fi-FI", name: "Finnish", nativeName: "Suomi", region: "Europe" },
  { code: "cs", speechCode: "cs-CZ", name: "Czech", nativeName: "Čeština", region: "Europe" },
  { code: "sk", speechCode: "sk-SK", name: "Slovak", nativeName: "Slovenčina", region: "Europe" },
  { code: "ro", speechCode: "ro-RO", name: "Romanian", nativeName: "Română", region: "Europe" },
  { code: "hu", speechCode: "hu-HU", name: "Hungarian", nativeName: "Magyar", region: "Europe" },
  { code: "el", speechCode: "el-GR", name: "Greek", nativeName: "Ελληνικά", region: "Europe" },
  { code: "bg", speechCode: "bg-BG", name: "Bulgarian", nativeName: "Български", region: "Europe" },
  { code: "hr", speechCode: "hr-HR", name: "Croatian", nativeName: "Hrvatski", region: "Europe" },
  { code: "sr", speechCode: "sr-RS", name: "Serbian", nativeName: "Српски", region: "Europe" },
  { code: "sl", speechCode: "sl-SI", name: "Slovenian", nativeName: "Slovenščina", region: "Europe" },
  { code: "et", speechCode: "et-EE", name: "Estonian", nativeName: "Eesti", region: "Europe" },
  { code: "lv", speechCode: "lv-LV", name: "Latvian", nativeName: "Latviešu", region: "Europe" },
  { code: "lt", speechCode: "lt-LT", name: "Lithuanian", nativeName: "Lietuvių", region: "Europe" },
  { code: "is", speechCode: "is-IS", name: "Icelandic", nativeName: "Íslenska", region: "Europe" },
  { code: "ga", speechCode: "ga-IE", name: "Irish", nativeName: "Gaeilge", region: "Europe" },
  { code: "cy", speechCode: "cy-GB", name: "Welsh", nativeName: "Cymraeg", region: "Europe" },
  { code: "ca", speechCode: "ca-ES", name: "Catalan", nativeName: "Català", region: "Europe" },
  { code: "eu", speechCode: "eu-ES", name: "Basque", nativeName: "Euskara", region: "Europe" },
  { code: "gl", speechCode: "gl-ES", name: "Galician", nativeName: "Galego", region: "Europe" },
  { code: "sq", speechCode: "sq-AL", name: "Albanian", nativeName: "Shqip", region: "Europe" },
  { code: "mk", speechCode: "mk-MK", name: "Macedonian", nativeName: "Македонски", region: "Europe" },
  { code: "bs", speechCode: "bs-BA", name: "Bosnian", nativeName: "Bosanski", region: "Europe" },
  { code: "mt", speechCode: "mt-MT", name: "Maltese", nativeName: "Malti", region: "Europe" },
  { code: "be", speechCode: "be-BY", name: "Belarusian", nativeName: "Беларуская", region: "Europe" },

  // Middle East & Africa
  { code: "ar", speechCode: "ar-SA", name: "Arabic", nativeName: "العربية", region: "Middle East & Africa", rtl: true },
  { code: "tr", speechCode: "tr-TR", name: "Turkish", nativeName: "Türkçe", region: "Middle East & Africa" },
  { code: "fa", speechCode: "fa-IR", name: "Persian", nativeName: "فارسی", region: "Middle East & Africa", rtl: true },
  { code: "he", speechCode: "he-IL", name: "Hebrew", nativeName: "עברית", region: "Middle East & Africa", rtl: true },
  { code: "sw", speechCode: "sw-KE", name: "Swahili", nativeName: "Kiswahili", region: "Middle East & Africa" },
  { code: "am", speechCode: "am-ET", name: "Amharic", nativeName: "አማርኛ", region: "Middle East & Africa" },
  { code: "af", speechCode: "af-ZA", name: "Afrikaans", nativeName: "Afrikaans", region: "Middle East & Africa" },
  { code: "zu", speechCode: "zu-ZA", name: "Zulu", nativeName: "isiZulu", region: "Middle East & Africa" },
  { code: "ha", speechCode: "ha-NG", name: "Hausa", nativeName: "Hausa", region: "Middle East & Africa" },
  { code: "yo", speechCode: "yo-NG", name: "Yoruba", nativeName: "Yorùbá", region: "Middle East & Africa" },
  { code: "so", speechCode: "so-SO", name: "Somali", nativeName: "Soomaali", region: "Middle East & Africa" },
  { code: "ka", speechCode: "ka-GE", name: "Georgian", nativeName: "ქართული", region: "Middle East & Africa" },
  { code: "hy", speechCode: "hy-AM", name: "Armenian", nativeName: "Հայերեն", region: "Middle East & Africa" },
  { code: "az", speechCode: "az-AZ", name: "Azerbaijani", nativeName: "Azərbaycan", region: "Middle East & Africa" },
  { code: "kk", speechCode: "kk-KZ", name: "Kazakh", nativeName: "Қазақша", region: "Middle East & Africa" },
  { code: "uz", speechCode: "uz-UZ", name: "Uzbek", nativeName: "Oʻzbek", region: "Middle East & Africa" },
];

export function getLanguageByCode(code: string): LanguageOption | undefined {
  return LANGUAGES.find((l) => l.code === code);
}
