// Product Name Extraction Module - Advanced e-commerce product detection
const cheerio = require("cheerio");
const {
  cleanProductName,
  isGenericText,
  isNavigationText,
  STOPWORDS,
} = require("../utils");
const config = require("../config");

// Main product extraction function
function extractProductsFromHTML(html) {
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
  getECommerceProducts($, products);

  // Step 3: EXTRACT FROM PRODUCT LISTINGS/GRIDS
  getProductListings($, products);

  // Step 4: GET FROM PRICE ELEMENTS (products are usually near prices)
  getPriceProximityProducts($, products);

  // Step 5: DEDUPLICATION AND CLEANING
  const cleanProducts = cleanAndFilterProducts(products, title);

  return cleanProducts;
}

// Extract products using e-commerce platform specific selectors
function getECommerceProducts($, products) {
  // Common product selectors across e-commerce platforms
  const productSelectors = [
    // Shopify, WooCommerce (WordPress)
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
        productText.length >= config.MIN_PRODUCT_NAME_LENGTH &&
        productText.length <= config.MAX_PRODUCT_NAME_LENGTH &&
        !isGenericText(productText)
      ) {
        products.add(cleanProductName(productText));
      }
    });
  });
}

// Extract products from product listings/grids
function getProductListings($, products) {
  // Look for repeating patterns that suggest product listings
  $("ul, .grid, .products, .items").each((i, el) => {
    $(el)
      .find("h1, h2, h3, h4, a")
      .each((j, link) => {
        const linkText = $(link).text().trim();
        if (
          linkText &&
          linkText.length >= config.MIN_PRODUCT_NAME_LENGTH &&
          linkText.length <= 100 &&
          !isGenericText(linkText) &&
          !isNavigationText(linkText)
        ) {
          products.add(cleanProductName(linkText));
        }
      });
  });
}

// Extract products based on proximity to price elements
function getPriceProximityProducts($, products) {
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
            siblingText.length >= config.MIN_PRODUCT_NAME_LENGTH &&
            siblingText.length <= 100 &&
            !isGenericText(siblingText)
          ) {
            products.add(cleanProductName(siblingText));
          }
        });
    }
  });
}

// Clean and filter the final product list
function cleanAndFilterProducts(products, title) {
  const cleanProducts = Array.from(products)
    .filter((product) => product.length >= config.MIN_PRODUCT_NAME_LENGTH) // Remove very short names
    .filter((product) => !title.toLowerCase().includes(product.toLowerCase())) // Avoid page title duplication
    .filter((product, index, arr) => arr.indexOf(product) === index) // Remove duplicates
    .slice(0, config.MAX_PRODUCTS_PER_SITE); // Limit to max products per site

  return cleanProducts;
}

// Fallback function to extract general keywords if no products found
function extractFallbackKeywords() {
  // This will be moved to scraper fallback logic
  return "No relevant keywords found";
}

module.exports = {
  extractProductsFromHTML,
  extractFallbackKeywords,
};
