import React from "react";
import { Camera, CheckCircle2, Code2, Globe2, Lock, Mic, ShieldCheck, Trash2 } from "lucide-react";
import { UILang } from "../data/uiStrings";
import { PrivacyShield3DIcon } from "./Icons3D";
import { MotionCard, MotionListItem } from "./MotionPrimitives";

interface PrivacyPolicyViewProps {
  uiLang: UILang;
  version?: string;
}

export const PrivacyPolicyView: React.FC<PrivacyPolicyViewProps> = ({
  uiLang,
  version = "1.0.0",
}) => {
  const isKm = uiLang === "km";

  const sections = isKm
    ? [
        {
          icon: <Globe2 className="w-4 h-4 text-blue-600" />,
          accent: "bg-blue-50 border-blue-200/80",
          title: "អំពីកម្មវិធី LinguaLive Studio",
          body: "LinguaLive Studio គឺជាកម្មវិធីគេហទំព័របកប្រែភាសាកម្រិតខ្ពស់ដែលគាំទ្រជាង ៨៥ ភាសាទូទាំងពិភពលោក រួមមាន៖ បកប្រែសំឡេងផ្ទាល់ បកប្រែអត្ថបទ និយាយជាអក្សរជាមួយមុខងារត្រាប់តាមសំឡេងអ្នកនិយាយ ការស្កេនអក្សរតាមកាមេរ៉ា (OCR) និងការទាញយកឯកសារសំឡេង WAV។",
        },
        {
          icon: <Mic className="w-4 h-4 text-emerald-600" />,
          accent: "bg-emerald-50 border-emerald-200/80",
          title: "ឯកជនភាពមីក្រូហ្វូន និងទិន្នន័យសំឡេង",
          body: "សំឡេងរបស់អ្នកត្រូវបានបញ្ជូនសម្រាប់ការវិភាគ និងបកប្រែផ្ទាល់តាមពេលវេលាជាក់ស្តែង (Real-time Streaming) តែប៉ុណ្ណោះនៅពេលអ្នកចុចបើកមីក្រូហ្វូន។ កម្មវិធីមិនរក្សាទុកសំឡេងថតរបស់អ្នកជាអចិន្ត្រៃយ៍នៅលើម៉ាស៊ីនមេឡើយ។",
        },
        {
          icon: <Camera className="w-4 h-4 text-blue-600" />,
          accent: "bg-blue-50 border-blue-200/80",
          title: "ឯកជនភាពកាមេរ៉ា និងការស្កេនរូបភាព",
          body: "នៅពេលអ្នកប្រើមុខងារស្កេនកាមេរ៉ា ឬបញ្ចូលរូបភាព រូបភាពត្រូវបានវិភាគដើម្បីទាញយកអក្សរ កំណត់ភាសា និងបកប្រែភ្លាមៗតែប៉ុណ្ណោះ ហើយមិនត្រូវបានរក្សាទុកឬចែករំលែកទៅភាគីទីបីឡើយ។",
        },
        {
          icon: <Trash2 className="w-4 h-4 text-emerald-600" />,
          accent: "bg-emerald-50 border-emerald-200/80",
          title: "ប្រវត្តិការបកប្រែ និងសិទ្ធិគ្រប់គ្រងរបស់អ្នកប្រើ",
          body: "កំណត់ត្រាបកប្រែទាំងអស់ត្រូវបានរក្សាទុកតែនៅក្នុងកម្មវិធីរុករក (Browser Local Storage) លើឧបករណ៍របស់អ្នកប៉ុណ្ណោះ។ អ្នកអាចទាញយកកំណត់ត្រា ឬលុបប្រវត្តិទាំងអស់ចេញបានគ្រប់ពេលនៅក្នុងផ្ទាំង «ប្រវត្តិ»។",
        },
      ]
    : [
        {
          icon: <Globe2 className="w-4 h-4 text-blue-600" />,
          accent: "bg-blue-50 border-blue-200/80",
          title: "About LinguaLive Studio",
          body: "LinguaLive Studio is a modern web translation platform supporting 85+ languages with real-time live speech interpretation, neural text & voice dictation with speaker pitch mirroring, camera OCR text scanning, and instant WAV audio downloads.",
        },
        {
          icon: <Mic className="w-4 h-4 text-emerald-600" />,
          accent: "bg-emerald-50 border-emerald-200/80",
          title: "Microphone & Voice Processing",
          body: "Audio captured from your microphone is streamed exclusively for live speech recognition, pitch matching, and translation during active sessions. LinguaLive does not permanently archive your raw voice recordings on servers.",
        },
        {
          icon: <Camera className="w-4 h-4 text-blue-600" />,
          accent: "bg-blue-50 border-blue-200/80",
          title: "Camera & OCR Image Privacy",
          body: "Camera frames and uploaded images are processed on-demand solely to extract text, identify the source script and language accurately, and return your translation without third-party retention.",
        },
        {
          icon: <Trash2 className="w-4 h-4 text-emerald-600" />,
          accent: "bg-emerald-50 border-emerald-200/80",
          title: "Local History & User Control",
          body: "Translation transcripts and preferences stay stored locally inside your browser on your device. You retain full control to export logs or delete individual entries and history at any time.",
        },
      ];

  return (
    <div className="space-y-5">
      {/* Header Identity & App Metadata Card */}
      <MotionCard className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="flex items-center gap-3.5">
            <PrivacyShield3DIcon size={36} />
            <div className="space-y-0.5">
              <h2 className="text-lg sm:text-xl font-bold text-slate-950 tracking-tight">
                {isKm ? "គោលការណ៍ឯកជនភាព និងព័ត៌មានកម្មវិធី" : "Privacy Policy & Web App Information"}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                {isKm
                  ? "ព័ត៌មានលម្អិតអំពីការការពារទិន្នន័យ អ្នកអភិវឌ្ឍន៍ និងកំណែកម្មវិធី"
                  : "Data handling standards, application details, and release metadata"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-center bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-1.5">
            <img
              src="/assets/aistudio/Live_Speech___Translation_Studio_1e1567b9.png"
              alt="LinguaLive Studio"
              className="h-7 w-auto object-contain shrink-0"
            />
            <span className="text-xs font-semibold text-slate-800 whitespace-nowrap">
              LinguaLive
            </span>
          </div>
        </div>

        {/* Key App Attribution Grid: Web App, Developer, Version */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4 text-slate-700" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-500">
                {isKm ? "ឈ្មោះកម្មវិធីគេហទំព័រ" : "Web Application"}
              </div>
              <div className="mt-0.5 text-sm sm:text-base font-bold text-slate-950 truncate">
                LinguaLive Studio
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-blue-50/70 border border-blue-200/80 p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-white border border-blue-200 flex items-center justify-center shrink-0">
              <Code2 className="w-4 h-4 text-blue-600" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-blue-700">
                {isKm ? "អ្នកអភិវឌ្ឍន៍ (Developer)" : "Developer"}
              </div>
              <div className="mt-0.5 text-sm sm:text-base font-bold text-blue-950 tracking-wide truncate">
                HOUT DARA
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/80 p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-white border border-emerald-200 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-emerald-700">
                {isKm ? "កំណែកម្មវិធី (Version)" : "Version"}
              </div>
              <div className="mt-0.5 text-sm sm:text-base font-bold font-mono tabular-nums text-emerald-950">
                v{version}
              </div>
            </div>
          </div>
        </div>
      </MotionCard>

      {/* Policy & Transparency Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sections.map((section, idx) => (
          <MotionListItem
            key={section.title}
            index={idx}
            className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col gap-3"
          >
            <div className="flex items-center gap-2.5">
              <div
                className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${section.accent}`}
              >
                {section.icon}
              </div>
              <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                {section.title}
              </h3>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{section.body}</p>
          </MotionListItem>
        ))}
      </div>

      {/* Developer & Compliance Footer Summary */}
      <MotionCard
        delay={0.12}
        className="bg-white border border-slate-200 rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
      >
        <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            {isKm
              ? "អភិវឌ្ឍន៍ និងគ្រប់គ្រងដោយ "
              : "Developed and maintained by "}
            <strong className="font-bold text-slate-950">HOUT DARA</strong>
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-slate-500">
          <span>LinguaLive Web App</span>
          <span aria-hidden="true">·</span>
          <span className="font-semibold text-slate-800">Version {version}</span>
          <span aria-hidden="true">·</span>
          <span>2026</span>
        </div>
      </MotionCard>
    </div>
  );
};
