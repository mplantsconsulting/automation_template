// Notion の API が混んでいて断られたときに、待ってやり直すかを決める。
// Notion の API を呼ばない計算だけを置き、トークンなしでテストできるようにする（notion-retry.test.mjs）。

export const MAX_ATTEMPTS = 5;
const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 30000;

// 429（回数の上限）は、処理される前に断られているので、どの操作でもやり直してよい。
// 502、503、504 は処理されたかが分からないので、読むだけの GET に限る。書き込みを二重にしないため。
export function isRetryable(status, method) {
  if (status === 429) return true;
  return method === "GET" && [502, 503, 504].includes(status);
}

// Retry-After（秒）があれば従い、無ければ 1 秒、2 秒、4 秒と延ばす。長すぎる待ちは上限で切る。
export function retryDelayMs(retryAfter, attempt) {
  // 見出しが無いと null が来る。Number(null) は 0 になり、待たずにやり直してしまうので先に外す。
  const seconds = retryAfter === null || retryAfter === undefined || retryAfter === "" ? NaN : Number(retryAfter);
  const delay = Number.isFinite(seconds) && seconds >= 0 ? seconds * 1000 : BASE_DELAY_MS * 2 ** (attempt - 1);
  return Math.min(delay, MAX_DELAY_MS);
}
