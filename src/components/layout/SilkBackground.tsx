import React from 'react';
import { UiThemeMode } from '../../data/operationsData';

interface SilkBackgroundProps {
  theme?: UiThemeMode;
}

/**
 * Rich seafoam-teal, pearlescent mist, and warm apricot-coral flowing silk ribbon backdrop
 * with support for Neutral #EEF3F2 and Crisp Pearl workspace themes from Settings.
 */
export const SilkBackground: React.FC<SilkBackgroundProps> = ({
  theme = 'ordyne-silk',
}) => {
  if (theme === 'neutral-surface') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 select-none"
        style={{ backgroundColor: '#EEF3F2' }}
      />
    );
  }

  if (theme === 'ordyne-dark') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden select-none"
      >
        {/* Base nocturnal obsidian-midnight gradient field */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(112deg, #061216 0%, #0A181E 28%, #0E151B 52%, #191418 78%, #1E1512 100%)',
          }}
        />

        {/* Ambient radial color blooms for deep ocean-teal lower-left & warm burnt-apricot mid-right */}
        <div
          className="absolute -left-[8%] top-[28%] h-[58%] w-[52%] rounded-full blur-[78px]"
          style={{
            background:
              'radial-gradient(circle, rgba(20,136,144,0.52) 0%, rgba(16,102,112,0.28) 48%, transparent 76%)',
          }}
        />
        <div
          className="absolute right-[-6%] top-[18%] h-[60%] w-[54%] rounded-full blur-[82px]"
          style={{
            background:
              'radial-gradient(circle, rgba(224,116,64,0.38) 0%, rgba(186,88,46,0.20) 48%, transparent 78%)',
          }}
        />
        <div
          className="absolute bottom-[-10%] left-[12%] h-[42%] w-[48%] rounded-full blur-[72px]"
          style={{
            background:
              'radial-gradient(circle, rgba(36,132,138,0.32) 0%, transparent 72%)',
          }}
        />
        <div
          className="absolute bottom-[-8%] right-[4%] h-[42%] w-[50%] rounded-full blur-[72px]"
          style={{
            background:
              'radial-gradient(circle, rgba(212,118,74,0.24) 0%, transparent 74%)',
          }}
        />

        {/* Flowing translucent dark silk ribbons */}
        <svg
          viewBox="0 0 1440 960"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient
              id="darkSilkTealMain"
              x1="0%"
              y1="65%"
              x2="72%"
              y2="20%"
            >
              <stop offset="0%" stopColor="#0E6B76" stopOpacity="0.82" />
              <stop offset="35%" stopColor="#1D939C" stopOpacity="0.58" />
              <stop offset="68%" stopColor="#3B7E86" stopOpacity="0.30" />
              <stop offset="100%" stopColor="#0D1920" stopOpacity="0.04" />
            </linearGradient>

            <linearGradient
              id="darkSilkTealCrest"
              x1="0%"
              y1="45%"
              x2="65%"
              y2="60%"
            >
              <stop offset="0%" stopColor="#1B8B96" stopOpacity="0.68" />
              <stop offset="48%" stopColor="#46B8BC" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#0D1920" stopOpacity="0" />
            </linearGradient>

            <linearGradient
              id="darkSilkPeachMain"
              x1="100%"
              y1="15%"
              x2="36%"
              y2="75%"
            >
              <stop offset="0%" stopColor="#D97040" stopOpacity="0.64" />
              <stop offset="42%" stopColor="#B85932" stopOpacity="0.50" />
              <stop offset="76%" stopColor="#8C4B33" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#141216" stopOpacity="0" />
            </linearGradient>

            <linearGradient
              id="darkSilkVeil"
              x1="12%"
              y1="18%"
              x2="88%"
              y2="80%"
            >
              <stop offset="0%" stopColor="#7FD6DA" stopOpacity="0.16" />
              <stop offset="45%" stopColor="#CBEAE8" stopOpacity="0.20" />
              <stop offset="75%" stopColor="#F5C4A0" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            <linearGradient
              id="darkSilkSpecular"
              x1="0%"
              y1="50%"
              x2="100%"
              y2="50%"
            >
              <stop offset="0%" stopColor="#7CE3E0" stopOpacity="0" />
              <stop offset="32%" stopColor="#B4F0EC" stopOpacity="0.46" />
              <stop offset="68%" stopColor="#FFD2B0" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            <filter
              id="darkSilkBlurLg"
              x="-20%"
              y="-20%"
              width="140%"
              height="140%"
            >
              <feGaussianBlur stdDeviation="24" />
            </filter>
            <filter
              id="darkSilkBlurMd"
              x="-15%"
              y="-15%"
              width="130%"
              height="130%"
            >
              <feGaussianBlur stdDeviation="12" />
            </filter>
            <filter
              id="darkSilkBlurSm"
              x="-10%"
              y="-10%"
              width="120%"
              height="120%"
            >
              <feGaussianBlur stdDeviation="4.5" />
            </filter>
          </defs>

          <path
            d="M -120 710 C 80 560, 220 430, 410 475 C 610 525, 760 640, 1080 510 L 1040 770 C 710 810, 450 725, 190 795 L -120 880 Z"
            fill="url(#darkSilkTealMain)"
            filter="url(#darkSilkBlurLg)"
          />

          <path
            d="M -80 410 C 120 350, 290 365, 455 460 C 610 550, 745 585, 920 480 C 750 610, 560 645, 360 565 C 190 498, 40 530, -90 615 Z"
            fill="url(#darkSilkTealCrest)"
            filter="url(#darkSilkBlurMd)"
          />

          <path
            d="M 1540 165 C 1270 190, 1065 255, 910 380 C 770 492, 650 585, 420 655 C 675 645, 865 580, 1055 480 C 1215 395, 1375 375, 1550 420 Z"
            fill="url(#darkSilkPeachMain)"
            filter="url(#darkSilkBlurLg)"
          />

          <path
            d="M 1520 310 C 1280 320, 1090 415, 915 535 C 780 628, 610 695, 450 715 C 690 745, 945 715, 1170 625 C 1320 565, 1435 550, 1545 580 Z"
            fill="url(#darkSilkPeachMain)"
            opacity="0.68"
            filter="url(#darkSilkBlurMd)"
          />

          <path
            d="M -60 215 C 195 160, 395 275, 585 375 C 770 472, 955 320, 1185 205 C 1300 148, 1410 140, 1510 155 C 1315 245, 1110 365, 915 475 C 725 582, 545 520, 355 415 C 195 326, 65 310, -70 355 Z"
            fill="url(#darkSilkVeil)"
            filter="url(#darkSilkBlurMd)"
          />

          <path
            d="M -40 315 C 190 275, 365 360, 565 452 C 755 540, 940 375, 1165 245 C 1275 182, 1385 168, 1480 175"
            fill="none"
            stroke="url(#darkSilkSpecular)"
            strokeWidth="10"
            strokeLinecap="round"
            filter="url(#darkSilkBlurSm)"
            opacity="0.72"
          />
          <path
            d="M 140 535 C 340 445, 520 515, 725 462 C 915 412, 1105 280, 1365 255"
            fill="none"
            stroke="url(#darkSilkSpecular)"
            strokeWidth="6"
            strokeLinecap="round"
            filter="url(#darkSilkBlurSm)"
            opacity="0.62"
          />
          <path
            d="M 520 625 C 745 580, 920 485, 1140 412 C 1275 368, 1395 362, 1500 385"
            fill="none"
            stroke="url(#darkSilkSpecular)"
            strokeWidth="7"
            strokeLinecap="round"
            filter="url(#darkSilkBlurSm)"
            opacity="0.54"
          />
        </svg>
      </div>
    );
  }

  if (theme === 'crisp-pearl') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 select-none"
        style={{
          background:
            'linear-gradient(145deg, #F6F9F8 0%, #EFF4F3 52%, #F8F6F2 100%)',
        }}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden select-none"
    >
      {/* Base atmospheric gradient field */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(112deg, #BEE3E0 0%, #D9EEEC 24%, #EFEFED 50%, #FBE6D5 76%, #F8CFAF 100%)',
        }}
      />

      {/* Ambient radial color blooms for deep teal lower-left & warm coral mid-right */}
      <div
        className="absolute -left-[8%] top-[28%] h-[58%] w-[52%] rounded-full blur-[70px]"
        style={{
          background:
            'radial-gradient(circle, rgba(34,132,144,0.88) 0%, rgba(74,166,174,0.52) 48%, transparent 76%)',
        }}
      />
      <div
        className="absolute right-[-6%] top-[18%] h-[60%] w-[54%] rounded-full blur-[72px]"
        style={{
          background:
            'radial-gradient(circle, rgba(242,140,86,0.82) 0%, rgba(247,183,134,0.52) 48%, transparent 78%)',
        }}
      />
      <div
        className="absolute bottom-[-10%] left-[12%] h-[42%] w-[48%] rounded-full blur-[64px]"
        style={{
          background:
            'radial-gradient(circle, rgba(206,232,231,0.82) 0%, transparent 72%)',
        }}
      />
      <div
        className="absolute bottom-[-8%] right-[4%] h-[42%] w-[50%] rounded-full blur-[64px]"
        style={{
          background:
            'radial-gradient(circle, rgba(252,226,204,0.88) 0%, transparent 74%)',
        }}
      />

      {/* Flowing translucent silk ribbons */}
      <svg
        viewBox="0 0 1440 960"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <linearGradient id="silkTealMain" x1="0%" y1="65%" x2="72%" y2="20%">
            <stop offset="0%" stopColor="#1E7D8C" stopOpacity="0.88" />
            <stop offset="35%" stopColor="#58B0B7" stopOpacity="0.72" />
            <stop offset="68%" stopColor="#D9ECEB" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.05" />
          </linearGradient>

          <linearGradient id="silkTealCrest" x1="0%" y1="45%" x2="65%" y2="60%">
            <stop offset="0%" stopColor="#35939F" stopOpacity="0.76" />
            <stop offset="48%" stopColor="#9ED5D6" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="silkPeachMain" x1="100%" y1="15%" x2="36%" y2="75%">
            <stop offset="0%" stopColor="#F49964" stopOpacity="0.84" />
            <stop offset="42%" stopColor="#EE8854" stopOpacity="0.76" />
            <stop offset="76%" stopColor="#F9C9A2" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="silkWhiteVeil" x1="12%" y1="18%" x2="88%" y2="80%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.58" />
            <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.72" />
            <stop offset="75%" stopColor="#FFF8F2" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="silkSpecular" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="32%" stopColor="#FFFFFF" stopOpacity="0.82" />
            <stop offset="68%" stopColor="#FFF7F0" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          <filter id="silkBlurLg" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="24" />
          </filter>
          <filter id="silkBlurMd" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="12" />
          </filter>
          <filter id="silkBlurSm" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="4.5" />
          </filter>
        </defs>

        <path
          d="M -120 710 C 80 560, 220 430, 410 475 C 610 525, 760 640, 1080 510 L 1040 770 C 710 810, 450 725, 190 795 L -120 880 Z"
          fill="url(#silkTealMain)"
          filter="url(#silkBlurLg)"
        />

        <path
          d="M -80 410 C 120 350, 290 365, 455 460 C 610 550, 745 585, 920 480 C 750 610, 560 645, 360 565 C 190 498, 40 530, -90 615 Z"
          fill="url(#silkTealCrest)"
          filter="url(#silkBlurMd)"
        />

        <path
          d="M 1540 165 C 1270 190, 1065 255, 910 380 C 770 492, 650 585, 420 655 C 675 645, 865 580, 1055 480 C 1215 395, 1375 375, 1550 420 Z"
          fill="url(#silkPeachMain)"
          filter="url(#silkBlurLg)"
        />

        <path
          d="M 1520 310 C 1280 320, 1090 415, 915 535 C 780 628, 610 695, 450 715 C 690 745, 945 715, 1170 625 C 1320 565, 1435 550, 1545 580 Z"
          fill="url(#silkPeachMain)"
          opacity="0.72"
          filter="url(#silkBlurMd)"
        />

        <path
          d="M -60 215 C 195 160, 395 275, 585 375 C 770 472, 955 320, 1185 205 C 1300 148, 1410 140, 1510 155 C 1315 245, 1110 365, 915 475 C 725 582, 545 520, 355 415 C 195 326, 65 310, -70 355 Z"
          fill="url(#silkWhiteVeil)"
          filter="url(#silkBlurMd)"
        />

        <path
          d="M -40 315 C 190 275, 365 360, 565 452 C 755 540, 940 375, 1165 245 C 1275 182, 1385 168, 1480 175"
          fill="none"
          stroke="url(#silkSpecular)"
          strokeWidth="10"
          strokeLinecap="round"
          filter="url(#silkBlurSm)"
          opacity="0.82"
        />
        <path
          d="M 140 535 C 340 445, 520 515, 725 462 C 915 412, 1105 280, 1365 255"
          fill="none"
          stroke="url(#silkSpecular)"
          strokeWidth="6"
          strokeLinecap="round"
          filter="url(#silkBlurSm)"
          opacity="0.72"
        />
        <path
          d="M 520 625 C 745 580, 920 485, 1140 412 C 1275 368, 1395 362, 1500 385"
          fill="none"
          stroke="url(#silkSpecular)"
          strokeWidth="7"
          strokeLinecap="round"
          filter="url(#silkBlurSm)"
          opacity="0.64"
        />
      </svg>
    </div>
  );
};
