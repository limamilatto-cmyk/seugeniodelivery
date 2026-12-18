/** Match the receipt layout's safe width without widening narrow selections. */
function getThermalPaperDimensions(width = 80) {
  const paperWidth = Math.min(80, Math.max(40, Math.round(Number(width) || 80)));
  return {
    paperWidth,
    widthMicrons: paperWidth * 1000,
    printableWidth: Math.max(30, paperWidth - (paperWidth <= 58 ? 6 : 8)),
  };
}

module.exports = { getThermalPaperDimensions };