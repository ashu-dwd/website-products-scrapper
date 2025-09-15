// Web Scraping Module - HTTP request management with retry logic
const axios = require("axios");
const {
  extractProductsFromHTML,
  extractFallbackKeywords,
} = require("../extractors");
const { getRetryableErrors } = require("../utils");
const config = require("../config");

// Main scraping function with comprehensive error handling
async function scrapeWebsite(url, retries = 0) {
  try {
    console.log(`🕷️  Scraping: ${url}`);

    const response = await axios.get(url, {
      timeout: config.TIMEOUT,
      headers: {
        "User-Agent": config.USER_AGENT,
      },
    });

    if (response.status !== 200) {
      return "Error: Non-200 status code";
    }

    const html = response.data;

    // Try product extraction first
    const products = extractProductsFromHTML(html);

    if (products.length === 0) {
      // Fallback to keyword extraction if no products found
      const keywords = extractFallbackKeywords(html);
      console.log(`📝 Fallback extraction complete for ${url}`);
      return keywords;
    }

    console.log(`🛍️  Extracted ${products.length} products from ${url}`);
    return products.join("; ");
  } catch (error) {
    const errorMsg = `Error: ${error.code || error.message}`;

    // Check if this is a retryable error
    const retryableErrors = getRetryableErrors();

    if (retries < config.MAX_RETRIES && retryableErrors.includes(error.code)) {
      // Calculate exponential backoff delay: 2^retry seconds (2s, 4s, 8s)
      const backoffDelay = Math.pow(2, retries + 1) * 1000;

      console.log(
        `⚠️  ${error.code} error for ${url} - Retrying in ${
          backoffDelay / 1000
        }s (attempt ${retries + 1}/${config.MAX_RETRIES})`
      );
      await new Promise((resolve) => setTimeout(resolve, backoffDelay));
      return scrapeWebsite(url, retries + 1);
    }

    console.log(`❌ Failed to scrape ${url}: ${errorMsg}`);
    return errorMsg;
  }
}

// Function to validate and process URLs
function processURL(url) {
  // Skip empty rows and non-string values
  if (!url || typeof url !== "string") {
    return { url: "", isValid: false, processedURL: "" };
  }

  // Ensure URL has protocol
  let processedURL = url;
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    processedURL = "https://" + url;
  }

  // Validate URL format
  try {
    new URL(processedURL);
    return { url: url, isValid: true, processedURL: processedURL };
  } catch {
    return { url: url, isValid: false, processedURL: "" };
  }
}

// Batch scraping function for multiple URLs
async function scrapeMultipleURLs(urls, callback) {
  const promises = urls.map((url) => scrapeWebsite(url.processedURL));
  return Promise.all(promises);
}

module.exports = {
  scrapeWebsite,
  processURL,
  scrapeMultipleURLs,
};
