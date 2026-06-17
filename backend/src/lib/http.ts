/**
 * Shared HTTP constants for outbound requests (crawler, monitoring).
 */
export const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

export const BROWSER_HEADERS = {
  "User-Agent": BROWSER_UA,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  // Deliberately omit Brotli — axios can't decode it without extra deps.
  "Accept-Encoding": "gzip, deflate",
};
