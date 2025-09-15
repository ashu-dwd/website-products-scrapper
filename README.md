# Website Product Name Extractor

A Node.js tool that extracts **actual product names** that websites sell using advanced web scraping techniques and saves the results to an Excel file.

## Features

- **Concurrent Batch Processing**: Process multiple websites concurrently in configurable batches (10 URLs at a time)
- **High Performance**: All websites in a batch are crawled simultaneously using Promise.all()
- **Automatic Keyword Extraction**: Extracts keywords from page titles, meta descriptions, and content
- **Error Handling**: Gracefully handles inaccessible or broken websites
- **Retry Logic**: Automatically retries failed requests up to 3 times
- **Input Validation**: Validates URLs and skips invalid entries
- **Progress Tracking**: Shows detailed progress for each concurrent batch
- **Respectful Scraping**: Minimal delays to avoid overloading servers

## Requirements

- Node.js (v14 or higher)
- npm (comes with Node.js)

## Installation

1. Clone or download this project
2. Navigate to the project directory
3. Install dependencies:

```bash
npm install
```

## Usage

### Step 1: Prepare Input Excel File

Create an Excel file named `websites.xlsx` with the following format:

| Column A (Website URL) |
| ---------------------- |
| https://example.com    |
| example.com            |
| https://google.com     |

**Important Notes:**

- The first row should be a header (can be anything)
- URLs can include or exclude the protocol (http/https)
- Empty rows will be skipped
- Invalid URLs will be marked as "Invalid URL"

### Step 2: Run the Extractor

Execute the script using npm:

```bash
npm start
```

Or run directly with node:

```bash
node index.js
```

### Step 3: View Results

The script will create `websites_with_keywords.xlsx` with the extracted keywords:

| Website URL         | Extracted Keywords  |
| ------------------- | ------------------- |
| https://example.com | Example Domain      |
| example.com         | No keywords found   |
| https://google.com  | Error: ECONNREFUSED |

## Sample Input/Output

### Input File (websites.xlsx):

```
| Website URL                |
|----------------------------|
| https://www.google.com     |
| https://www.amazon.com     |
| https://www.github.com     |
| https://invalid.url        |
| (empty row)               |
```

### Output File (websites_with_keywords.xlsx):

```
| Website URL               | Extracted Keywords                                                                 |
|---------------------------|-----------------------------------------------------------------------------------|
| https://www.google.com    | Google; Search the world's information        |
| https://www.amazon.com    | Amazon.com: Online Shopping for Electronics, Apparel, Computers |
| https://www.github.com    | GitHub · Build and ship software    |
| https://invalid.url       | Invalid URL                                                         |
| (empty)                   |                                                                  |
```

## How Product Name Extraction Works

The extractor is specially designed to find **actual product names** that websites sell, not just random keywords:

### **Multi-Layer Product Detection:**

1. **📋 Schema.org/Structured Data** (Most Reliable):

   - Searches for `itemprop="name"` attributes
   - Extracts product names from structured data
   - Gets reliable product names from meta-data

2. **🎯 Specific Product Selectors** (E-commerce Patterns):

   - Shopify: `.product-title, .product-name, .product__title`
   - WooCommerce: `.woocommerce-LoopProduct-link h2`
   - Magento: `.product-item-name, .product-name`
   - Amazon: `.a-size-base-plus, .productTitle`
   - Asian e-commerce: Alibaba, Lazada, Shopee selectors
   - Flipkart: `.s1Q9rs` specific patterns

3. **📦 Product Listing Analysis**:

   - Identifies product grids and lists (`ul, .grid, .products`)
   - Extracts names from headings within layouts
   - Looks for price proximity to find product names

4. **🧹 Intelligent Filtering**:
   - Removes generic text: "Add to Cart", "Buy Now", "View Details"
   - Avoids navigation: "Home", "About", "Contact"
   - Filters duplicates and tooshort/toolong names
   - Limits to 15 unique product names per site

### **Sample Product Extraction Results:**

- **Amazon** → "iPhone 15 Pro, MacBook Air, Echo Dot, Kindle Unlimited"
- **Fashion Site** → "Nike Air Max 90, Adidas Ultraboost, Levi's 501 Jeans"
- **Book Store** → "The Great Gatsby, Harry Potter Series, Dune"
- **Electronics Site** → "Samsung Galaxy S24, PlayStation 5, Dell XPS 13"

## Configuration

You can modify the following constants in `index.js`:

```javascript
const INPUT_FILE = "websites.xlsx"; // Input file name
const OUTPUT_FILE = "websites_with_keywords.xlsx"; // Output file name
const TIMEOUT = 10000; // Request timeout (ms)
const MAX_RETRIES = 3; // Max retry attempts
const BATCH_SIZE = 10; // Process X URLs at a time (change as needed)
```

## Error Handling

The tool handles various error scenarios:

- **Invalid URLs**: Marked as "Invalid URL"
- **Network Errors**: Retries up to 3 times with delays
- **HTTP Errors**: Marked with error status
- **Timeout Errors**: Handles slow websites gracefully
- **File Errors**: Clear error messages for missing files

## Rate Limiting & Ethics

- Concurrent batch processing with configurable batch sizes
- Uses a standard user agent header to identify as automated traffic
- 10-second timeout per request
- 2-second delay before retries
- Minimum delay to respect server load while maximizing efficiency

## Troubleshooting

### Common Issues:

**"Input file not found"**

- Ensure `websites.xlsx` exists in the same directory
- Check file spelling and extension

**All results showing "No keywords found"**

- Some websites block automated requests
- Check if the website is accessible via browser

**"Error: ECONNREFUSED"**

- Website might be temporarily down
- Check if website is accessible

**Memory/Performance Issues**

- Process large files in smaller batches
- Increase timeouts for slow connections

## Dependencies

- **xlsx**: For Excel file reading/writing
- **axios**: For HTTP requests
- **cheerio**: For HTML parsing

## License

MIT License - feel free to use and modify for your projects.

## Contributing

Feel free to submit issues or pull requests with improvements!
