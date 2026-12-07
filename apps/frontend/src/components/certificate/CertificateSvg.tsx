import React, { useMemo } from 'react';
import QRCode from 'qrcode';
import gloriaSignatureImg from '../../assets/gloria-dadze-signature.jpg';

export interface CertificateSvgProps {
  studentName: string;
  courseTitle: string;
  issuedAt?: string;
  certificateCode?: string;
  instructorName?: string | null;
  issuingOrganization?: string;
  verifyUrl?: string;
  className?: string;
  id?: string;
}

export const CertificateSvg: React.FC<CertificateSvgProps> = ({
  studentName,
  courseTitle,
  issuedAt,
  certificateCode = 'VANGUARD-2026-CERT-AUTH',
  issuingOrganization = 'Vanguard Studio Academy',
  verifyUrl,
  className = 'w-full h-auto block',
  id = 'cert',
}) => {
  // Format Date (e.g. "November 2026" or "14 November 2026")
  const formattedDate = useMemo(() => {
    if (!issuedAt) return 'November 2026';
    try {
      const d = new Date(issuedAt);
      if (isNaN(d.getTime())) return issuedAt;
      return d.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return issuedAt;
    }
  }, [issuedAt]);

  // Guilloche rosette lines (precomputed for pristine performance)
  const rosette1 = useMemo(() => {
    const list = [];
    const cx = 520;
    const cy = 255;
    for (let i = 0; i < 60; i++) {
      const a = i * 3;
      list.push(
        <ellipse
          key={`r1-${i}`}
          cx={cx}
          cy={cy}
          rx={300}
          ry={95}
          transform={`rotate(${a} ${cx} ${cy})`}
        />
      );
    }
    return list;
  }, []);

  const rosette2 = useMemo(() => {
    const list = [];
    const cx = 560;
    const cy = 245;
    for (let i = 0; i < 40; i++) {
      const b = i * 4.5 + 1;
      list.push(
        <ellipse
          key={`r2-${i}`}
          cx={cx}
          cy={cy}
          rx={220}
          ry={60}
          transform={`rotate(${b} ${cx} ${cy})`}
        />
      );
    }
    return list;
  }, []);

  const rosette3 = useMemo(() => {
    const list = [];
    const cx = 520;
    const cy = 255;
    for (let i = 0; i < 18; i++) {
      list.push(<circle key={`r3-${i}`} cx={cx} cy={cy} r={30 + i * 18} />);
    }
    return list;
  }, []);

  // Precomputed 5-point stars for seal
  const stars = useMemo(() => {
    const positions: [number, number][] = [
      [601, 255],
      [679, 255],
      [604, 273],
      [676, 273],
    ];
    return positions.map(([x, y], idx) => {
      const pts: string[] = [];
      const r = 2.6;
      for (let k = 0; k < 10; k++) {
        const rad = k % 2 === 0 ? r : r * 0.42;
        const ang = -Math.PI / 2 + (k * Math.PI) / 5;
        pts.push(`${(x + rad * Math.cos(ang)).toFixed(2)},${(y + rad * Math.sin(ang)).toFixed(2)}`);
      }
      return <polygon key={`star-${idx}`} points={pts.join(' ')} />;
    });
  }, []);

  const resolvedVerifyUrl = useMemo(() => {
    if (verifyUrl) return verifyUrl;
    const origin =
      typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null'
        ? window.location.origin
        : 'https://gloriastudio.vercel.app';
    return `${origin}/verify/${encodeURIComponent(certificateCode)}`;
  }, [verifyUrl, certificateCode]);

  // Authentic ISO/IEC 18004 QR Code vector matrix encoding the live verification URL
  const qrSvgData = useMemo(() => {
    try {
      const qr = QRCode.create(resolvedVerifyUrl, { errorCorrectionLevel: 'M' });
      const count = qr.modules.size;
      const targetSize = 62;
      const cell = targetSize / count;
      const paths: string[] = [];
      for (let row = 0; row < count; row++) {
        for (let col = 0; col < count; col++) {
          if (qr.modules.get(row, col)) {
            const x = (col * cell).toFixed(3);
            const y = (row * cell).toFixed(3);
            const w = (cell + 0.12).toFixed(3);
            paths.push(`M${x},${y}h${w}v${w}h-${w}z`);
          }
        }
      }
      return { pathData: paths.join(''), size: targetSize, moduleCount: count };
    } catch {
      return { pathData: '', size: 62, moduleCount: 0 };
    }
  }, [resolvedVerifyUrl]);

  // Dynamic font sizing for long names and course titles
  const nameFontSize = useMemo(() => {
    const len = (studentName || '').length;
    if (len > 35) return 20;
    if (len > 25) return 23;
    return 27;
  }, [studentName]);

  const courseFontSize = useMemo(() => {
    const len = (courseTitle || '').length;
    if (len > 45) return 15;
    if (len > 30) return 17.5;
    return 20;
  }, [courseTitle]);

  return (
    <div className="cert-wrap w-full bg-white shadow-xl rounded-lg overflow-hidden line-none">
      <svg
        id={id}
        viewBox="0 0 736 519"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={`Certificate of Completion for ${studentName} - ${courseTitle}`}
        className={className}
      >
        <defs>
          <radialGradient id="fade" cx="520" cy="255" r="330" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#fff" stopOpacity="1" />
            <stop offset="0.65" stopColor="#fff" stopOpacity=".55" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <mask id="patternMask">
            <rect width="736" height="519" fill="url(#fade)" />
          </mask>
          <linearGradient id="gBlue" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#1f6fd6" />
            <stop offset="1" stopColor="#0b3f94" />
          </linearGradient>
          <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#0a2a66" floodOpacity=".25" />
          </filter>
          <path id="arcTop" d="M 597,260 A 43 43 0 0 1 683,260" />
          <path id="arcBottom" d="M 590,260 A 50 50 0 0 0 690,260" />
        </defs>

        {/* Crisp White Background */}
        <rect width="736" height="519" fill="#fff" />

        {/* Guilloche Rosette Pattern */}
        <g id="guilloche" mask="url(#patternMask)" fill="none" stroke="#b9c8e6" strokeWidth=".6" opacity=".55">
          {rosette1}
          {rosette2}
          {rosette3}
        </g>

        {/* Elegant Right Ribbon */}
        <polygon points="604,0 675,0 675,354 639.5,374 604,354" fill="#0f3f8c" />
        <polygon points="604,354 639.5,374 675,354 675,368 639.5,388 604,368" fill="#f5a623" />

        {/* Vanguard Studio Brand Logo */}
        <g id="logo" transform="translate(44 40)" data-testid="certificate-platform-logo">
          <rect x="0" y="2" width="42" height="36" rx="8" fill="#0d0d0d" />
          <g transform="translate(10 11)">
            <path
              d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z"
              fill="#d4fb52"
            />
          </g>
          <text
            x="54"
            y="19"
            fontFamily="'Inter', system-ui, -apple-system, Arial, sans-serif"
            fontWeight="700"
            fontSize="21"
            fill="#0f3f8c"
            letterSpacing="-.4"
          >
            Vanguard
          </text>
          <text
            x="54"
            y="40"
            fontFamily="'Inter', system-ui, -apple-system, Arial, sans-serif"
            fontWeight="700"
            fontSize="21"
            fill="#0f3f8c"
            letterSpacing="-.4"
          >
            Studio
          </text>
        </g>

        {/* Title */}
        <text
          x="44"
          y="162"
          fontFamily="'Source Serif 4', Georgia, serif"
          fontWeight="700"
          fontSize="35"
          fill="#2b2b2b"
          textLength="520"
          lengthAdjust="spacing"
        >
          CERTIFICATE OF COMPLETION
        </text>

        {/* Presented to */}
        <text
          x="44"
          y="206"
          fontFamily="'Inter', system-ui, -apple-system, Arial, sans-serif"
          fontSize="14.5"
          fill="#222"
        >
          Presented to
        </text>

        {/* Student Full Name */}
        <text
          id="nameText"
          x="44"
          y="251"
          fontFamily="'Source Serif 4', Georgia, serif"
          fontSize={nameFontSize}
          fontWeight="600"
          fill="#2f6fc0"
        >
          {studentName || 'Student Name'}
        </text>

        {/* Course Description */}
        <text
          x="44"
          y="297"
          fontFamily="'Inter', system-ui, -apple-system, Arial, sans-serif"
          fontSize="14.5"
          fill="#222"
        >
          For successfully completing an online course
        </text>

        {/* Completed Course Title */}
        <text
          id="courseText"
          x="44"
          y="327"
          fontFamily="'Inter', system-ui, -apple-system, Arial, sans-serif"
          fontWeight="600"
          fontSize={courseFontSize}
          fill="#1c1c1c"
        >
          {courseTitle || 'Course Title'}
        </text>

        {/* Academic Director Official Signature */}
        <image
          href={gloriaSignatureImg}
          x="36"
          y="394"
          width="160"
          height="102"
          preserveAspectRatio="xMidYMid meet"
          data-testid="certificate-director-signature"
          style={{ mixBlendMode: 'multiply' }}
        />

        {/* Provider Block */}
        <text
          x="368"
          y="434"
          textAnchor="middle"
          fontFamily="'Inter', system-ui, -apple-system, Arial, sans-serif"
          fontSize="12.5"
          fill="#333"
        >
          Provided by
        </text>
        <text
          x="368"
          y="458"
          textAnchor="middle"
          fontFamily="'Inter', system-ui, -apple-system, Arial, sans-serif"
          fontSize="15.5"
          fontWeight="600"
          fill="#1c1c1c"
        >
          {issuingOrganization}
        </text>
        <text
          id="dateText"
          x="368"
          y="481"
          textAnchor="middle"
          fontFamily="'Inter', system-ui, -apple-system, Arial, sans-serif"
          fontSize="12.5"
          fill="#555"
        >
          {formattedDate}
        </text>

        {/* Scannable Verification QR Code Matrix */}
        <a
          href={resolvedVerifyUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Verify certificate ${certificateCode}`}
          data-testid="certificate-qr-link"
        >
          <g id="qr" transform="translate(609 418)">
            <rect
              x="-5"
              y="-5"
              width={qrSvgData.size + 10}
              height={qrSvgData.size + 10}
              fill="#ffffff"
              rx="3"
              stroke="#e2e8f0"
              strokeWidth="0.6"
            />
            {qrSvgData.pathData && (
              <path
                d={qrSvgData.pathData}
                fill="#111111"
                data-testid="certificate-qr-matrix"
                data-modules={qrSvgData.moduleCount}
              />
            )}
            <text
              x={qrSvgData.size / 2}
              y={qrSvgData.size + 15}
              textAnchor="middle"
              fontFamily="'Inter', system-ui, -apple-system, Arial, sans-serif"
              fontSize="7.5"
              fontWeight="600"
              fill="#475569"
            >
              Scan to verify
            </text>
          </g>
        </a>

        {/* Verified Gold / Navy Seal */}
        <g filter="url(#soft)">
          <circle cx="640" cy="260" r="55" fill="#fff" />
        </g>
        <circle cx="640" cy="260" r="52" fill="none" stroke="#1c4f9c" strokeWidth="1.6" />
        <circle cx="640" cy="260" r="36.5" fill="none" stroke="#1c4f9c" strokeWidth="1.6" />
        <text
          fontFamily="'Inter', system-ui, -apple-system, Arial, sans-serif"
          fontWeight="600"
          fontSize="10.5"
          fill="#1c4f9c"
          letterSpacing="1.6"
        >
          <textPath href="#arcTop" startOffset="50%" textAnchor="middle">
            VERIFIED
          </textPath>
        </text>
        <text
          fontFamily="'Inter', system-ui, -apple-system, Arial, sans-serif"
          fontWeight="600"
          fontSize="10.5"
          fill="#1c4f9c"
          letterSpacing="1.4"
        >
          <textPath href="#arcBottom" startOffset="50%" textAnchor="middle">
            CERTIFICATE
          </textPath>
        </text>

        {/* Seal Stars */}
        <g fill="#1c4f9c" id="stars">
          {stars}
        </g>

        {/* Seal Platform Logo Emblem */}
        <g transform="translate(623.5 246.5) scale(1.5)">
          <path
            d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z"
            fill="url(#gBlue)"
          />
        </g>

        {/* Bottom Accent Bar */}
        <rect x="0" y="515" width="606" height="4" fill="#0f3f8c" />
        <polygon points="606,519 612,515 736,515 736,519" fill="#f5a623" />
      </svg>
    </div>
  );
};

