import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Code2,
  Video,
  Bot,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Award,
  Zap,
  ArrowRight,
  Compass,
  Layers,
} from 'lucide-react';
import { CourseCard } from '../components/course/CourseCard';
import { CourseService } from '../services/courseService';
import { Course } from '../types/course';
import { MainNavbar } from '../components/layout/MainNavbar';
import { MainFooter } from '../components/layout/MainFooter';

export const HomePage: React.FC = () => {
  const [featuredCourses, setFeaturedCourses] = useState<Course[]>([]);
  const [isLoadingCourses, setIsLoadingCourses] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setIsLoadingCourses(true);
    CourseService.getCourses({ limit: 6 })
      .then((res) => {
        if (isMounted && res.courses) {
          setFeaturedCourses(res.courses.slice(0, 6));
        }
      })
      .catch((err) => {
        console.warn('Failed to load featured courses on home:', err);
      })
      .finally(() => {
        if (isMounted) setIsLoadingCourses(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const [skyTheme, setSkyTheme] = useState<'cumulus' | 'aerial'>(() => {
    return (localStorage.getItem('gloria_sky_theme') as 'cumulus' | 'aerial') || 'cumulus';
  });
  const ribbonRef = useRef<HTMLDivElement | null>(null);

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = ribbonRef.current;
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / rect.width - 0.5;
    const normY = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty('--arc-ry', `${(normX * 10).toFixed(2)}deg`);
    el.style.setProperty('--arc-rx', `${(-normY * 5).toFixed(2)}deg`);
  };

  const handleHeroMouseLeave = () => {
    const el = ribbonRef.current;
    if (!el) return;
    el.style.setProperty('--arc-ry', '0deg');
    el.style.setProperty('--arc-rx', '0deg');
  };

  useEffect(() => {
    const root = document.documentElement;
    const imgUrl = skyTheme === 'aerial' ? 'url(/sky-aerial.jpg)' : 'url(/hero-sky.jpg)';
    root.style.setProperty('--studio-bg-img', imgUrl);
    localStorage.setItem('gloria_sky_theme', skyTheme);
  }, [skyTheme]);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('studio-visible');
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );

    const reveals = document.querySelectorAll('.studio-reveal');
    reveals.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  const partners = [
    'Python',
    'TypeScript',
    'PyTorch',
    'Node.js',
    'MySQL 8.0',
    'Docker',
    'WebAssembly',
    'FFmpeg',
    'React 18',
    'Linux',
    'TailwindCSS',
    'FastAPI',
    'Redis',
    'GraphQL',
  ];

  return (
    <div className="font-tight text-slate-900 selection:bg-studio-lime selection:text-studio-ink">
      {/* ====================================================================
       * HERO SECTION
       * ==================================================================== */}
      <header
        className="studio-hero"
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={handleHeroMouseLeave}
      >
        {/* Navigation Bar inside Hero Container */}
        <MainNavbar />

        {/* Hero Title & Subtitle */}
        <h1>
          Build &amp; ship for the future.<br />
          <span>Master Full-Stack Engineering, Applied AI &amp; Digital Media</span>
        </h1>

        <p className="sub">
          We help technical and creative learners across Africa unlock high-throughput software, applied artificial intelligence, and digital media production through browser-native sandboxes and production capstones.
        </p>

        {/* CTA Buttons */}
        <div className="studio-cta">
          <Link to="/courses" className="studio-btn dark">
            Explore Curriculum
          </Link>
          <Link to="/register" className="studio-btn">
            Enroll as Learner <span className="arr">↗</span>
          </Link>
        </div>

        {/* Dynamic Sky View Selector (Supports user-uploaded Cloudscapes) */}
        <div className="flex flex-wrap items-center justify-center gap-2 mt-4 text-[10px] mono text-white/85 select-none">
          <span className="opacity-70 tracking-wider">Atmosphere:</span>
          <button
            type="button"
            onClick={() => setSkyTheme('cumulus')}
            className={`px-3 py-1 rounded-full transition-all border cursor-pointer ${
              skyTheme === 'cumulus'
                ? 'bg-white/25 border-white text-white font-bold shadow-sm'
                : 'bg-black/20 border-white/20 text-white/75 hover:text-white'
            }`}
          >
            Azure Sky
          </button>
          <button
            type="button"
            onClick={() => setSkyTheme('aerial')}
            className={`px-3 py-1 rounded-full transition-all border cursor-pointer ${
              skyTheme === 'aerial'
                ? 'bg-white/25 border-white text-white font-bold shadow-sm'
                : 'bg-black/20 border-white/20 text-white/75 hover:text-white'
            }`}
          >
            Stratosphere Clouds
          </button>
        </div>

        <p className="md:hidden text-center text-[10px] mono text-white/75 mt-5 -mb-2 tracking-wider">
          Swipe studio tracks &rarr;
        </p>

        {/* 3D Panoramic Concave Hero Card Showcase */}
        <div className="studio-smile-wrap" aria-hidden="true">
          <div className="studio-smile-cards" ref={ribbonRef}>
            {/* Card 1: Far Left Edge Preview */}
            <div className="studio-card-slot card-slot-1" style={{ '--slot-index': 0 } as React.CSSProperties}>
              <div className="studio-smile-card card-smile-1">
                <div className="h-full w-full relative overflow-hidden rounded-[12px]">
                  <img
                    src="/about-story.jpg"
                    alt=""
                    className="w-full h-full object-cover opacity-85"
                  />
                  <div className="absolute inset-x-1.5 bottom-2 rounded-lg bg-white/95 p-1.5 shadow-sm">
                    <div className="h-1.5 w-8 rounded-full bg-emerald-500/80 mb-1" />
                    <div className="h-1 w-5 rounded-full bg-slate-200" />
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Vertical Bar Chart Card */}
            <div className="studio-card-slot card-slot-2" style={{ '--slot-index': 1 } as React.CSSProperties}>
              <div className="studio-smile-card card-smile-2">
                <p className="text-[8.5px] font-semibold leading-[1.2] text-slate-900 tracking-tight">
                  Intelligence in
                  <br />
                  Every Track
                </p>
                <div className="studio-curve-bars">
                  <span style={{ height: '24%', animationDelay: '0s' }} />
                  <span style={{ height: '32%', animationDelay: '0.18s' }} />
                  <span style={{ height: '42%', animationDelay: '0.36s' }} />
                  <span style={{ height: '50%', animationDelay: '0.54s' }} />
                  <span style={{ height: '62%', animationDelay: '0.72s' }} />
                  <span style={{ height: '74%', animationDelay: '0.9s' }} />
                  <span className="studio-curve-bar-peak" style={{ height: '94%', animationDelay: '1.08s' }} />
                </div>
                <div className="flex justify-between text-[5.5px] text-slate-400 font-medium mt-1.5 pt-1 border-t border-slate-100">
                  <span>W1</span>
                  <span>W2</span>
                  <span>W3</span>
                  <span>W4</span>
                  <span>W5</span>
                  <span>W6</span>
                </div>
              </div>
            </div>

            {/* Card 3: Active Learners KPI + Progress + Breakdown Rows */}
            <div className="studio-card-slot card-slot-3" style={{ '--slot-index': 2 } as React.CSSProperties}>
              <div className="studio-smile-card card-smile-3">
                <div className="text-[6px] font-medium text-slate-400 tracking-tight">
                  Active Learners
                </div>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-[12px] font-bold text-slate-900 leading-none tracking-tight">
                    4,900
                  </span>
                  <span className="text-[8px] font-medium text-slate-300 leading-none">
                    / 5,000
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-sky-100 overflow-hidden my-2 relative">
                  <div className="h-full w-[68%] rounded-full bg-[#2f8cf0] studio-progress-bar" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[6.5px]">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="w-3.5 h-3.5 rounded-full bg-[#0d0d0d] text-white grid place-items-center text-[6px] shrink-0">
                        C
                      </span>
                      <div className="leading-tight truncate">
                        <div className="font-semibold text-slate-800">Code Labs</div>
                        <div className="text-[5.5px] text-slate-400">Browser Wasm</div>
                      </div>
                    </div>
                    <span className="font-bold text-slate-800">210</span>
                  </div>
                  <div className="flex items-center justify-between text-[6.5px]">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="w-3.5 h-3.5 rounded-full bg-[#0d0d0d] text-white grid place-items-center text-[6px] shrink-0">
                        A
                      </span>
                      <div className="leading-tight truncate">
                        <div className="font-semibold text-slate-800">Applied AI</div>
                        <div className="text-[5.5px] text-slate-400">African NLP</div>
                      </div>
                    </div>
                    <span className="font-bold text-slate-800">185</span>
                  </div>
                  <div className="flex items-center justify-between text-[6.5px]">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="w-3.5 h-3.5 rounded-full bg-[#0d0d0d] text-white grid place-items-center text-[6px] shrink-0">
                        M
                      </span>
                      <div className="leading-tight truncate">
                        <div className="font-semibold text-slate-800">Media Lab</div>
                        <div className="text-[5.5px] text-slate-400">FFmpeg Core</div>
                      </div>
                    </div>
                    <span className="font-bold text-slate-800">120</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 4: Smiling Portrait Photo + Floating Bottom Stat Overlay */}
            <div className="studio-card-slot card-slot-4" style={{ '--slot-index': 3 } as React.CSSProperties}>
              <div className="studio-smile-card card-smile-4">
                <img
                  src="/hero-learner.jpg"
                  alt=""
                  className="w-full h-full object-cover object-top"
                />
                <div className="absolute inset-x-1.5 bottom-1.5 bg-white/95 backdrop-blur-sm rounded-[9px] px-2 py-1.5 shadow-sm grid grid-cols-2 gap-1.5">
                  <div className="leading-tight">
                    <div className="flex items-center gap-1 mb-0.5">
                      <span className="text-[5.5px] text-slate-400 font-medium">Runs</span>
                      <span className="text-[5px] font-bold px-1 py-[1px] rounded bg-emerald-100 text-emerald-700">
                        +94%
                      </span>
                    </div>
                    <div className="text-[9.5px] font-bold text-slate-900 tracking-tight">
                      2,670
                    </div>
                  </div>
                  <div className="leading-tight border-l border-slate-100 pl-1.5">
                    <div className="text-[5.5px] text-slate-400 font-medium mb-0.5">
                      Capstones
                    </div>
                    <div className="text-[9.5px] font-bold text-slate-900 tracking-tight">
                      1,200
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 5: White Smooth Area / Line Chart Card */}
            <div className="studio-card-slot card-slot-5" style={{ '--slot-index': 4 } as React.CSSProperties}>
              <div className="studio-smile-card card-smile-5">
                <p className="text-[9.5px] font-semibold leading-[1.2] text-slate-900 tracking-tight">
                  Mastery Across
                  <br />
                  Every Decision
                </p>
                <div className="mt-2.5 flex-1 flex flex-col justify-end">
                  <svg viewBox="0 0 120 58" className="w-full h-[58px] overflow-visible">
                    <defs>
                      <linearGradient id="heroAreaFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.03" />
                      </linearGradient>
                    </defs>
                    <line x1="0" y1="12" x2="120" y2="12" stroke="#f1f5f9" strokeWidth="1" />
                    <line x1="0" y1="28" x2="120" y2="28" stroke="#f1f5f9" strokeWidth="1" />
                    <line x1="0" y1="44" x2="120" y2="44" stroke="#f1f5f9" strokeWidth="1" />
                    <path
                      d="M 4 50 L 22 44 L 40 31 L 58 36 L 78 24 L 96 14 L 116 11 L 116 52 L 4 52 Z"
                      fill="url(#heroAreaFill)"
                      className="studio-area-fill-anim"
                    />
                    <path
                      d="M 4 50 L 22 44 L 40 31 L 58 36 L 78 24 L 96 14 L 116 11"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="studio-line-draw-anim"
                    />
                    <circle cx="116" cy="11" r="2.5" fill="#0ea5e9" className="animate-ping" style={{ transformOrigin: '116px 11px' }} />
                    <circle cx="116" cy="11" r="2.2" fill="#0284c7" />
                  </svg>
                  <div className="flex justify-between text-[5.5px] text-slate-300 font-medium mt-0.5">
                    <span>01</span>
                    <span>02</span>
                    <span>03</span>
                    <span>04</span>
                    <span>05</span>
                    <span>06</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 6: Center Focal Pitch-Black Bordered Editorial Card */}
            <div className="studio-card-slot card-slot-6" style={{ '--slot-index': 5 } as React.CSSProperties}>
              <div className="studio-smile-card card-smile-6">
                <div className="text-[11px] font-medium leading-[1.3] tracking-[-0.02em] text-zinc-500">
                  <span className="text-white font-semibold">Practice</span>{' '}
                  <span className="inline-flex items-center justify-center w-3 h-3 rounded-[4px] bg-studio-lime align-middle mx-0.5 studio-lime-beacon">
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                  </span>{' '}
                  that
                  <br />
                  Combines <span className="text-white font-semibold">Code,</span>
                  <br />
                  <span className="text-white font-semibold">AI,</span> and Digital
                  <br />
                  Media Studio
                </div>
              </div>
            </div>

            {/* Card 7: Translucent Frosted Sky-Blue Glass Card */}
            <div className="studio-card-slot card-slot-7" style={{ '--slot-index': 6 } as React.CSSProperties}>
              <div className="studio-smile-card card-smile-7">
                <div className="w-6 h-6 rounded-full bg-white text-[#2f8cf0] grid place-items-center text-[13px] font-semibold shadow-sm mb-2 studio-plus-orbit">
                  +
                </div>
                <div className="text-[11px] font-semibold text-white leading-tight tracking-tight">
                  AI Lab Training
                </div>
                <div className="text-[6.5px] text-white/80 mt-1 leading-tight">
                  Launch live workspace
                </div>
              </div>
            </div>

            {/* Card 8: White Tag-Chips + Bold 520k+ Metric Card */}
            <div className="studio-card-slot card-slot-8" style={{ '--slot-index': 7 } as React.CSSProperties}>
              <div className="studio-smile-card card-smile-8">
                <div className="flex flex-wrap gap-1">
                  <span className="studio-chip-pill">Python</span>
                  <span className="studio-chip-pill">PyTorch</span>
                  <span className="studio-chip-pill">TypeScript</span>
                  <span className="studio-chip-pill">FFmpeg</span>
                </div>
                <div className="mt-auto">
                  <div className="text-[6.5px] font-medium text-slate-400">
                    Code Runs
                  </div>
                  <div className="text-[20px] font-bold text-slate-900 leading-none tracking-[-0.04em] mt-0.5">
                    520k+
                  </div>
                </div>
              </div>
            </div>

            {/* Card 9: Dark-Header / White-Body Split 94%+ Card */}
            <div className="studio-card-slot card-slot-9" style={{ '--slot-index': 8 } as React.CSSProperties}>
              <div className="studio-smile-card card-smile-9">
                <div className="bg-[#0d0e12] px-2.5 py-2 flex items-center justify-between">
                  <span className="text-[6.5px] font-medium text-white/85">
                    Mastery Rate
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-studio-lime animate-pulse" />
                </div>
                <div className="flex-1 bg-white px-2.5 py-2 flex flex-col justify-between">
                  <div className="flex items-end justify-between gap-1">
                    <div className="text-[15px] font-bold text-slate-900 leading-none tracking-tight">
                      94<span className="text-[9px] text-slate-500">%</span>
                    </div>
                    <svg viewBox="0 0 36 18" className="w-8 h-4">
                      <path
                        d="M 1 15 Q 9 12, 16 13 T 34 3"
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        className="studio-spark-draw-anim"
                      />
                    </svg>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between rounded bg-slate-50 px-1.5 py-0.5 text-[5.5px] text-slate-500">
                      <span>Rubrics</span>
                      <span className="font-bold text-slate-800">Verified</span>
                    </div>
                    <div className="flex items-center justify-between rounded bg-slate-50 px-1.5 py-0.5 text-[5.5px] text-slate-500">
                      <span>Capstone</span>
                      <span className="font-bold text-emerald-600">+18%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 10: Far Right Edge Preview */}
            <div className="studio-card-slot card-slot-10" style={{ '--slot-index': 9 } as React.CSSProperties}>
              <div className="studio-smile-card card-smile-10">
                <div className="h-full w-full relative overflow-hidden rounded-[12px]">
                  <img
                    src="/about-story.jpg"
                    alt=""
                    className="w-full h-full object-cover opacity-85"
                  />
                  <div className="absolute inset-x-1.5 bottom-2 rounded-lg bg-white/95 p-1.5 shadow-sm">
                    <div className="h-1.5 w-8 rounded-full bg-[#2f8cf0] mb-1" />
                    <div className="h-1 w-5 rounded-full bg-slate-200" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Social Proof Rating */}
        <div className="studio-rate">
          Rated 4.9/5 by 4,900+ learners across Africa
          <div>★★★★★</div>
        </div>
      </header>

      {/* ====================================================================
       * LOGOS MARQUEE TICKER
       * ==================================================================== */}
      <div className="studio-logos" aria-hidden="true">
        <div>
          {partners.concat(partners).map((item, idx) => (
            <span key={idx}>{item}</span>
          ))}
        </div>
      </div>

      {/* ====================================================================
       * ABOUT US SECTION
       * ==================================================================== */}
      <section className="studio-reveal max-w-[1160px] mx-auto px-5 sm:px-8 py-12 sm:py-16" id="about">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-start mb-10 sm:mb-12">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-block text-xs sm:text-[13px] font-semibold tracking-wide text-[#008f5d]">
              About Us
            </span>
            <h2 className="text-3xl sm:text-[38px] font-bold leading-[1.15] tracking-[-0.03em] text-[#0d1117]">
              Empower Your Technical
              <br className="hidden sm:inline" /> Future Effortlessly
            </h2>
            <div>
              <Link
                to="/register"
                className="inline-flex items-center justify-center rounded-full bg-[#008f5d] hover:bg-[#00764c] text-white text-xs sm:text-sm font-semibold px-6 py-2.5 shadow-sm transition-colors"
              >
                Get Started
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 lg:pt-7">
            <p className="text-sm sm:text-[15px] leading-[1.65] text-slate-600 max-w-xl">
              Take control of your engineering and creative growth with structured, hands-on training built for lasting mastery. Empower your learning with interactive browser sandboxes, real-time AI mentorship, and verifiable credentials—focusing on what matters most: building real systems.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left Story Image Card */}
          <div className="lg:col-span-7 relative min-h-[340px] sm:min-h-[420px] rounded-2xl overflow-hidden shadow-sm group bg-slate-900 flex flex-col justify-end">
            <img
              src="/about-story.jpg"
              alt="Engineers and creators collaborating at Vanguard Studio"
              className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#07110d]/90 via-[#07110d]/35 to-transparent"
              aria-hidden="true"
            />
            <div className="relative z-10 mt-auto p-6 sm:p-8">
              <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight mb-2">
                Our Story
              </h3>
              <p className="text-xs sm:text-sm text-white/90 leading-relaxed max-w-lg">
                Vanguard Studio equips builders, creators, and engineering teams across Africa with browser-native code labs, applied AI tutoring, and production capstones—driving innovation and technical excellence worldwide.
              </p>
            </div>
          </div>

          {/* Right Mission & Vision Stacked Cards */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="flex-1 rounded-2xl bg-[#d5fbe3] p-6 sm:p-8 flex flex-col justify-end min-h-[195px]">
              <h3 className="text-lg sm:text-xl font-bold text-[#0f172a] tracking-tight mb-2">
                Our Mission
              </h3>
              <p className="text-xs sm:text-sm text-[#1e3a2f]/85 leading-relaxed">
                To deliver interactive software, applied AI, and media training that empowers learners and teams.
              </p>
            </div>

            <div className="flex-1 rounded-2xl bg-[#007a52] p-6 sm:p-8 flex flex-col justify-end min-h-[195px]">
              <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight mb-2">
                Our Vision
              </h3>
              <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                To lead in technical education and shape a smarter, more connected digital future.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
       * BENTO GRID SECTION (Elevated Studio Artifacts)
       * ==================================================================== */}
      <section className="studio-bento studio-reveal">
        {/* Bento 1: Large Gradient Card with Interactive Kata Terminal */}
        <div className="studio-card studio-k1">
          <div className="top">
            <strong>VANGUARD STUDIO LABS</strong>
            <span className="chip text-xs font-mono font-bold">PROD</span>
          </div>

          {/* Interactive Code Kata Preview */}
          <div className="studio-k1-kata">
            <div className="bar">
              <span className="text-emerald-400 font-bold">&gt; kata-04.distributed.ts</span>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">WASM OK</span>
            </div>
            <div className="space-y-1">
              <div><span className="text-slate-400">1</span> <span className="text-purple-300">const</span> cluster = <span className="text-blue-300">new</span> RaftCluster();</div>
              <div><span className="text-slate-400">2</span> <span className="text-purple-300">await</span> cluster.<span className="text-amber-200">replicateLog</span>(&#123; nodes: 5 &#125;);</div>
              <div className="text-emerald-300 text-[9.5px] pt-1">&#47;&#47; ✓ Consensus achieved across 5 edge nodes [14ms]</div>
            </div>
          </div>

          <div className="in">
            <big>120+</big>
            <span>
              Production labs, database migration katas, and capstone challenges across Nairobi, Lagos, Kigali, Accra, and global remote tech hubs.
            </span>
          </div>
        </div>

        {/* Bento 2: Commitment & Quote with Verified Learner Signals */}
        <div className="studio-card studio-k2">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-500 uppercase font-mono tracking-wider">
              <span>Rigor &amp; Standards</span>
              <span className="text-emerald-600 font-bold">VERIFIED</span>
            </div>
            <span className="text-slate-700 text-sm block mt-1">Commitment to zero-toy tutorials</span>
            <big>100%</big>
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="studio-av">
                <i></i>
                <i></i>
                <i></i>
                <i></i>
              </div>
              <div className="text-amber-500 text-xs font-bold tracking-widest">
                ★★★★★ <span className="text-slate-600 font-mono text-[10px] ml-1">4.9/5</span>
              </div>
            </div>
            <q>
              Their browser-native sandboxes and AI tutoring completely reshaped how our engineering team trains. It's resilient, intelligent, and seamless.
            </q>
            <span className="text-[10px] text-slate-500 block mt-2 font-mono">
              — Senior Platform Engineer, PayPulse Africa
            </span>
          </div>
        </div>

        {/* Bento 3 & 4 (Right Column) */}
        <div className="studio-right">
          {/* Bento 3: Lime Green Execution Bar */}
          <div className="studio-card studio-k3">
            <div>
              <div className="text-xs uppercase font-mono tracking-wider text-slate-900/80">Monthly Compute</div>
              <span className="text-xs font-bold text-slate-900 block mt-0.5">Interactive Executions</span>
              <big>520k+</big>
              <div className="studio-eq" aria-hidden="true">
                <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
              </div>
            </div>
            <div className="text-[11px] text-slate-800 font-medium">
              Code runs and media pipelines executed monthly under fluctuating network bandwidth.
            </div>
          </div>

          {/* Bento 4: Obsidian Regional Latency Hub */}
          <div className="studio-card studio-k4">
            <div className="studio-k4-wrap w-full">
              <div className="studio-k4-row">
                <span className="font-mono text-xs uppercase text-slate-300">African Ecosystems Reached</span>
                <big className="text-studio-lime font-bold">24+</big>
              </div>
              <div className="studio-k4-chips" aria-hidden="true">
                <span className="studio-k4-chip">NBO <b>18ms</b></span>
                <span className="studio-k4-chip">LOS <b>32ms</b></span>
                <span className="studio-k4-chip">KGL <b>22ms</b></span>
                <span className="studio-k4-chip">ACC <b>40ms</b></span>
                <span className="studio-k4-chip">CPT <b>45ms</b></span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
       * PLATFORM CAPABILITIES (Studio Dark Terminal Workstations)
       * ==================================================================== */}
      <section className="studio-capabilities-wrap studio-reveal" id="capabilities">
        <div className="text-center max-w-2xl mx-auto space-y-3 relative z-10">
          <div className="studio-badge dark">
            <span className="dot lime"></span>
            <span>Studio Architecture // Workstation Engines</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Integrated Learning Studio Capabilities
          </h2>
          <p className="text-sm text-slate-400">
            A cohesive environment unifying theory, interactive code execution, and high-fidelity media production.
          </p>
        </div>

        <div className="studio-cap-grid">
          {/* Capability 1: Resilient Systems / Code Labs */}
          <div className="studio-cap-card group">
            <div>
              <div className="studio-mock-window">
                <div className="studio-mock-dots">
                  <i></i><i></i><i></i>
                  <span className="studio-mock-title">sandbox_engine.ts</span>
                </div>
                <div className="text-slate-400 space-y-1">
                  <div><span className="text-purple-400">export async function</span> <span className="text-blue-300">migrate</span>(db) &#123;</div>
                  <div className="pl-3 text-slate-300"><span className="text-purple-400">await</span> db.<span className="text-amber-300">execute</span>(&#39;ALTER TABLE users...&#39;);</div>
                  <div className="pl-3 text-emerald-400">&#47;&#47; ✓ Zero-downtime execution</div>
                  <div>&#125;</div>
                </div>
                <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between text-[9px] text-emerald-400 font-bold">
                  <span>● PASSING: 12/12 KATAS</span>
                  <span className="text-slate-500 font-mono">18ms latency</span>
                </div>
              </div>

              <div className="flex items-center space-x-2.5 mb-2">
                <div className="p-2 rounded-lg bg-electric-500/20 text-electric-400 border border-electric-500/30">
                  <Code2 className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-white">Browser-Native Code Labs</h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed mt-2">
                Execute Node.js, TypeScript, and Python environments directly within isolated sandboxes. Practice database migration scripting and prepared query execution without local machine friction.
              </p>
            </div>

            <div className="pt-4 border-t border-white/10 mt-4 flex items-center justify-between text-xs">
              <span className="font-semibold text-studio-lime font-mono">Sandboxed Execution Engine</span>
              <span className="text-[10px] text-slate-500 font-mono">WASM • Containers</span>
            </div>
          </div>

          {/* Capability 2: Media Studio */}
          <div className="studio-cap-card group">
            <div>
              <div className="studio-mock-window">
                <div className="studio-mock-dots">
                  <i></i><i></i><i></i>
                  <span className="studio-mock-title">daw_timeline.av1</span>
                </div>
                {/* Visual waveform & scrubber */}
                <div className="space-y-2 py-1">
                  <div className="flex items-center justify-between text-[9px] text-indigo-300 font-mono">
                    <span>TRACK 01: DIALOGUE (DSP CLEAN)</span>
                    <span className="text-emerald-400">-14 LUFS</span>
                  </div>
                  <div className="h-6 bg-slate-900 rounded flex items-center justify-around px-1.5 gap-0.5">
                    {[40, 75, 30, 90, 60, 45, 80, 50, 70, 95, 35, 65, 85, 40, 55, 90, 45, 60].map((h, i) => (
                      <span key={i} className="w-1 bg-indigo-400/80 rounded-full" style={{ height: `${h}%` }}></span>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[8.5px] text-slate-500 font-mono pt-1">
                    <span>01:24 / 04:00</span>
                    <span className="text-studio-lime">LOW-BANDWIDTH MODE (18kbps)</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2.5 mb-2">
                <div className="p-2 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                  <Video className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-white">Interactive Media Studio</h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed mt-2">
                Master digital narrative production, audio waveform clean-up, and interactive branching video trees. Deliver media optimized for mobile playback across fluctuating network conditions.
              </p>
            </div>

            <div className="pt-4 border-t border-white/10 mt-4 flex items-center justify-between text-xs">
              <span className="font-semibold text-indigo-400 font-mono">Adaptive Streaming Pipeline</span>
              <span className="text-[10px] text-slate-500 font-mono">AV1 • WebP • HLS</span>
            </div>
          </div>

          {/* Capability 3: Contextual AI Tutoring */}
          <div className="studio-cap-card group">
            <div>
              <div className="studio-mock-window">
                <div className="studio-mock-dots">
                  <i></i><i></i><i></i>
                  <span className="studio-mock-title">ai_critique_diff.log</span>
                </div>
                {/* Visual AST Critique */}
                <div className="space-y-1.5 text-[9.5px] font-mono">
                  <div className="text-rose-400 bg-rose-950/40 px-1.5 py-0.5 rounded line-through">
                    - db.query(`SELECT * FROM users WHERE id = $&#123;input&#125;`)
                  </div>
                  <div className="text-emerald-400 bg-emerald-950/40 px-1.5 py-0.5 rounded">
                    + db.execute('SELECT id, name FROM users WHERE id = ?', [input])
                  </div>
                  <div className="text-slate-400 text-[8.5px] pt-1">
                    ⚡ <b>AI Mentor:</b> Mitigated SQL injection vector &amp; enforced indexed lookup.
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2.5 mb-2">
                <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  <Bot className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-white">Contextual AI Tutoring</h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed mt-2">
                Receive line-by-line code reviews, architectural feedback, and linguistic adaptations for regional programming concepts. Never get stuck waiting for office hours.
              </p>
            </div>

            <div className="pt-4 border-t border-white/10 mt-4 flex items-center justify-between text-xs">
              <span className="font-semibold text-emerald-400 font-mono">Real-Time Code Critique</span>
              <span className="text-[10px] text-slate-500 font-mono">AST-Aware • 110ms</span>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
       * HOW THE PLATFORM WORKS (Studio Learning Lifecycle Rail)
       * ==================================================================== */}
      <section className="studio-framework-wrap studio-reveal">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <div className="studio-badge">
                <span className="dot"></span>
                <span>Studio Learning Lifecycle // How You Build &amp; Ship</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                From First Line of Code to Verified Production Delivery
              </h2>
              <p className="text-sm text-slate-600">
                A high-throughput four-stage engineering lifecycle engineered to transition learners from foundational system deconstruction to cryptographically verified production delivery.
              </p>
            </div>

            <div className="hidden lg:flex items-center gap-2 bg-[#0d0d0d] text-white px-4 py-2.5 rounded-2xl border border-slate-800 shadow-sm shrink-0">
              <span className="w-2 h-2 rounded-full bg-[#d4fb52] animate-pulse" />
              <span className="font-mono text-[11px] tracking-wide text-slate-200">
                01 Explore <span className="text-[#d4fb52] mx-1">&rarr;</span> 02 Build{' '}
                <span className="text-[#d4fb52] mx-1">&rarr;</span> 03 Ship{' '}
                <span className="text-[#d4fb52] mx-1">&rarr;</span> 04 Verify
              </span>
            </div>
          </div>

          <div className="studio-flow-grid">
            {[
              {
                num: '01',
                stepLabel: 'STEP 01',
                title: 'Guided Exploration',
                description:
                  'Deconstruct real production systems and architectural patterns with expert instructors.',
                stage: 'Stage 1',
                tag: 'Architecture',
                tagClass: 'text-blue-600',
                accentColor: '#0d0d0d',
                isLead: true,
                icon: <Compass className="w-4 h-4" />,
              },
              {
                num: '02',
                stepLabel: 'STEP 02',
                title: 'Interactive Sandbox Labs',
                description:
                  'Apply code and media techniques directly in browser-based environments with instant automated tests.',
                stage: 'Stage 2',
                tag: 'Test-Driven',
                tagClass: 'text-emerald-600',
                accentColor: '#2f8cf0',
                isLead: false,
                icon: <Code2 className="w-4 h-4" />,
              },
              {
                num: '03',
                stepLabel: 'STEP 03',
                title: 'Studio Capstones',
                description:
                  'Assemble cohesive end-to-end applications, media series, or NLP pipelines evaluated by peers and mentors.',
                stage: 'Stage 3',
                tag: 'Peer Evaluation',
                tagClass: 'text-purple-600',
                accentColor: '#8b5cf6',
                isLead: false,
                icon: <Layers className="w-4 h-4" />,
              },
              {
                num: '04',
                stepLabel: 'STEP 04',
                title: 'Verified Portfolio',
                description:
                  'Earn cryptographically verifiable credentials backed by public code repositories and media deliverables.',
                stage: 'Stage 4',
                tag: 'SHA-256 Proof',
                tagClass: 'text-emerald-600',
                accentColor: '#10b981',
                isLead: false,
                icon: <ShieldCheck className="w-4 h-4" />,
              },
            ].map((item, idx) => (
              <div
                key={item.num}
                className={`studio-flow-step group${item.isLead ? ' is-lead' : ''}`}
                style={{ '--stage-accent': item.accentColor } as React.CSSProperties}
              >
                <span className="studio-flow-watermark" aria-hidden="true">
                  {item.num}
                </span>
                {idx < 3 && (
                  <span className="studio-flow-connector" aria-hidden="true">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                )}

                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="studio-flow-node">{item.icon}</div>
                    <span className="studio-flow-step-pill font-mono text-[10px] font-bold px-2 py-0.5 rounded border">
                      {item.stepLabel}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h4 className="studio-flow-title text-sm sm:text-base font-bold transition-colors">
                      {item.title}
                    </h4>
                    <p className="studio-flow-desc text-[11.5px] sm:text-xs leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="studio-flow-foot mt-4 pt-3 text-[10px] font-mono flex items-center justify-between gap-1">
                  <span>{item.stage}</span>
                  <span className={`font-bold ${item.isLead ? 'lead-tag' : ''} ${item.tagClass}`}>
                    {item.tag}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
       * CURATED PROGRAMMES (Featured Learning Tracks)
       * ==================================================================== */}
      <section className="studio-curriculum-wrap studio-reveal">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="studio-badge">
              <span className="dot"></span>
              <span>Curated Curriculum // Production Tracks</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Featured Learning Programmes
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-xl">
              Intensive, project-driven modules designed in collaboration with regional systems architects and digital storytellers.
            </p>
          </div>
          <Link to="/courses" className="self-start sm:self-auto">
            <span className="studio-btn dark text-xs py-2 px-4 shadow-sm hover:shadow">
              {featuredCourses.length > 0 ? `Explore All Programmes (${featuredCourses.length}+) ↗` : 'Browse Programmes ↗'}
            </span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoadingCourses && featuredCourses.length === 0 ? (
            [1, 2, 3].map((i) => (
              <div key={i} className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4 animate-pulse">
                <div className="h-4 bg-slate-800 rounded w-1/3"></div>
                <div className="h-6 bg-slate-800 rounded w-3/4"></div>
                <div className="h-4 bg-slate-800 rounded w-full"></div>
                <div className="h-8 bg-slate-800 rounded"></div>
              </div>
            ))
          ) : featuredCourses.length === 0 ? (
            <div className="col-span-full text-center py-12 px-4 bg-slate-50 rounded-2xl border border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Curriculum Launching Soon</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                No courses published yet. Administrators and instructors can log in to create and publish courses.
              </p>
            </div>
          ) : (
            featuredCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))
          )}
        </div>
      </section>

      {/* ====================================================================
       * MEASURABLE COMPETENCE BANNER (Command Center)
       * ==================================================================== */}
      <section className="studio-competence-wrap studio-reveal">
        <div className="studio-competence-card">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center relative z-10">
            <div className="space-y-4">
              <div className="studio-badge dark">
                <span className="dot lime"></span>
                <span>Measurable Competence // Production-Ready</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
                Designed to Bridge the Global Technical Capability Gap
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Graduates master complex distributed patterns, database schema integrity, and media streaming protocols required by leading regional fintechs, AI labs, and global remote engineering teams.
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-center space-x-3 text-xs sm:text-sm text-slate-200">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <span>Verified ability to write prepared statements and non-destructive SQL migrations</span>
                </div>
                <div className="flex items-center space-x-3 text-xs sm:text-sm text-slate-200">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <span>Hands-on experience deploying low-latency web apps under bandwidth constraints</span>
                </div>
                <div className="flex items-center space-x-3 text-xs sm:text-sm text-slate-200">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <span>Direct understanding of server-side authorization boundaries and defense-in-depth</span>
                </div>
              </div>

              <div className="pt-4 flex flex-wrap items-center gap-3">
                <Link to="/courses" className="studio-btn">
                  Explore Programmes <span className="arr">↗</span>
                </Link>
                <Link to="/register" className="studio-btn dark">
                  Start Learning Free
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 text-center">
              <div className="studio-metric-tile">
                <Zap className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400 mx-auto mb-1.5 sm:mb-2" />
                <span className="text-base sm:text-2xl font-bold text-white block">Low-Bandwidth</span>
                <span className="text-[11px] sm:text-xs text-slate-400 block mt-1">Offline-tolerant sandbox</span>
              </div>
              <div className="studio-metric-tile">
                <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400 mx-auto mb-1.5 sm:mb-2" />
                <span className="text-base sm:text-2xl font-bold text-white block">Defense in Depth</span>
                <span className="text-[11px] sm:text-xs text-slate-400 block mt-1">SQL migration safety</span>
              </div>
              <div className="studio-metric-tile">
                <Award className="w-5 h-5 sm:w-6 sm:h-6 text-studio-lime mx-auto mb-1.5 sm:mb-2" />
                <span className="text-base sm:text-2xl font-bold text-white block">Portfolio Proofs</span>
                <span className="text-[11px] sm:text-xs text-slate-400 block mt-1">Cryptographic credentials</span>
              </div>
              <div className="studio-metric-tile">
                <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-electric-400 mx-auto mb-1.5 sm:mb-2" />
                <span className="text-base sm:text-2xl font-bold text-white block">Applied AI</span>
                <span className="text-[11px] sm:text-xs text-slate-400 block mt-1">Contextual code mentor</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
       * STUDIO DEDICATED FOOTER
       * ==================================================================== */}
      <MainFooter />
    </div>
  );
};

export default HomePage;