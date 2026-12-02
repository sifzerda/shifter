const IMAGE_ENCODERS = {
  jpg: (image, { quality }) => image.jpeg({ quality, mozjpeg: true }),
  png: (image, { compressionLevel = 6 }) => image.png({ compressionLevel }),
  webp: (image, { quality, lossless, effort }) => image.webp({
    quality,
    ...(lossless === undefined ? {} : { lossless }),
    ...(effort === undefined ? {} : { effort }),
  }),
  avif: (image, { quality, lossless, effort = 4 }) => image.avif({ quality, lossless, effort }),
  gif: (image) => image.gif({ effort: 5 }),
  tiff: (image) => image.tiff({ compression: "lzw" }),
};
const PDF_IMAGE_FORMATS = new Set(["png", "jpg", "webp", "tiff"]);

function encodeImage(image, format, settings = {}) {
  if (!Object.hasOwn(IMAGE_ENCODERS, format)) throw new Error("Unsupported output image format.");
  return IMAGE_ENCODERS[format](image, settings);
}

module.exports = { encodeImage, IMAGE_ENCODERS, PDF_IMAGE_FORMATS };
