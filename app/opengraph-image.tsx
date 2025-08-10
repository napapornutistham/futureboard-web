import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';

export const alt = 'Futureboard - Building Tomorrow\'s Solutions Today';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          background: 'linear-gradient(135deg, #FBFFE9 0%, #E6FF74 100%)',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Geometric Shapes */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            zIndex: 1,
            display: 'flex',
          }}
        >
          <div
            style={{
              position: 'absolute',
              width: '120px',
              height: '120px',
              top: '50px',
              right: '100px',
              borderRadius: '20px',
              transform: 'rotate(15deg)',
              background: 'rgba(230, 255, 116, 0.1)',
              border: '2px solid rgba(230, 255, 116, 0.3)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              width: '80px',
              height: '80px',
              bottom: '80px',
              left: '80px',
              borderRadius: '50%',
              background: 'rgba(230, 255, 116, 0.1)',
              border: '2px solid rgba(230, 255, 116, 0.3)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              width: '100px',
              height: '60px',
              top: '200px',
              left: '150px',
              borderRadius: '30px',
              transform: 'rotate(-10deg)',
              background: 'rgba(230, 255, 116, 0.1)',
              border: '2px solid rgba(230, 255, 116, 0.3)',
            }}
          />
        </div>

        {/* Main Content */}
        <div
          style={{
            textAlign: 'center',
            zIndex: 2,
            padding: '60px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              fontSize: '72px',
              fontWeight: 900,
              color: '#111827',
              marginBottom: '20px',
              letterSpacing: '-2px',
              display: 'block',
            }}
          >
            FUTUREBOARD
          </div>
          <div
            style={{
              fontSize: '32px',
              color: '#374151',
              fontWeight: 500,
              marginBottom: '30px',
              maxWidth: '800px',
              lineHeight: 1.3,
              display: 'block',
            }}
          >
            Building Tomorrow's Solutions Today
          </div>
          <div
            style={{
              fontSize: '24px',
              color: '#6B7280',
              fontWeight: 400,
              display: 'block',
            }}
          >
            Smart Digital Products • Web Development • Mobile Apps
          </div>
        </div>

        {/* Accent Line */}
        <div
          style={{
            position: 'absolute',
            bottom: '60px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '200px',
            height: '4px',
            background: 'linear-gradient(90deg, #111827, #E6FF74, #111827)',
            borderRadius: '2px',
          }}
        />
      </div>
    ),
    {
      ...size,
    }
  );
} 