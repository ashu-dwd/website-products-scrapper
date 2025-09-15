// IO Module - Excel file input/output operations
const xlsx = require("xlsx");
const config = require("../config");

// Read Excel file and return data as array
function readExcelFile(filePath = config.INPUT_FILE) {
  try {
    console.log(`📂 Reading Excel file: ${filePath}`);
    const workbook = xlsx.readFile(filePath);

    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error("No sheets found in the Excel file");
    }

    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];

    if (!worksheet) {
      throw new Error(`Sheet "${sheetName}" not found or empty`);
    }

    const data = xlsx.utils.sheet_to_json(worksheet, {
      header: 1,
      defval: "",
    });

    console.log(`📊 Successfully read ${data.length} rows from ${filePath}`);
    return data;
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new Error(
        `Input file "${filePath}" not found. Please ensure the file exists.`
      );
    }
    throw new Error(`Failed to read Excel file: ${error.message}`);
  }
}

// Write data to Excel file
function writeExcelFile(
  data,
  filePath = config.OUTPUT_FILE,
  sheetName = "Products"
) {
  try {
    console.log(`📝 Writing ${data.length} rows to Excel file: ${filePath}`);

    const workbook = xlsx.utils.book_new();
    const worksheet = xlsx.utils.aoa_to_sheet(data);

    // Auto-fit column widths
    const columnWidths = calculateColumnWidths(data);
    worksheet["!cols"] = columnWidths;

    xlsx.utils.book_append_sheet(workbook, worksheet, sheetName);
    xlsx.writeFile(workbook, filePath);

    console.log(`✅ Data successfully written to ${filePath}`);
  } catch (error) {
    throw new Error(`Failed to write Excel file: ${error.message}`);
  }
}

// Calculate optimal column widths based on content
function calculateColumnWidths(data) {
  if (!data || data.length === 0) return [];

  const maxCols = Math.max(...data.map((row) => row.length));
  const columnWidths = [];

  for (let colIndex = 0; colIndex < maxCols; colIndex++) {
    // Start with minimum width
    let maxWidth = 10; // Minimum column width

    // Check header and first few rows for content width
    const rowsToCheck = Math.min(data.length, 20); // Check header + first 19 rows

    for (let rowIndex = 0; rowIndex < rowsToCheck; rowIndex++) {
      const cellValue = data[rowIndex][colIndex];
      if (cellValue !== undefined && cellValue !== null) {
        const cellText = String(cellValue);
        const textWidth = cellText.length;

        // Estimate width based on character count (rough approximation)
        let estimatedWidth;
        if (textWidth <= 10) {
          estimatedWidth = textWidth + 2;
        } else if (textWidth <= 50) {
          estimatedWidth = textWidth * 0.8;
        } else if (textWidth <= 100) {
          estimatedWidth = textWidth * 0.6;
        } else {
          estimatedWidth = 150; // Cap at reasonable length
        }

        if (estimatedWidth > maxWidth) {
          maxWidth = Math.min(estimatedWidth, 150); // Don't let it be too wide
        }
      }
    }

    // Set Excel column width (units are roughly 1/10th of a character width)
    columnWidths.push({ wch: Math.ceil(maxWidth / 1.2) });
  }

  return columnWidths;
}

// Validate input file existence and format
function validateInputFile(filePath = config.INPUT_FILE) {
  try {
    const workbook = xlsx.readFile(filePath, { bookVBA: false });

    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      return { valid: false, error: "No worksheets found in the file" };
    }

    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];

    const data = xlsx.utils.sheet_to_json(worksheet, { header: 1 });

    if (data.length === 0) {
      return { valid: false, error: "Worksheet appears to be empty" };
    }

    // Check if the first column has any data in the non-header rows
    const hasData = data
      .slice(1)
      .some(
        (row) => row && row.length > 0 && row[0] && typeof row[0] === "string"
      );
    if (!hasData) {
      return { valid: false, error: "No valid URLs found in the first column" };
    }

    return {
      valid: true,
      sheetCount: workbook.SheetNames.length,
      rowCount: data.length,
    };
  } catch (error) {
    if (error.code === "ENOENT") {
      return { valid: false, error: "File does not exist" };
    }
    return { valid: false, error: `File format error: ${error.message}` };
  }
}

// Create a sample input Excel file for testing
function createSampleFile(urls = [], filePath = config.INPUT_FILE) {
  const data = [["Website URL"]];

  // Add provided URLs or default sample URLs
  if (!urls || urls.length === 0) {
    urls = [
      "https://www.google.com",
      "https://www.amazon.com",
      "https://www.github.com",
      "",
      "https://www.stackoverflow.com",
    ];
  }

  urls.forEach((url) => data.push([url]));

  try {
    writeExcelFile(data, filePath, "Websites");
    console.log(`📋 Sample Excel file created: ${filePath}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to create sample file: ${error.message}`);
    return false;
  }
}

module.exports = {
  readExcelFile,
  writeExcelFile,
  validateInputFile,
  createSampleFile,
  calculateColumnWidths,
};
