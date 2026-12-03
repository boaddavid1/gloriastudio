import React, { useMemo } from 'react';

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
  instructorName = 'Harish K. Subramanian',
  issuingOrganization = 'Vanguard Studio Academy',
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

  // Deterministic seeded QR Matrix (25x25) representing the certificate verification code
  const qrCells = useMemo(() => {
    const N = 25;
    const cell = 56 / N;
    let seed = 0;
    for (let i = 0; i < certificateCode.length; i++) {
      seed = (seed * 31 + certificateCode.charCodeAt(i)) % 2147483647;
    }
    if (seed <= 0) seed = 12345;

    function rnd() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }

    function inFinder(x: number, y: number) {
      return (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9);
    }

    const rects = [];
    // Finder corners
    const finders = [
      [0, 0],
      [N - 7, 0],
      [0, N - 7],
    ];
    finders.forEach(([ox, oy], fi) => {
      rects.push(
        <rect
          key={`f-out-${fi}`}
          x={ox * cell}
          y={oy * cell}
          width={7 * cell}
          height={7 * cell}
          fill="#111"
        />,
        <rect
          key={`f-mid-${fi}`}
          x={(ox + 1) * cell}
          y={(oy + 1) * cell}
          width={5 * cell}
          height={5 * cell}
          fill="#fff"
        />,
        <rect
          key={`f-in-${fi}`}
          x={(ox + 2) * cell}
          y={(oy + 2) * cell}
          width={3 * cell}
          height={3 * cell}
          fill="#111"
        />
      );
    });

    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        if (inFinder(x, y)) continue;
        if (rnd() > 0.5) {
          rects.push(
            <rect
              key={`cell-${x}-${y}`}
              x={x * cell}
              y={y * cell}
              width={cell + 0.25}
              height={cell + 0.25}
              fill="#111"
            />
          );
        }
      }
    }
    return rects;
  }, [certificateCode]);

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
        <g id="logo" transform="translate(44 40)">
          <path
            d="M 34 9 A 16 16 0 1 0 34 29 L 34 21 L 22 21"
            fill="none"
            stroke="url(#gBlue)"
            strokeWidth="7"
            strokeLinecap="butt"
          />
          <path d="M 33 5 A 19 19 0 0 1 38 10" fill="none" stroke="#3aa0f0" strokeWidth="5" />
          <text
            x="40"
            y="20"
            fontFamily="'Inter', system-ui, -apple-system, Arial, sans-serif"
            fontWeight="700"
            fontSize="22"
            fill="#1a56b0"
            letterSpacing="-.4"
          >
            Vanguard
          </text>
          <text
            x="40"
            y="42"
            fontFamily="'Inter', system-ui, -apple-system, Arial, sans-serif"
            fontWeight="700"
            fontSize="22"
            fill="#1a56b0"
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

        {/* Instructor Calligraphic Signature */}
        <path
          d="M 46,424 C 52,414 58,408 62,412 C 66,417 56,430 54,432 C 60,426 68,420 71,424 C 73,428 68,432 70,432
             C 74,431 78,424 80,422 C 79,428 79,431 82,430 C 86,428 90,421 92,418
             C 92,424 93,430 97,428 C 102,425 103,415 108,414 C 113,413 112,424 116,422 C 119,420 120,414 123,412
             C 127,409 133,408 134,413 C 135,418 128,420 126,418 C 124,416 129,408 140,409"
          fill="none"
          stroke="#161a3a"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 128,410 C 124,405 128,402 134,404"
          fill="none"
          stroke="#161a3a"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Signatory Details */}
        <text
          x="44"
          y="458"
          fontFamily="'Inter', system-ui, -apple-system, Arial, sans-serif"
          fontSize="14.5"
          fontWeight="500"
          fill="#222"
        >
          {instructorName || 'Academic Director'}
        </text>
        <text
          x="44"
          y="480"
          fontFamily="'Inter', system-ui, -apple-system, Arial, sans-serif"
          fontSize="12"
          fill="#555"
        >
          Academic Director
        </text>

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

        {/* Verification QR Code Matrix */}
        <g id="qr" transform="translate(612 425)" fill="#111">
          {qrCells}
        </g>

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

        {/* Seal G Emblem */}
        <g transform="translate(640 260) scale(.95)">
          <path
            d="M 14 -13 A 22 22 0 1 0 14 13 L 14 3 L -1 3"
            fill="none"
            stroke="url(#gBlue)"
            strokeWidth="9"
          />
          <path d="M 13 -19 A 26 26 0 0 1 20 -12" fill="none" stroke="#3aa0f0" strokeWidth="6" />
        </g>

        {/* Bottom Accent Bar */}
        <rect x="0" y="515" width="606" height="4" fill="#0f3f8c" />
        <polygon points="606,519 612,515 736,515 736,519" fill="#f5a623" />
      </svg>
    </div>
  );
};

