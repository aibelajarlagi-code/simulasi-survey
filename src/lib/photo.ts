// Foto bukti dikompres di perangkat sebelum diunggah (maks. sisi 1280 px, JPEG) agar hemat kuota dan cepat di Wi-Fi hotel.
const MAX_SIDE = 1280;

export async function compressPhoto(file: File): Promise<{ mime: string; data: string }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  // Step quality down until the photo fits the server limit (400 KB).
  for (const quality of [0.7, 0.55, 0.4]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', quality));
    if (blob && blob.size <= 380_000) return { mime: 'image/jpeg', data: await toBase64(blob) };
  }
  throw new Error('Foto terlalu besar.');
}

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
