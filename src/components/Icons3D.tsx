import React from "react";
import { motion } from "motion/react";

interface Icon3DProps {
  size?: number;
  className?: string;
}

const iconHover = {
  rest: { scale: 1, rotate: 0, y: 0 },
  hover: {
    scale: 1.08,
    y: -1.5,
    transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] as const },
  },
};

export const LiveVoice3DIcon: React.FC<Icon3DProps> = ({ size = 24, className = "" }) => (
  <motion.svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    className={`shrink-0 drop-shadow-sm ${className}`}
    variants={iconHover}
    initial="rest"
    whileHover="hover"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="lv_base" x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#3B82F6" />
        <stop offset="100%" stopColor="#1D4ED8" />
      </linearGradient>
      <linearGradient id="lv_capsule" x1="12" y1="6" x2="20" y2="19" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#DBEAFE" />
      </linearGradient>
    </defs>
    {/* 3D Extruded Tile Base */}
    <rect x="3" y="4" width="26" height="26" rx="8" fill="#1E3A8A" opacity="0.35" />
    <rect x="3" y="2" width="26" height="26" rx="8" fill="url(#lv_base)" />
    <rect x="3.5" y="2.5" width="25" height="25" rx="7.5" stroke="#93C5FD" strokeOpacity="0.55" />
    {/* 3D Mic Capsule */}
    <rect x="12.5" y="6.5" width="7" height="11" rx="3.5" fill="#1E3A8A" opacity="0.3" transform="translate(0.7, 1)" />
    <rect x="12.5" y="6.5" width="7" height="11" rx="3.5" fill="url(#lv_capsule)" />
    <path d="M9.5 14.5C9.5 18.09 12.41 21 16 21C19.59 21 22.5 18.09 22.5 14.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
    <path d="M16 21V24M13 24H19" stroke="#EFF6FF" strokeWidth="2" strokeLinecap="round" />
  </motion.svg>
);

export const TextDictation3DIcon: React.FC<Icon3DProps> = ({ size = 24, className = "" }) => (
  <motion.svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    className={`shrink-0 drop-shadow-sm ${className}`}
    variants={iconHover}
    initial="rest"
    whileHover="hover"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="td_bg" x1="3" y1="2" x2="29" y2="28" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0F172A" />
        <stop offset="100%" stopColor="#334155" />
      </linearGradient>
      <linearGradient id="td_card" x1="8" y1="8" x2="24" y2="23" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#60A5FA" />
        <stop offset="100%" stopColor="#2563EB" />
      </linearGradient>
    </defs>
    <rect x="3" y="4" width="26" height="26" rx="8" fill="#020617" opacity="0.3" />
    <rect x="3" y="2" width="26" height="26" rx="8" fill="url(#td_bg)" />
    <rect x="3.5" y="2.5" width="25" height="25" rx="7.5" stroke="#64748B" strokeOpacity="0.45" />
    {/* Back Paper Layer */}
    <rect x="7" y="7" width="12" height="13" rx="3" fill="#E2E8F0" />
    <path d="M10 11H16M10 14.5H14.5" stroke="#334155" strokeWidth="1.6" strokeLinecap="round" />
    {/* Front 3D Translation Card */}
    <rect x="13" y="11" width="12" height="12" rx="3" fill="#0F172A" opacity="0.3" transform="translate(0.5, 1)" />
    <rect x="13" y="11" width="12" height="12" rx="3" fill="url(#td_card)" />
    <path d="M16.5 19L19 13.5L21.5 19M17.3 17.4H20.7" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </motion.svg>
);

export const PrivacyShield3DIcon: React.FC<Icon3DProps> = ({ size = 24, className = "" }) => (
  <motion.svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    className={`shrink-0 drop-shadow-sm ${className}`}
    variants={iconHover}
    initial="rest"
    whileHover="hover"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="ps_bg" x1="3" y1="2" x2="29" y2="28" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#10B981" />
        <stop offset="100%" stopColor="#047857" />
      </linearGradient>
    </defs>
    <rect x="3" y="4" width="26" height="26" rx="8" fill="#064E3B" opacity="0.3" />
    <rect x="3" y="2" width="26" height="26" rx="8" fill="url(#ps_bg)" />
    <rect x="3.5" y="2.5" width="25" height="25" rx="7.5" stroke="#6EE7B7" strokeOpacity="0.55" />
    {/* 3D Security Shield + Verified Check */}
    <path
      d="M16 7.5L22.5 10.2V14.8C22.5 18.8 19.7 22.1 16 23.3C12.3 22.1 9.5 18.8 9.5 14.8V10.2L16 7.5Z"
      fill="#064E3B"
      opacity="0.28"
      transform="translate(0.6, 0.9)"
    />
    <path
      d="M16 7.5L22.5 10.2V14.8C22.5 18.8 19.7 22.1 16 23.3C12.3 22.1 9.5 18.8 9.5 14.8V10.2L16 7.5Z"
      fill="#FFFFFF"
      fillOpacity="0.95"
    />
    <path
      d="M13.3 15.1L15.1 16.9L18.9 13.1"
      stroke="#047857"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </motion.svg>
);

export const History3DIcon: React.FC<Icon3DProps> = ({ size = 24, className = "" }) => (
  <motion.svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    className={`shrink-0 drop-shadow-sm ${className}`}
    variants={iconHover}
    initial="rest"
    whileHover="hover"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="hs_bg" x1="3" y1="2" x2="29" y2="28" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#6366F1" />
        <stop offset="100%" stopColor="#4338CA" />
      </linearGradient>
    </defs>
    <rect x="3" y="4" width="26" height="26" rx="8" fill="#312E81" opacity="0.3" />
    <rect x="3" y="2" width="26" height="26" rx="8" fill="url(#hs_bg)" />
    <rect x="3.5" y="2.5" width="25" height="25" rx="7.5" stroke="#A5B4FC" strokeOpacity="0.55" />
    <circle cx="16" cy="15" r="7.5" fill="#FFFFFF" fillOpacity="0.18" stroke="#FFFFFF" strokeWidth="1.9" />
    <path d="M16 11.2V15.3L18.8 17.1" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </motion.svg>
);

export const VoiceMirror3DIcon: React.FC<Icon3DProps> = ({ size = 22, className = "" }) => (
  <motion.svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={`shrink-0 drop-shadow-xs ${className}`}
    variants={iconHover}
    initial="rest"
    whileHover="hover"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="vm_g" x1="2" y1="2" x2="26" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#3B82F6" />
        <stop offset="100%" stopColor="#1E40AF" />
      </linearGradient>
    </defs>
    <rect x="2" y="3" width="24" height="24" rx="7" fill="#1E3A8A" opacity="0.25" />
    <rect x="2" y="1.5" width="24" height="24" rx="7" fill="url(#vm_g)" />
    <path d="M8 10V17M11.5 7.5V19.5M15 9.5V17.5M18.5 7.5V19.5M22 11V16" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
  </motion.svg>
);

export const DownloadAudio3DIcon: React.FC<Icon3DProps> = ({ size = 18, className = "" }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={`shrink-0 ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="da_g" x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#3B82F6" />
        <stop offset="100%" stopColor="#1D4ED8" />
      </linearGradient>
    </defs>
    <rect x="2" y="2.5" width="20" height="20" rx="6" fill="#1E3A8A" opacity="0.22" />
    <rect x="2" y="1.5" width="20" height="20" rx="6" fill="url(#da_g)" />
    <path d="M12 6.5V13.5M12 13.5L9 10.5M12 13.5L15 10.5" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M7.5 16.5H16.5" stroke="#DBEAFE" strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

export const Speaker3DIcon: React.FC<Icon3DProps> = ({ size = 18, className = "" }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={`shrink-0 ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="sp_g" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#475569" />
        <stop offset="100%" stopColor="#0F172A" />
      </linearGradient>
    </defs>
    <rect x="2" y="2.5" width="20" height="20" rx="6" fill="#020617" opacity="0.22" />
    <rect x="2" y="1.5" width="20" height="20" rx="6" fill="url(#sp_g)" />
    <path d="M7 9.5H9.6L13.2 6.5V16.5L9.6 13.5H7V9.5Z" fill="#FFFFFF" />
    <path d="M15.8 9.2C16.6 10.1 17 11 17 11.5C17 12 16.6 12.9 15.8 13.8" stroke="#93C5FD" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const Brand3DMark: React.FC<Icon3DProps> = ({ size = 28, className = "" }) => (
  <motion.svg
    width={size}
    height={size}
    viewBox="0 0 36 36"
    fill="none"
    className={`shrink-0 drop-shadow-sm ${className}`}
    whileHover={{ scale: 1.06, rotate: -3 }}
    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bm_bg" x1="3" y1="2" x2="33" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#1E293B" />
        <stop offset="100%" stopColor="#0F172A" />
      </linearGradient>
      <linearGradient id="bm_ring" x1="8" y1="7" x2="28" y2="27" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#60A5FA" />
        <stop offset="100%" stopColor="#2563EB" />
      </linearGradient>
    </defs>
    <rect x="3" y="4.5" width="30" height="30" rx="9" fill="#020617" opacity="0.3" />
    <rect x="3" y="2" width="30" height="30" rx="9" fill="url(#bm_bg)" />
    <rect x="3.5" y="2.5" width="29" height="29" rx="8.5" stroke="#475569" strokeOpacity="0.45" />
    <circle cx="18" cy="17" r="8.5" stroke="url(#bm_ring)" strokeWidth="2.4" />
    <path d="M9.5 17H26.5M18 8.5C20.6 11.2 22 14 22 17C22 20 20.6 22.8 18 25.5C15.4 22.8 14 20 14 17C14 14 15.4 11.2 18 8.5Z" stroke="#F8FAFC" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </motion.svg>
);

export const CameraScan3DIcon: React.FC<Icon3DProps> = ({ size = 22, className = "" }) => (
  <motion.svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    className={`shrink-0 drop-shadow-sm ${className}`}
    variants={iconHover}
    initial="rest"
    whileHover="hover"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="cs_bg" x1="3" y1="2" x2="29" y2="28" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0EA5E9" />
        <stop offset="100%" stopColor="#2563EB" />
      </linearGradient>
      <linearGradient id="cs_lens" x1="11" y1="11" x2="21" y2="21" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#E0F2FE" />
        <stop offset="100%" stopColor="#38BDF8" />
      </linearGradient>
    </defs>
    <rect x="3" y="4" width="26" height="26" rx="8" fill="#1E3A8A" opacity="0.3" />
    <rect x="3" y="2" width="26" height="26" rx="8" fill="url(#cs_bg)" />
    <rect x="3.5" y="2.5" width="25" height="25" rx="7.5" stroke="#BAE6FD" strokeOpacity="0.55" />
    {/* Scan viewfinder brackets */}
    <path d="M8.5 11.5V9.5C8.5 8.95 8.95 8.5 9.5 8.5H11.5M20.5 8.5H22.5C23.05 8.5 23.5 8.95 23.5 9.5V11.5M23.5 18.5V20.5C23.5 21.05 23.05 21.5 22.5 21.5H20.5M11.5 21.5H9.5C8.95 21.5 8.5 21.05 8.5 20.5V18.5" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
    {/* 3D Camera Lens & Scan Line */}
    <circle cx="16" cy="15" r="4.2" fill="#0F172A" fillOpacity="0.28" transform="translate(0.5, 0.8)" />
    <circle cx="16" cy="15" r="4.2" fill="url(#cs_lens)" stroke="#FFFFFF" strokeWidth="1.6" />
    <circle cx="16" cy="15" r="1.6" fill="#0284C7" />
    <path d="M10.5 15H21.5" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.2" strokeLinecap="round" />
  </motion.svg>
);

