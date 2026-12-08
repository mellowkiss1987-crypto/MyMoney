/**
 * 한국 표준시(KST, Asia/Seoul) 기준 날짜 및 출력 경로 유틸리티
 */

const DAY_NAMES_KO = ['일', '월', '화', '수', '목', '금', '토'];
const DAY_NAMES_EN = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export function getKstDateParts(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    weekday: 'short',
  });

  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((p) => [p.type, p.value])
  );

  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);
  const hour = parts.hour;
  const minute = parts.minute;

  // Compute day-of-week cleanly in KST
  const kstMidnightUtc = new Date(Date.UTC(year, month - 1, day));
  const dow = kstMidnightUtc.getUTCDay();

  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');

  return {
    year,
    month,
    day,
    mm,
    dd,
    hour,
    minute,
    dow,
    dayKo: DAY_NAMES_KO[dow],
    dayEn: DAY_NAMES_EN[dow],
    isoDate: `${year}-${mm}-${dd}`,
    isoMonth: `${year}-${mm}`,
    isoWeek: getIsoWeekString(year, month, day),
    koreanFull: `${year}년 ${month}월 ${day}일 (${DAY_NAMES_KO[dow]})`,
    dottedFull: `${year}.${mm}.${dd} (${DAY_NAMES_KO[dow]})`,
    coverHeader: `${year}. ${mm}. ${dd}. ${DAY_NAMES_EN[dow]}.`,
    timeStr: `${hour}:${minute} KST`,
  };
}

function getIsoWeekString(year, month, day) {
  const d = new Date(Date.UTC(year, month - 1, day));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}
