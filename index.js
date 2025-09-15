const xlsx = require("xlsx");
const axios = require("axios");
const cheerio = require("cheerio");

// Configuration
const INPUT_FILE = "test2.xlsx";
const OUTPUT_FILE = INPUT_FILE.replace(".xlsx", "_out.xlsx");
const TIMEOUT = 20000; // 20 seconds timeout (increased for slow websites)
const MAX_RETRIES = 3; // Maximum retry attempts for failed requests
const BATCH_SIZE = 10; // Process 10 URLs at a time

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
  "best",
  "from",
  "into",
  "out",
  "over",
  "under",
  "up",
  "down",
  "about",
  "after",
  "before",
  "between",
  "during",
  "since",
  "until",
  "while",
  "ago",
  "later",
  "all",
  "any",
  "both",
  "each",
  "every",
  "few",
  "many",
  "most",
  "other",
  "some",
  "such",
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

// Function to extract PRODUCT NAMES from HTML content with high accuracy
function extractKeywords(html) {
  const $ = cheerio.load(html);
  const products = new Set();
  const title = $("title").text().trim();

  // Step 1: Get STRUCTURED DATA (Schema.org) - Most Reliable
  $('[itemtype*="Product"], [itemprop*="name"], [itemprop*="product"]').each(
    (i, el) => {
      const productName = $(el).text().trim() || $(el).attr("content");
      if (productName && productName.length > 2 && productName.length < 200) {
        if (productName !== title && !isGenericText(productName)) {
          products.add(cleanProductName(productName));
        }
      }
    }
  );

  // Step 2: GET SPECIFIC PRODUCT ELEMENTS (e-commerce patterns)
  // Shop không chỉ bán các sản phẩm quyền lực, mà còn bán các phụ kiện, đồ điện tử, quần áo, giày dép, mỹ phẩm, thực phẩm, đồ gia dụng, đồ chơi, sách, âm nhạc, phim ảnh, và nhiều hơn nữa. Vậy SHOP bán gì?

  // Common product selectors across e-commerce platforms
  const productSelectors = [
    // Shopify, WooCommerce (PHP)
    ".product-title, .product-name, .product__title, .woocommerce-LoopProduct-link h2, .grid-title",
    // Magento, BigCommerce
    ".product-item-name, .product-name, .grid-item-title",
    // Amazon-like patterns
    ".a-size-base-plus, .productTitle, .product-link a",
    // Shopify specific
    ".product-single__title, .card__information h3",
    // Custom e-commerce sites
    "[data-product-name], .item-name, .item-title",
    // Generic product containers
    ".product-link, .product-card-title, .product-info h3",

    // Asian e-commerce (Lazada, Shopee, Tiki)
    ".c16H9d a, .title-product, .product-item-title",
    ".product-title-text, .shop-product-info h3",
    // Alibaba, AliExpress
    ".title-text, .product-information h2",
    // JD.com, Taobao
    ".p-title em, .shop-index h3",

    // Indian e-commerce (Flipkart, Myntra, Snapdeal)
    ".s1Q9rs, .IRpwTa, .title-productname",

    // Generic selectors
    ".product h3, .product h2, .item h2, .card__title",
    "[data-product-title], [data-title]",
  ];

  productSelectors.forEach((selector) => {
    $(selector).each((i, el) => {
      const productText = $(el).text().trim();
      if (
        productText &&
        productText.length > 2 &&
        productText.length < 150 &&
        !isGenericText(productText)
      ) {
        products.add(cleanProductName(productText));
      }
    });
  });

  // Step 3: EXTRACT FROM PRODUCT LISTINGS/GRIDS
  // Look for repeating patterns that suggest product listings
  $("ul, .grid, .products, .items").each((i, el) => {
    $(el)
      .find("h1, h2, h3, h4, a")
      .each((j, link) => {
        const linkText = $(link).text().trim();
        if (
          linkText &&
          linkText.length > 3 &&
          linkText.length < 100 &&
          !isGenericText(linkText) &&
          !isNavigationText(linkText)
        ) {
          products.add(cleanProductName(linkText));
        }
      });
  });

  // Step 4: GET FROM PRICE ELEMENTS (products are usually near prices)
  $("span, div, p").each((i, el) => {
    const classAttr = $(el).attr("class") || "";
    const text = $(el).text().trim();

    if (
      classAttr.includes("price") ||
      classAttr.includes("cost") ||
      text.includes("$") ||
      text.includes("₹") ||
      text.includes("€")
    ) {
      // Look for sibling elements that might contain product names
      $(el)
        .siblings()
        .each((j, sibling) => {
          const siblingText =
            $(sibling).find("h1, h2, h3, h4, a").text().trim() ||
            $(sibling).text().trim();
          if (
            siblingText &&
            siblingText.length > 3 &&
            siblingText.length < 100 &&
            !isGenericText(siblingText)
          ) {
            products.add(cleanProductName(siblingText));
          }
        });
    }
  });

  // Step 5: DEDUPLICATION AND CLEANING
  const cleanProducts = Array.from(products)
    .filter((product) => product.length > 3) // Remove very short names
    .filter((product) => !title.toLowerCase().includes(product.toLowerCase())) // Avoid page title duplication
    .filter((product, index, arr) => arr.indexOf(product) === index) // Remove duplicates
    .slice(0, 15); // Limit to 15 products max

  // Step 6: RETURN RESULTS
  if (cleanProducts.length === 0) {
    // Fallback to existing keyword extraction if no products found
    return extractFallbackKeywords($);
  }

  return cleanProducts.join("; ");
}

// Fallback function to extract general keywords if no products found
function extractFallbackKeywords($) {
  const wordFrequency = {};

  // Extract from title, meta description, headers
  const title = $("title").text().trim().toLowerCase();
  if (title) processText(title, 5);

  const metaDesc = $('meta[name="description"]').attr("content");
  if (metaDesc) processText(metaDesc.toLowerCase(), 4);

  const metaKeywords = $('meta[name="keywords"]').attr("content");
  if (metaKeywords) processText(metaKeywords.toLowerCase(), 4);

  // Helper function to process text
  function processText(text, weight) {
    const words = text
      .replace(/[^\w\s]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length >= 3 && word.length <= 25)
      .filter((word) => !STOPWORDS.has(word.toLowerCase()))
      .filter((word) => !/^\d+$/.test(word));

    words.forEach((word) => {
      const cleanWord = word.toLowerCase().trim();
      if (cleanWord) {
        wordFrequency[cleanWord] = (wordFrequency[cleanWord] || 0) + weight;
      }
    });
  }

  const sortedWords = Object.entries(wordFrequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([word]) => word);

  return sortedWords.length > 0
    ? sortedWords.join("; ")
    : "No relevant keywords found";
}

// Helper: Clean product names
function cleanProductName(text) {
  return text
    .replace(/\s+/g, " ") // Normalize spaces
    .replace(/[®™©]/g, "") // Remove trademarks
    .trim();
}

// Helper: Check for generic text that shouldn't be treated as product names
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

// Helper: Check for navigation text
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

// Function to scrape website with retry logic
async function scrapeWebsite(url, retries = 0) {
  try {
    console.log(`Scraping: ${url}`);

    const response = await axios.get(url, {
      timeout: TIMEOUT,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
    });

    if (response.status !== 200) {
      return "Error: Non-200 status code";
    }

    const html = response.data;
    return extractKeywords(html);
  } catch (error) {
    const errorMsg = `Error: ${error.code || error.message}`;

    // Include ECONNABORTED (timeout) in retry logic
    const retryableErrors = [
      "ECONNRESET", // Connection reset by server
      "ETIMEDOUT", // Connection timeout
      "ECONNREFUSED", // Connection refused
      "ECONNABORTED", // Connection aborted (timeout/network issue)
      "ENETUNREACH", // Network unreachable
      "EHOSTDOWN", // Host is down
      "EHOSTUNREACH", // No route to host
    ];

    if (retries < MAX_RETRIES && retryableErrors.includes(error.code)) {
      // Calculate exponential backoff delay: 2^retry seconds (2s, 4s, 8s)
      const backoffDelay = Math.pow(2, retries + 1) * 1000;

      console.log(
        `⚠️  ${error.code} error for ${url} - Retrying in ${
          backoffDelay / 1000
        }s (attempt ${retries + 1}/${MAX_RETRIES})`
      );
      await new Promise((resolve) => setTimeout(resolve, backoffDelay));
      return scrapeWebsite(url, retries + 1);
    }

    console.log(`❌ Failed to scrape ${url}: ${errorMsg}`);
    return errorMsg;
  }
}

// Main function
async function main() {
  try {
    // Read input Excel file
    console.log("Reading input Excel file...");
    const workbook = xlsx.readFile(INPUT_FILE);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet, { header: 1 });

    if (data.length === 0) {
      console.error("Input file is empty or invalid.");
      return;
    }

    const results = [["Website URL", "Extracted Keywords"]];

    // Process rows in batches of BATCH_SIZE
    console.log(
      `Processing ${data.length} rows in batches of ${BATCH_SIZE}...`
    );

    for (
      let batchStart = 0;
      batchStart < data.length;
      batchStart += BATCH_SIZE
    ) {
      const batchEnd = Math.min(batchStart + BATCH_SIZE, data.length);
      const batch = data.slice(batchStart, batchEnd);

      console.log(
        `\nProcessing batch ${Math.floor(batchStart / BATCH_SIZE) + 1} (${
          batchStart + 1
        }-${batchEnd} of ${data.length})...`
      );

      // Process each URL in the current batch concurrently
      const batchPromises = [];

      for (let i = 0; i < batch.length; i++) {
        const row = batch[i];
        let url = row[0];

        // Skip empty rows and non-string values
        if (!url || typeof url !== "string") {
          results.push(["", ""]);
          continue;
        }

        // Ensure URL has protocol
        if (!url.startsWith("http://") && !url.startsWith("https://")) {
          url = "https://" + url;
        }

        // Validate URL
        if (!isValidUrl(url)) {
          results.push([row[0], "Invalid URL"]);
          continue;
        }

        // Push scraping promise to batch
        batchPromises.push(
          scrapeWebsite(url).then((keywords) => ({
            originalUrl: row[0],
            processedUrl: url,
            keywords: keywords,
          }))
        );
      }

      // Wait for all batch promises to complete concurrently
      const batchResults = await Promise.all(batchPromises);

      // Add results to output array
      batchResults.forEach((result) => {
        results.push([result.originalUrl, result.keywords]);
      });

      console.log(
        `Batch ${Math.floor(batchStart / BATCH_SIZE) + 1} completed.`
      );
    }

    // Write results to new Excel file
    console.log("Writing results to Excel file...");
    const newWorkbook = xlsx.utils.book_new();
    const newWorksheet = xlsx.utils.aoa_to_sheet(results);
    xlsx.utils.book_append_sheet(newWorkbook, newWorksheet, "Keywords");
    xlsx.writeFile(newWorkbook, OUTPUT_FILE);

    console.log("Process completed! Results saved to:", OUTPUT_FILE);
  } catch (error) {
    console.error("Error processing file:", error.message);
    if (error.code === "ENOENT") {
      console.error(
        `Input file '${INPUT_FILE}' not found. Please ensure the file exists.`
      );
    }
  }
}

// Run the main function
if (require.main === module) {
  main();
}

module.exports = { main, scrapeWebsite, extractKeywords };
