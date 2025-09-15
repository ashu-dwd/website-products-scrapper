// Application Configuration
const config = {
  // File paths
  INPUT_FILE: "test2.xlsx",
  OUTPUT_FILE: `_output_${Date.now()}.xlsx`,

  // Timing configuration
  TIMEOUT: 20000, // 20 seconds timeout (increased for slow websites)
  BATCH_SIZE: 10, // Process 10 URLs at a time

  // Retry configuration
  MAX_RETRIES: 2,

  // Limits
  MAX_PRODUCTS_PER_SITE: 20, // Maximum products to extract per website
  MIN_PRODUCT_NAME_LENGTH: 3,
  MAX_PRODUCT_NAME_LENGTH: 150,

  // User agent for requests
  USER_AGENT: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
};

module.exports = config;
