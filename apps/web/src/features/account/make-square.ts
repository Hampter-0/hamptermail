const SIZE = 256;

// Cuts out the middle and makes it small, which also drops where a photo was taken.
export async function makeSquare(file: File) {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Can't draw");
  }
  context.imageSmoothingQuality = "high";
  const left = (image.width - side) / 2;
  const top = (image.height - side) / 2;
  context.drawImage(image, left, top, side, side, 0, 0, SIZE, SIZE);
  image.close();
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Can't save the picture"));
          return;
        }
        resolve(blob);
      },
      // Browsers that can't make this one make a PNG instead.
      "image/webp",
      0.9,
    );
  });
}
