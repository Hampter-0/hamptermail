function startsWith(image: Buffer, bytes: number[], offset = 0) {
  return bytes.every((byte, index) => image[offset + index] === byte);
}

// Looks at the picture itself, because the browser can claim anything.
export function imageType(image: Buffer) {
  if (startsWith(image, [0x89, 0x50, 0x4e, 0x47])) {
    return "image/png";
  }
  if (startsWith(image, [0xff, 0xd8, 0xff])) {
    return "image/jpeg";
  }
  if (
    startsWith(image, [0x52, 0x49, 0x46, 0x46]) &&
    startsWith(image, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return "image/webp";
  }
  return undefined;
}
