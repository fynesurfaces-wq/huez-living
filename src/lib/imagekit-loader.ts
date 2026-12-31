/**
 * next/image loader → ImageKit URL transformations.
 * Every <Image> is resized, compressed and served as WebP/AVIF by ImageKit's CDN.
 * Local files (e.g. /images/hero.jpg) are served as-is.
 */
export default function imagekitLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  if (src.startsWith('/') && !src.startsWith('//')) return src;
  const endpoint = process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT?.replace(/\/$/, '');
  const tr = `tr=w-${width},q-${quality || 80},f-auto`;
  if (endpoint && src.startsWith(endpoint)) {
    return `${src}${src.includes('?') ? '&' : '?'}${tr}`;
  }
  return src; // other hosts untouched
}
