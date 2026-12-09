// changed by dayun
// Helpers for <input type="datetime-local">
// The input works in the user's LOCAL time ("2026-12-10T10:00"),
// but MongoDB sends dates back in UTC ("2026-12-10T15:00:00.000Z").

// Date from the API -> value for the input (local time)
export const toInputValue = (dateString) => {
  if (!dateString) return "";
  const date = new Date(dateString);
  const offsetMs = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
};

// value from the input (local time) -> ISO string for the API
// so the server saves the same time no matter where it runs
export const toISO = (inputValue) => {
  if (!inputValue) return "";
  return new Date(inputValue).toISOString();
};

// current local time, used as the min value so past times can't be picked
export const nowInputValue = () => toInputValue(new Date().toISOString());
