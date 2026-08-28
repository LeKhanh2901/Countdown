export interface CountdownStats {
  totalDays: number;
  months: number;
  weeks: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

export function calculateCountdown(targetDateStr: string, fromDate: Date = new Date()): CountdownStats {
  const target = new Date(targetDateStr);
  const diffMs = target.getTime() - fromDate.getTime();

  if (diffMs <= 0) {
    return {
      totalDays: 0,
      months: 0,
      weeks: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isPast: true,
    };
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const totalMinutes = Math.floor(totalSeconds / 60);
  const totalHours = Math.floor(totalMinutes / 60);
  const totalDays = Math.floor(totalHours / 24);
  const weeks = Math.floor(totalDays / 7);
  const months = Math.floor(totalDays / 30.4375); // approximate months

  return {
    totalDays,
    months,
    weeks,
    hours: totalHours,
    minutes: totalMinutes,
    seconds: totalSeconds,
    isPast: false,
  };
}

export function formatDateToYYYYMMDD(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export interface CalendarDay {
  dayNumber: number;
  dateString: string;
  isCurrentMonth: boolean;
  isToday: boolean;
  isSunday: boolean;
  isSaturday: boolean;
  dateObj: Date;
}

// Generate calendar matrix for month (Monday = T2 ... Sunday = CN)
export function getMonthDays(year: number, monthIndex: number): CalendarDay[] {
  // monthIndex is 0-based (0 = Jan, 7 = Aug)
  const firstDayOfMonth = new Date(year, monthIndex, 1);
  const lastDayOfMonth = new Date(year, monthIndex + 1, 0);

  // In JavaScript, getDay() returns 0 for Sunday, 1 for Monday... 6 for Saturday
  // We want Monday (1) to be index 0, Sunday (0) to be index 6
  let startingDayOfWeek = firstDayOfMonth.getDay() - 1;
  if (startingDayOfWeek === -1) startingDayOfWeek = 6;

  const totalDaysInMonth = lastDayOfMonth.getDate();
  const prevMonthLastDay = new Date(year, monthIndex, 0).getDate();

  const days: CalendarDay[] = [];
  const todayStr = formatDateToYYYYMMDD(new Date());

  // Previous month trailing days
  for (let i = startingDayOfWeek - 1; i >= 0; i--) {
    const d = prevMonthLastDay - i;
    const prevDate = new Date(year, monthIndex - 1, d);
    const dateStr = formatDateToYYYYMMDD(prevDate);
    const dayOfWeek = prevDate.getDay();
    days.push({
      dayNumber: d,
      dateString: dateStr,
      isCurrentMonth: false,
      isToday: dateStr === todayStr,
      isSunday: dayOfWeek === 0,
      isSaturday: dayOfWeek === 6,
      dateObj: prevDate,
    });
  }

  // Current month days
  for (let d = 1; d <= totalDaysInMonth; d++) {
    const curDate = new Date(year, monthIndex, d);
    const dateStr = formatDateToYYYYMMDD(curDate);
    const dayOfWeek = curDate.getDay();
    days.push({
      dayNumber: d,
      dateString: dateStr,
      isCurrentMonth: true,
      isToday: dateStr === todayStr,
      isSunday: dayOfWeek === 0,
      isSaturday: dayOfWeek === 6,
      dateObj: curDate,
    });
  }

  // Next month leading days to fill 5 or 6 weeks (up to 35 or 42 cells)
  const remainingCells = (7 - (days.length % 7)) % 7;
  for (let d = 1; d <= remainingCells; d++) {
    const nextDate = new Date(year, monthIndex + 1, d);
    const dateStr = formatDateToYYYYMMDD(nextDate);
    const dayOfWeek = nextDate.getDay();
    days.push({
      dayNumber: d,
      dateString: dateStr,
      isCurrentMonth: false,
      isToday: dateStr === todayStr,
      isSunday: dayOfWeek === 0,
      isSaturday: dayOfWeek === 6,
      dateObj: nextDate,
    });
  }

  return days;
}

export function formatNumberWithDots(num: number): string {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function getDateRangeList(startDateStr: string, endDateStr: string): string[] {
  const result: string[] = [];
  const start = new Date(startDateStr);
  const end = new Date(endDateStr);

  if (isNaN(start.getTime()) || isNaN(end.getTime())) return [];

  const cur = new Date(start);
  cur.setHours(0, 0, 0, 0);
  const stop = new Date(end);
  stop.setHours(0, 0, 0, 0);

  if (cur.getTime() > stop.getTime()) {
    return [formatDateToYYYYMMDD(cur)];
  }

  let count = 0;
  while (cur.getTime() <= stop.getTime() && count < 366) {
    result.push(formatDateToYYYYMMDD(cur));
    cur.setDate(cur.getDate() + 1);
    count++;
  }

  return result;
}

export function getNextNDaysList(days: number, fromDateStr?: string): string[] {
  const result: string[] = [];
  const base = fromDateStr ? new Date(fromDateStr) : new Date();
  if (isNaN(base.getTime())) return [];

  const cur = new Date(base);
  cur.setHours(0, 0, 0, 0);

  const total = Math.max(1, Math.min(days, 365));
  for (let i = 0; i < total; i++) {
    result.push(formatDateToYYYYMMDD(cur));
    cur.setDate(cur.getDate() + 1);
  }

  return result;
}

