const maxSide = 800;
const maxImageLength = 120_000;
const maxCatalogImagesLength = 1_600_000;

export function hasImageStorageSpace(images: readonly string[]) {
  return images.reduce((length, image) => length + image.length, 0) <= maxCatalogImagesLength;
}

export async function resizeProductPhoto(file: File) {
  const image = new Image();
  const source = URL.createObjectURL(file);
  try {
    image.src = source;
    await image.decode();

    let scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas no disponible.");

    for (let attempt = 0; attempt < 10; attempt++) {
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL("image/webp", 0.76);
      if (data.length <= maxImageLength && data.startsWith("data:image/")) return data;
      scale *= .75;
    }
    throw new Error("Imagen demasiado grande.");
  } finally {
    URL.revokeObjectURL(source);
  }
}
