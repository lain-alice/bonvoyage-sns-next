const relative = new Intl.RelativeTimeFormat("ko", { numeric: "auto" });
const fullDate = new Intl.DateTimeFormat("ko", {
  year: "numeric",
  month: "long",
  day: "numeric",
});
const fullDateTime = new Intl.DateTimeFormat("ko", {
  dateStyle: "long",
  timeStyle: "short",
});

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// "방금 전", "3분 전", "2시간 전", "어제", "3일 전", 일주일이 지나면 "2026년 12월 12일"
export function formatRelativeTime(iso: string, now: number = Date.now()) {
  const date = new Date(iso);
  const diff = Math.round((date.getTime() - now) / 1000); // 과거면 음수
  const abs = Math.abs(diff);
  // 반올림하면 59분 59초가 "60분 전"이 되므로 내림한다.
  const count = (unit: number) => Math.sign(diff) * Math.floor(abs / unit);

  if (abs < MINUTE) return "방금 전";
  if (abs < HOUR) return relative.format(count(MINUTE), "minute");
  if (abs < DAY) return relative.format(count(HOUR), "hour");
  if (abs < 7 * DAY) return relative.format(count(DAY), "day");
  return fullDate.format(date);
}

// 글 옆에 보여줄 날짜.
// { monthDay: "12.03", year: "2026", day: "3", yearMonth: "2026.12" }
export function formatDateParts(iso: string) {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  const year = String(date.getFullYear());
  const month = pad(date.getMonth() + 1);

  return {
    monthDay: `${month}.${pad(date.getDate())}`,
    year,
    day: String(date.getDate()),
    yearMonth: `${year}.${month}`,
  };
}

// 두 글이 같은 날 쓰였는지 (날짜를 한 번만 보여줄 때 쓴다)
export function isSameDay(a: string, b: string) {
  return new Date(a).toDateString() === new Date(b).toDateString();
}

// 마우스를 올렸을 때 보여줄 정확한 시각
export function formatFullDateTime(iso: string) {
  return fullDateTime.format(new Date(iso));
}
