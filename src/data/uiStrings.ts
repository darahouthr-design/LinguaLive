export type UILang = "en" | "km";

export const UI_STRINGS: Record<
  UILang,
  {
    brand: string;
    navLive: string;
    navText: string;
    navHistory: string;
    navPrivacy: string;
    exportLog: string;
    networkOnline: string;
    networkOffline: string;
    sourceLanguage: string;
    targetLanguage: string;
    autoDetect: string;
    voiceOutput: string;
    mirrorSpeaker: string;
    echoTarget: string;
    startLive: string;
    stopLive: string;
    connecting: string;
    listeningSpeakNow: string;
    liveInputTranscript: string;
    liveOutputTranscript: string;
    conversationTurns: string;
    noTurnsYet: string;
    noTurnsHint: string;
    textInputPlaceholder: string;
    translateBtn: string;
    translating: string;
    dictateBtn: string;
    stopDictateBtn: string;
    listenBtn: string;
    copyBtn: string;
    copied: string;
    clearBtn: string;
    searchLanguages: string;
    historyTitle: string;
    historyEmpty: string;
    clearHistory: string;
    installApp: string;
    downloadAudio: string;
    downloadingAudio: string;
    downloadSessionAudio: string;
    mirrorProfileReady: string;
    mirrorProfileCaptured: string;
    translationComplete: string;
    translatingProgress: string;
    cameraScanBtn: string;
    cameraScanTitle: string;
    cameraCaptureBtn: string;
    cameraUploadBtn: string;
    cameraSwitchBtn: string;
    cameraRetakeBtn: string;
    cameraUseInStudio: string;
    cameraScanning: string;
    cameraDetectedLang: string;
    cameraExtractedText: string;
    cameraNoTextFound: string;
  }
> = {
  en: {
    brand: "LinguaLive",
    navLive: "Live Voice",
    navText: "Text & Dictation",
    navHistory: "History",
    navPrivacy: "Privacy Policy",
    exportLog: "Export Log",
    networkOnline: "Connected",
    networkOffline: "No Internet",
    sourceLanguage: "Source",
    targetLanguage: "Translate To",
    autoDetect: "Auto-detect",
    voiceOutput: "Voice",
    mirrorSpeaker: "Mirror Speaker Voice",
    echoTarget: "Echo target language",
    startLive: "Start Live Interpreter",
    stopLive: "End Session",
    connecting: "Connecting...",
    listeningSpeakNow: "Listening — speak naturally in any language",
    liveInputTranscript: "Spoken Input",
    liveOutputTranscript: "Live Translation",
    conversationTurns: "Session Transcript",
    noTurnsYet: "No live turns recorded yet",
    noTurnsHint: "Start the live interpreter and speak into your microphone to hear and read real-time translations.",
    textInputPlaceholder: "Type, dictate, or scan text to translate across 85+ languages...",
    translateBtn: "Translate",
    translating: "Translating...",
    dictateBtn: "Voice Dictation",
    stopDictateBtn: "Stop Mic",
    listenBtn: "Speak",
    copyBtn: "Copy",
    copied: "Copied",
    clearBtn: "Clear",
    searchLanguages: "Search 85+ languages...",
    historyTitle: "Translation History & Saved Transcripts",
    historyEmpty: "Your live voice, text, and camera translations will appear here.",
    clearHistory: "Clear History",
    installApp: "Install App",
    downloadAudio: "Download Audio",
    downloadingAudio: "Preparing Audio...",
    downloadSessionAudio: "Download Session Audio",
    mirrorProfileReady: "Mirrors speaker cadence & pitch",
    mirrorProfileCaptured: "Speaker pitch matched",
    translationComplete: "Completed",
    translatingProgress: "Translating",
    cameraScanBtn: "Scan Text",
    cameraScanTitle: "Camera Text Scanner & Translator",
    cameraCaptureBtn: "Capture & Scan Text",
    cameraUploadBtn: "Upload Photo",
    cameraSwitchBtn: "Flip Camera",
    cameraRetakeBtn: "Scan Again",
    cameraUseInStudio: "Use in Studio",
    cameraScanning: "Scanning text & detecting language...",
    cameraDetectedLang: "Detected Language",
    cameraExtractedText: "Extracted Text",
    cameraNoTextFound: "No readable text was detected in this image. Try moving closer with good lighting.",
  },
  km: {
    brand: "LinguaLive",
    navLive: "បកប្រែសំឡេងផ្ទាល់",
    navText: "អត្ថបទ និងសំឡេង",
    navHistory: "ប្រវត្តិ",
    navPrivacy: "គោលការណ៍ឯកជនភាព",
    exportLog: "ទាញយកកំណត់ត្រា",
    networkOnline: "មានអ៊ីនធឺណិត",
    networkOffline: "គ្មានអ៊ីនធឺណិត",
    sourceLanguage: "ភាសាដើម",
    targetLanguage: "បកប្រែទៅជា",
    autoDetect: "រកឃើញស្វ័យប្រវត្តិ",
    voiceOutput: "សំឡេង",
    mirrorSpeaker: "ត្រាប់តាមសំឡេងអ្នកនិយាយ",
    echoTarget: "បញ្ចេញសំឡេងភាសាគោលដៅឡើងវិញ",
    startLive: "ចាប់ផ្តើមបកប្រែផ្ទាល់",
    stopLive: "បញ្ឈប់ការបកប្រែ",
    connecting: "កំពុងភ្ជាប់...",
    listeningSpeakNow: "កំពុងស្តាប់ — សូមនិយាយជាភាសាណាក៏បាន",
    liveInputTranscript: "អត្ថបទសំឡេងដើម",
    liveOutputTranscript: "ការបកប្រែផ្ទាល់",
    conversationTurns: "កំណត់ត្រាសន្ទនា",
    noTurnsYet: "មិនទាន់មានកំណត់ត្រាសន្ទនានៅឡើយទេ",
    noTurnsHint: "ចុចចាប់ផ្តើមបកប្រែផ្ទាល់ រួចនិយាយចូលមីក្រូហ្វូនដើម្បីស្តាប់ និងមើលការបកប្រែភ្លាមៗ។",
    textInputPlaceholder: "វាយអត្ថបទ និយាយ ឬស្កេនកាមេរ៉ាដើម្បីបកប្រែជាង ៨៥ ភាសា...",
    translateBtn: "បកប្រែ",
    translating: "កំពុងបកប្រែ...",
    dictateBtn: "និយាយជាអក្សរ",
    stopDictateBtn: "បិទមីក្រូ",
    listenBtn: "ស្តាប់សំឡេង",
    copyBtn: "ចម្លង",
    copied: "បានចម្លង",
    clearBtn: "សម្អាត",
    searchLanguages: "ស្វែងរកក្នុងចំណោម ៨៥+ ភាសា...",
    historyTitle: "ប្រវត្តិការបកប្រែ និងកំណត់ត្រា",
    historyEmpty: "ការបកប្រែសំឡេង អត្ថបទ និងកាមេរ៉ារបស់អ្នកនឹងបង្ហាញនៅទីនេះ។",
    clearHistory: "លុបប្រវត្តិ",
    installApp: "ដំឡើងកម្មវិធី",
    downloadAudio: "ទាញយកសំឡេង",
    downloadingAudio: "កំពុងបង្កើតសំឡេង...",
    downloadSessionAudio: "ទាញយកសំឡេងសន្ទនា",
    mirrorProfileReady: "ត្រាប់តាមសំឡេង និងល្បឿនអ្នកនិយាយ",
    mirrorProfileCaptured: "បានចាប់កម្រិតសំឡេងអ្នកនិយាយ",
    translationComplete: "បកប្រែរួចរាល់",
    translatingProgress: "កំពុងបកប្រែ",
    cameraScanBtn: "ស្កេនកាមេរ៉ា",
    cameraScanTitle: "កាមេរ៉ាស្កេនអក្សរ និងបកប្រែ ៨៥+ ភាសា",
    cameraCaptureBtn: "ថត និងស្កេនអក្សរ",
    cameraUploadBtn: "ជ្រើសរើសរូបភាព",
    cameraSwitchBtn: "ប្តូរកាមេរ៉ា",
    cameraRetakeBtn: "ស្កេនម្តងទៀត",
    cameraUseInStudio: "ប្រើក្នុងផ្ទាំងបកប្រែ",
    cameraScanning: "កំពុងស្កេនអក្សរ និងវិភាគភាសា...",
    cameraDetectedLang: "ភាសាដែលរកឃើញ",
    cameraExtractedText: "អក្សរដែលស្កេនបាន",
    cameraNoTextFound: "រកមិនឃើញអក្សរច្បាស់លាស់ក្នុងរូបភាពនេះទេ។ សូមសាកល្បងថតជិតបន្តិច និងមានពន្លឺគ្រប់គ្រាន់។",
  },
};
