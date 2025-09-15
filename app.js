#!/usr/bin/env node

// Main Application Entry Point - Clean Orchestration Layer
const { processAllURLs } = require("./src/processor");
const {
  readExcelFile,
  writeExcelFile,
  validateInputFile,
} = require("./src/io");
const config = require("./src/config");

async function main() {
  try {
    console.log("🚀 Website Product Name Extractor v1.0");
    console.log("=======================================");
    console.log(`🔧 Configuration:`);
    console.log(`   Input file: ${config.INPUT_FILE}`);
    console.log(`   Output file: ${config.OUTPUT_FILE}`);
    console.log(`   Batch size: ${config.BATCH_SIZE}`);
    console.log(`   Timeout: ${config.TIMEOUT}ms`);
    console.log(`   Retry limit: ${config.MAX_RETRIES}`);
    console.log();

    // Validate input file
    console.log("📋 Validating input file...");
    const validation = validateInputFile(config.INPUT_FILE);

    if (!validation.valid) {
      console.error(`❌ Input file validation failed: ${validation.error}`);
      process.exit(1);
    }

    console.log(
      `✅ Input file valid (${validation.rowCount} rows, ${validation.sheetCount} sheets)`
    );
    console.log();

    // Read Excel data
    const urlData = readExcelFile(config.INPUT_FILE);
    console.log();

    // Process URLs and extract products
    const results = await processAllURLs(urlData);

    // Write results to output Excel file
    writeExcelFile(results, config.OUTPUT_FILE, "Product Names");

    console.log();
    console.log("🎉 SUCCESS: Product extraction completed!");
    console.log(`📄 Results saved to: ${config.OUTPUT_FILE}`);
    console.log(
      `📊 Processed ${results.length - 1} URLs (${
        results.length - 1
      } rows exported)`
    );
    console.log();
    console.log("📈 Summary:");
    const successCount = results
      .slice(1)
      .filter((row) => row[1] && !row[1].includes("Error:")).length;
    const errorCount = results
      .slice(1)
      .filter((row) => row[1] && row[1].includes("Error:")).length;
    const invalidCount = results
      .slice(1)
      .filter((row) => row[1] === "Invalid URL").length;
    const emptyCount = results
      .slice(1)
      .filter((row) => !row[1] || row[1] === "").length;

    console.log(`   ✅ Successful extractions: ${successCount}`);
    console.log(`   ❌ Network errors: ${errorCount}`);
    console.log(`   ⚠️  Invalid URLs: ${invalidCount}`);
    console.log(`   📄 Empty rows: ${emptyCount}`);

    if (successCount > 0) {
      console.log();
      console.log("📝 Sample Results:");
      const sampleResults = results
        .slice(1, 4)
        .filter((row) => row[1] && !row[1].includes("Error:"));
      sampleResults.forEach((result, index) => {
        const [url, products] = result;
        if (products && products !== "No relevant products found") {
          const shortProducts =
            products.length > 60 ? products.substring(0, 57) + "..." : products;
          console.log(`   ${index + 1}. ${url} → ${shortProducts}`);
        }
      });
    }
  } catch (error) {
    console.error();
    console.error("💥 FATAL ERROR:");
    console.error(`   ${error.message}`);
    console.error();

    // Check for common issues and provide helpful suggestions
    if (error.message.includes("Input file")) {
      console.error(
        '💡 Suggestion: Make sure your Excel file is named "websites.xlsx" and exists in the current directory.'
      );
    } else if (error.message.includes("ECONNREFUSED")) {
      console.error(
        "💡 Suggestion: Check your internet connection. Some websites may be blocking requests."
      );
    } else if (error.message.includes("timeout")) {
      console.error(
        "💡 Suggestion: The website may be slow. Try again or increase the timeout in config."
      );
    }

    process.exit(1);
  }
}

// Handle unhandled promise rejections
process.on("unhandledRejection", (reason, promise) => {
  console.error("💥 Unhandled Rejection at:", promise, "reason:", reason);
  process.exit(1);
});

// Handle uncaught exceptions
process.on("uncaughtException", (error) => {
  console.error("💥 Uncaught Exception:", error);
  process.exit(1);
});

// Graceful shutdown
process.on("SIGINT", () => {
  console.log();
  console.log("🛑 Process interrupted by user");
  console.log("Partial results may have been saved.");
  process.exit(0);
});

process.on("SIGTERM", () => {
  console.log();
  console.log("🛑 Process terminated");
  console.log("Partial results may have been saved.");
  process.exit(0);
});

// Run the application
if (require.main === module) {
  main();
}

module.exports = { main };
