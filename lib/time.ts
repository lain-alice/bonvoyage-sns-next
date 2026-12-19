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

// 글 옆에 크게 보여줄 날짜. { monthDay: "12.20", year: "2026" }
export function formatDateParts(iso: string) {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");

  return {
    monthDay: `${pad(date.getMonth() + 1)}.${pad(date.getDate())}`,
    year: String(date.getFullYear()),
  };
}

// 마우스를 올렸을 때 보여줄 정확한 시각
export function formatFullDateTime(iso: string) {
  return fullDateTime.format(new Date(iso));
}
