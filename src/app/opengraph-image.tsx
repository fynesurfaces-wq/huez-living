import { ImageResponse } from 'next/og';

export const alt = 'Huez Living — Curated Home Decor';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Default social-share image (product, article and collection pages use their own photos). */
export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', background: '#F7F2EA', fontFamily: 'Georgia, serif' }}>
        <div style={{ display: 'flex', fontSize: 110, color: '#1C1A17' }}>Huez <span style={{ fontStyle: 'italic', color: '#8C6A34', marginLeft: 24 }}>Living</span></div>
        <div style={{ marginTop: 18, fontSize: 26, letterSpacing: 10, color: '#6B655B' }}>CURATED HOME DECOR</div>
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 18, background: 'linear-gradient(90deg,#B5603F,#A8834A,#7D8C6A)' }} />
      </div>
    ),
    size
  );
}
