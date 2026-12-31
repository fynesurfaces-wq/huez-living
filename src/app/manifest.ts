import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return { name: 'Huez Living — Curated Home Decor', short_name: 'Huez Living', start_url: '/', display: 'standalone', background_color: '#F7F2EA', theme_color: '#1C1A17', icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }] };
}
