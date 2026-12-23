import type { DateFormatOption, DisplayCurrencyCode, TimeFormatOption } from '../types';

// Deterministic reference date aligned with workspace demo dataset
export const TODAY_ISO = '2026-12-08';
export const CURRENT_USER_NAME = 'Zeus Calder';

export const getInitials = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .map((part) => part[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'OR';

export const formatCrores = (val: number): string => {
  if (activeDisplayCurrency === 'INR') {
    return `₹${val.toFixed(1)} Cr`;
  }
  return formatInrAmount(val * 10_000_000);
};


let activeDisplayCurrency: DisplayCurrencyCode = 'INR';

const CURRENCY_CONFIG: Record<
  DisplayCurrencyCode,
  { symbol: string; perInr: number; locale: string; compactIndian: boolean }
> = {
  INR: { symbol: '₹', perInr: 1, locale: 'en-IN', compactIndian: true },
  USD: { symbol: '$', perInr: 1 / 84, locale: 'en-US', compactIndian: false },
  EUR: { symbol: '€', perInr: 1 / 91, locale: 'en-IE', compactIndian: false },
  GBP: { symbol: '£', perInr: 1 / 106, locale: 'en-GB', compactIndian: false },
  AED: { symbol: 'AED ', perInr: 1 / 22.85, locale: 'en-AE', compactIndian: false },
};

export const setActiveDisplayCurrency = (currency: DisplayCurrencyCode) => {
  activeDisplayCurrency = currency in CURRENCY_CONFIG ? currency : 'INR';
};

export const getActiveDisplayCurrency = (): DisplayCurrencyCode =>
  activeDisplayCurrency;

export const getActiveCurrencySymbol = (): string =>
  CURRENCY_CONFIG[activeDisplayCurrency].symbol.trim();

export const convertInrToDisplayAmount = (amountInr: number): number =>
  Math.round(amountInr * CURRENCY_CONFIG[activeDisplayCurrency].perInr);

export const convertDisplayAmountToInr = (displayAmount: number): number =>
  Math.round(displayAmount / CURRENCY_CONFIG[activeDisplayCurrency].perInr);

export const formatInrAmount = (amountInr?: number): string => {
  if (amountInr === undefined || amountInr === null || Number.isNaN(amountInr)) {
    return '—';
  }
  const cfg = CURRENCY_CONFIG[activeDisplayCurrency];
  const converted = amountInr * cfg.perInr;
  const absVal = Math.abs(converted);
  const sign = converted < 0 ? '-' : '';

  if (cfg.compactIndian) {
    if (absVal >= 10000000) {
      return `${sign}${cfg.symbol}${(absVal / 10000000).toFixed(2)} Cr`;
    }
    if (absVal >= 100000) {
      return `${sign}${cfg.symbol}${(absVal / 100000).toFixed(1)} L`;
    }
    return `${sign}${cfg.symbol}${Math.round(absVal).toLocaleString(cfg.locale)}`;
  }

  if (absVal >= 1000000) {
    return `${sign}${cfg.symbol}${(absVal / 1000000).toFixed(2)}M`;
  }
  if (absVal >= 1000) {
    return `${sign}${cfg.symbol}${(absVal / 1000).toFixed(1)}K`;
  }
  return `${sign}${cfg.symbol}${Math.round(absVal).toLocaleString(cfg.locale)}`;
};

export const formatCurrencyText = (text: string): string => {
  if (activeDisplayCurrency === 'INR' || !text.includes('₹')) {
    return text;
  }
  return text.replace(
    /([+-]?)₹\s?([\d.,]+)\s*(Cr|L)\b/g,
    (_match, sign: string, numStr: string, unit: string) => {
      const numeric = parseFloat(numStr.replace(/,/g, ''));
      if (Number.isNaN(numeric)) return _match;
      const inr = unit === 'Cr' ? numeric * 10_000_000 : numeric * 100_000;
      return `${sign}${formatInrAmount(inr)}`;
    }
  );
};

export const getBudgetInputMeta = () => {
  const cfg = CURRENCY_CONFIG[activeDisplayCurrency];
  if (activeDisplayCurrency === 'INR') {
    return {
      unitLabel: '₹ Cr',
      defaultValue: '45',
      min: 5,
      step: 0.5,
      toCrores: (val: number) => Math.max(5, val),
    };
  }
  const sym = cfg.symbol.trim();
  const suffix = sym === 'AED' ? 'AED M' : `${sym}M`;
  return {
    unitLabel: suffix,
    defaultValue: ((45 * 10_000_000 * cfg.perInr) / 1_000_000).toFixed(1),
    min: 0.5,
    step: 0.1,
    toCrores: (val: number) =>
      Math.max(1, Number((((val * 1_000_000) / cfg.perInr) / 10_000_000).toFixed(1))),
  };
};

export const getApprovalInputMeta = () => {
  const cfg = CURRENCY_CONFIG[activeDisplayCurrency];
  if (activeDisplayCurrency === 'INR') {
    return {
      unitLabel: '₹ Lakhs',
      placeholder: 'e.g., 18.5',
      toInr: (val: number) => Math.round(val * 100_000),
    };
  }
  const sym = cfg.symbol.trim();
  const suffix = sym === 'AED' ? 'AED K' : `${sym}K`;
  return {
    unitLabel: suffix,
    placeholder: 'e.g., 25',
    toInr: (val: number) => Math.round((val * 1_000) / cfg.perInr),
  };
};


export const parseIsoDayDiff = (targetIso: string, refIso: string = TODAY_ISO): number => {
  const [ty, tm, td] = targetIso.split('-').map(Number);
  const [ry, rm, rd] = refIso.split('-').map(Number);
  if (!ty || !tm || !td || !ry || !rm || !rd) return 0;
  const targetUtc = Date.UTC(ty, tm - 1, td);
  const refUtc = Date.UTC(ry, rm - 1, rd);
  return Math.round((targetUtc - refUtc) / (1000 * 60 * 60 * 24));
};

let activeDateFormat: DateFormatOption = 'DD MMM YYYY';
let activeTimeFormat: TimeFormatOption = '12h';

export const setActiveDisplayPreferences = (
  dateFormat: DateFormatOption,
  timeFormat: TimeFormatOption
): void => {
  activeDateFormat = dateFormat;
  activeTimeFormat = timeFormat;
};

export const formatShortDate = (
  iso: string,
  overrideFormat?: DateFormatOption
): string => {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const fmt = overrideFormat ?? activeDateFormat;
  const dd = String(d).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  if (fmt === 'DD/MM/YYYY') return `${dd}/${mm}/${y}`;
  if (fmt === 'MM/DD/YYYY') return `${mm}/${dd}/${y}`;
  if (fmt === 'YYYY-MM-DD') return `${y}-${mm}-${dd}`;
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  return `${dd} ${months[m - 1] ?? 'Jan'} ${y}`;
};

export const formatDisplayTime = (
  hhmm: string,
  overrideFormat?: TimeFormatOption
): string => {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const fmt = overrideFormat ?? activeTimeFormat;
  const mm = String(m).padStart(2, '0');
  if (fmt === '24h') {
    return `${String(h).padStart(2, '0')}:${mm}`;
  }
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${mm} ${period}`;
};

