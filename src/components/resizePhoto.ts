// Crops a chosen photo to a square and shrinks it on the phone, so uploads are small and the
// menu stays quick to load. JPEG is used because iPhones cannot save WebP from a canvas.

const SIZE = 800;
/** The server rejects anything longer than this. */
const MAX_LENGTH = 700_000;

export function resizePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    const fail = () => {
      URL.revokeObjectURL(url);
      reject(new Error('unreadable photo'));
    };
    image.onerror = fail;
    image.onload = () => {
      const side = Math.min(image.naturalWidth, image.naturalHeight);
      const size = Math.min(SIZE, side);
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext('2d');
      if (!context || size === 0) return fail();
      // JPEG has no transparency, so see-through areas would otherwise turn black.
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, size, size);
      const left = (image.naturalWidth - side) / 2;
      const top = (image.naturalHeight - side) / 2;
      context.drawImage(image, left, top, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      let data = canvas.toDataURL('image/jpeg', 0.82);
      if (data.length > MAX_LENGTH) data = canvas.toDataURL('image/jpeg', 0.6);
      resolve(data);
    };
    image.src = url;
  });
}

export const PHOTO_ERROR = "Couldn't read that photo. Try a JPG or PNG.";
