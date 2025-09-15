// Batch Processing Module - Orchestrates concurrent URL processing
const { scrapeWebsite, processURL } = require("../scraper");
const config = require("../config");

// Process URLs in batches with concurrent execution
async function processURLBatch(urls) {
  console.log(
    `🚀 Processing ${urls.length} rows in batches of ${config.BATCH_SIZE}...`
  );

  for (
    let batchStart = 0;
    batchStart < urls.length;
    batchStart += config.BATCH_SIZE
  ) {
    const batchEnd = Math.min(batchStart + config.BATCH_SIZE, urls.length);
    const batch = urls.slice(batchStart, batchEnd);

    console.log(
      `\n📦 Processing batch ${
        Math.floor(batchStart / config.BATCH_SIZE) + 1
      } (${batchStart + 1}-${batchEnd} of ${urls.length})...`
    );

    // Process each URL in the current batch concurrently
    const batchPromises = batch.map(async (url) => {
      return {
        originalUrl: url.url,
        processedUrl: url.processedURL,
        result: await scrapeWebsite(url.processedURL),
      };
    });

    // Wait for all batch promises to complete concurrently
    const batchResults = await Promise.all(batchPromises);

    console.log(
      `✅ Batch ${Math.floor(batchStart / config.BATCH_SIZE) + 1} completed.`
    );

    // Return results but don't yield them prematurely
    // This maintains sequential batch processing while allowing concurrent requests within each batch
  }

  // Return final aggregated results
  return "Processing complete";
}

// Process all URLs from Excel data
async function processAllURLs(urlData) {
  const validUrls = [];
  const results = [["Website URL", "Extracted Products"]];

  // First pass: Validate and process all URLs
  console.log("🔍 Validating and processing URLs...");

  urlData.forEach((row, index) => {
    if (index === 0) return; // Skip header

    const url = row[0];
    if (url && typeof url === "string") {
      const processed = processURL(url);
      if (processed.isValid) {
        validUrls.push(processed);
        console.log(`✅ Valid URL: ${processed.processedURL}`);
      } else {
        results.push([url, "Invalid URL"]);
        console.log(`❌ Invalid URL: ${url}`);
      }
    } else {
      results.push(["", ""]); // Empty row
      console.log(`⚪ Empty row skipped`);
    }
  });

  console.log(`📊 Found ${validUrls.length} valid URLs to process`);

  if (validUrls.length === 0) {
    console.log("❌ No valid URLs found in the input file");
    return results;
  }

  // Second pass: Process URLs in batches
  console.log(`\n🔄 Starting batch processing...`);

  const processingResults = [];
  const batchPromises = [];

  for (let i = 0; i < validUrls.length; i += config.BATCH_SIZE) {
    const batch = validUrls.slice(i, i + config.BATCH_SIZE);
    batchPromises.push(processBatch(batch));
  }

  // Wait for all batches to complete
  const batchResults = await Promise.all(batchPromises);

  // Combine results from all batches
  batchResults.forEach((batch) => {
    processingResults.push(...batch);
  });

  // Combine with validation results
  processingResults.forEach((result) => {
    results.push([result.originalUrl, result.result]);
  });

  return results;
}

// Process a single batch of URLs
async function processBatch(urls) {
  console.log(`\n📦 Processing batch of ${urls.length} URLs...`);

  // Process each URL concurrently
  const batchPromises = urls.map(async (url) => {
    return {
      originalUrl: url.url,
      processedUrl: url.processedURL,
      result: await scrapeWebsite(url.processedURL),
    };
  });

  // Wait for all batch promises to complete concurrently
  const batchResults = await Promise.all(batchPromises);

  console.log(`✅ Batch of ${urls.length} URLs processed successfully`);

  return batchResults;
}

// Simple batch processing without advanced features (for testing)
async function processSimpleBatch(urls, batchSize = config.BATCH_SIZE) {
  const results = [];

  for (let i = 0; i < urls.length; i += batchSize) {
    const batch = urls.slice(i, i + batchSize);
    console.log(
      `🚀 Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(
        urls.length / batchSize
      )}`
    );

    const batchPromises = batch.map(async (url) => {
      return {
        url: url,
        result: await scrapeWebsite(url),
      };
    });

    const batchResults = await Promise.all(batchPromises);
    results.push(...batchResults);
  }

  return results;
}

module.exports = {
  processURLBatch,
  processAllURLs,
  processBatch,
  processSimpleBatch,
};
