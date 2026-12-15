//Today as YYYY-MM-DD in my time zone. toISOString() uses UTC, so in the evening it can already be tomorrow
export function todayLocal() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

//Takes YYYY-MM-DD. Without the time, Date reads it as midnight UTC, which is the day before in my time zone
export function formatDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    dateStyle: "long",
  });
}
