// Utility functions for URL validation, text processing, and common filters

// Stopwords to filter out common words
const STOPWORDS = new Set([
  "the",
  "and",
  "or",
  "but",
  "in",
  "on",
  "at",
  "to",
  "for",
  "of",
  "with",
  "by",
  "an",
  "a",
  "as",
  "is",
  "was",
  "were",
  "are",
  "be",
  "been",
  "being",
  "have",
  "has",
  "had",
  "do",
  "does",
  "did",
  "will",
  "would",
  "could",
  "should",
  "may",
  "might",
  "must",
  "can",
  "shall",
  "use",
  "used",
  "using",
  "this",
  "that",
  "these",
  "those",
  "here",
  "there",
  "where",
  "when",
  "how",
  "why",
  "what",
  "who",
  "which",
  "get",
  "our",
  "your",
  "their",
  "his",
  "her",
  "its",
  "my",
  "you",
  "we",
  "they",
  "he",
  "she",
  "it",
  "one",
  "two",
  "three",
  "four",
  "five",
  "more",
  "less",
  "than",
  "then",
  "now",
  "next",
  "last",
  "new",
  "old",
  "high",
  "low",
  "right",
  "left",
  "good",
  "bad",
  "best",
  "better",
  "set",
]);

// Function to validate URL
function isValidUrl(url) {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

// Function to clean product names
function cleanProductName(text) {
  return text
    .replace(/\s+/g, " ") // Normalize spaces
    .replace(/[®™©]/g, "") // Remove trademarks
    .trim();
}

// Function to check for generic text that shouldn't be treated as product names
function isGenericText(text) {
  const lowerText = text.toLowerCase();
  const genericTexts = [
    "add to cart",
    "buy now",
    "add to wishlist",
    "view details",
    "learn more",
    "shop now",
    "read more",
    "subscribe",
    "sign up",
    "login",
    "register",
    "categories",
    "products",
    "items",
    "search",
    "home",
    "about us",
    "contact",
    "terms",
    "privacy",
    "policy",
    "faq",
    "help",
    "support",
    "shipping",
    "returns",
    "free delivery",
    "shop",
    "store",
    "cart",
    "basket",
  ];

  // Check if text is mostly generic
  return genericTexts.some(
    (generic) =>
      lowerText.includes(generic) && lowerText.length / generic.length < 3
  );
}

// Function to check for navigation text
function isNavigationText(text) {
  const lowerText = text.toLowerCase();
  const navTexts = [
    "home",
    "about",
    "contact",
    "login",
    "signup",
    "register",
    "wishlist",
    "account",
    "checkout",
    "cart",
    "search",
  ];

  return navTexts.some((nav) => lowerText.includes(nav));
}

// Function to get retryable errors
function getRetryableErrors() {
  return [
    "ECONNRESET", // Connection reset by server
    "ETIMEDOUT", // Connection timeout
    "ECONNREFUSED", // Connection refused
    "ECONNABORTED", // Connection aborted (timeout/network issue)
    "ENETUNREACH", // Network unreachable
    "EHOSTDOWN", // Host is down
    "EHOSTUNREACH", // No route to host
  ];
}

module.exports = {
  STOPWORDS,
  isValidUrl,
  cleanProductName,
  isGenericText,
  isNavigationText,
  getRetryableErrors,
};
