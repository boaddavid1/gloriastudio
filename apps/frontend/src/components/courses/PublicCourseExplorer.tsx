import React, { useState, useMemo, useEffect, useRef, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { UserRole } from '@elearning/shared';
import { MainNavbar } from '../layout/MainNavbar';
import { MainFooter } from '../layout/MainFooter';
import { apiClient } from '../../services/apiClient';
import { CourseCard } from '../course/CourseCard';
import { Course } from '../../types/course';

export interface PublicCourseItem {
  id: string;
  title: string;
  code: string;
  tutor: string;
  category: 'Computing' | 'Business' | 'Engineering' | 'Languages';
  lessons: number;
  hours: number;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  rating: number;
  students: number;
  icon: string;
  description: string;
  outcomes: string[];
  thumbnailUrl?: string;
  price?: number;
}

export const PUBLIC_COURSES: PublicCourseItem[] = [];

const DEFAULT_CATEGORIES = ['All', 'Computing', 'Business', 'Engineering', 'Languages', 'Software Engineering', 'Applied AI & Data'] as const;
type CategoryType = string;

export const DEFAULT_STUDENT_ENROLLMENTS: Record<
  string,
  { progress: number; enrolledDate: string; activeModule?: string }
> = {};

export const PublicCourseExplorer: React.FC = () => {
  const auth = useContext(AuthContext);
  const user = auth?.user;
  const isAuthenticated = !!auth?.isAuthenticated;
  const isStudent = isAuthenticated && (!user?.role || user?.role === UserRole.STUDENT);

  const [courses, setCourses] = useState<PublicCourseItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'pop' | 'new' | 'short' | 'rate'>('pop');
  const [selectedCourse, setSelectedCourse] = useState<PublicCourseItem | null>(null);

  const categoriesList = useMemo(() => {
    const fromCourses = courses.map((c) => c.category).filter(Boolean);
    return Array.from(new Set([...DEFAULT_CATEGORIES, ...fromCourses]));
  }, [courses]);

  // Student enrollment state synchronized with dashboard
  const [enrolledMap, setEnrolledMap] = useState<
    Record<string, { progress: number; enrolledDate: string; activeModule?: string }>
  >(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('gloria_student_enrolled_courses');
        if (saved) {
          const parsed = JSON.parse(saved);
          const legacyKeys = ['crs-', 'course-', 'it-law', 'cloud-collab'];
          const hasLegacy = Object.keys(parsed).some((k) => legacyKeys.some((lk) => k.toLowerCase().includes(lk)));
          if (!hasLegacy) return parsed;
          localStorage.removeItem('gloria_student_enrolled_courses');
        }
      } catch {
        // ignore
      }
    }
    return DEFAULT_STUDENT_ENROLLMENTS;
  });

  const [enrollToast, setEnrollToast] = useState<string | null>(null);
  const enrollToastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let mounted = true;
    apiClient<any[]>('/courses')
      .then((res) => {
        if (mounted && Array.isArray(res)) {
          const mapped: PublicCourseItem[] = res.map((c: any) => ({
            id: c.id,
            title: c.title,
            code: c.code || 'CRS',
            tutor: (typeof c.instructor === 'object' && c.instructor?.name) || c.instructorName || (typeof c.instructor === 'string' ? c.instructor : 'Faculty Instructor'),
            category: c.category || 'Computing',
            lessons: Number(c.totalModules || c.lessonCount || 0),
            hours: Number(c.durationHours || 0),
            level: c.level || 'Beginner',
            rating: Number(c.rating ?? 5.0),
            students: Number(c.enrolledCount || 0),
            icon: c.icon || '⌘',
            description: c.overview || c.description || c.tagline || '',
            outcomes: Array.isArray(c.learningOutcomes) ? c.learningOutcomes : [],
            thumbnailUrl: c.thumbnailUrl || undefined,
            price: typeof c.price === 'number' ? c.price : undefined,
          }));
          setCourses(mapped);
        }
      })
      .catch(() => {
        if (mounted) setCourses([]);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const showEnrollToast = (msg: string) => {
    setEnrollToast(msg);
    if (enrollToastTimerRef.current) clearTimeout(enrollToastTimerRef.current);
    enrollToastTimerRef.current = window.setTimeout(() => setEnrollToast(null), 3200);
  };

  const handleEnrollCourse = (course: PublicCourseItem) => {
    if (!isAuthenticated) {
      setSelectedCourse(course);
      return;
    }
    setEnrolledMap((prev) => {
      const updated = {
        ...prev,
        [course.id]: {
          progress: 0,
          enrolledDate: 'Semester 1',
          activeModule: 'Module 1: Getting Started',
        },
      };
      try {
        localStorage.setItem('gloria_student_enrolled_courses', JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
    showEnrollToast(`✓ Enrolled in ${course.title}! Added to your Student Dashboard.`);
  };

  const enrolledCount = Object.keys(enrolledMap).length;

  const coursesSectionRef = useRef<HTMLElement | null>(null);

  // Close modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedCourse(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const filteredAndSortedCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = courses.filter((course) => {
      const matchesCategory =
        selectedCategory === 'All'
          ? true
          : selectedCategory === 'Enrolled'
          ? !!enrolledMap[course.id]
          : course.category?.toLowerCase() === selectedCategory.toLowerCase() ||
            (course.category && selectedCategory && course.category.toLowerCase().includes(selectedCategory.toLowerCase()));

      const matchesSearch =
        !q ||
        (course.title + ' ' + course.code + ' ' + course.tutor + ' ' + course.category + ' ' + course.description)
          .toLowerCase()
          .includes(q);
      return matchesCategory && matchesSearch;
    }).map((course) => ({
      course,
      originalIndex: courses.findIndex((c) => c.id === course.id),
    }));

    filtered.sort((a, b) => {
      if (sortBy === 'pop') return b.course.students - a.course.students;
      if (sortBy === 'new') return b.originalIndex - a.originalIndex;
      if (sortBy === 'short') return a.course.hours - b.course.hours;
      if (sortBy === 'rate') return b.course.rating - a.course.rating;
      return 0;
    });

    return filtered;
  }, [courses, searchQuery, selectedCategory, sortBy, enrolledMap]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (coursesSectionRef.current) {
      coursesSectionRef.current.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    }
  };

  return (
    <div className="ael-public-root">
      <style>{`
        .ael-public-root {
          --ink: #0d0d0d;
          --mute: #8a8a8a;
          --card: #f1f1f1;
          --lime: #d4fb52;
          --blue: #2f8cf0;
          color-scheme: light;
          background: #fff;
          color: var(--ink);
          font-family: 'Inter Tight', system-ui, -apple-system, sans-serif;
          font-size: 14px;
          min-height: 100vh;
          box-sizing: border-box;
        }
        .ael-public-root * {
          box-sizing: border-box;
        }
        .ael-public-root a {
          color: inherit;
          text-decoration: none;
        }
        .ael-public-root button,
        .ael-public-root input,
        .ael-public-root select {
          font: inherit;
          color: inherit;
        }
        .ael-mono {
          font-family: 'Space Mono', ui-monospace, monospace;
          font-size: 11px;
          letter-spacing: .08em;
          text-transform: uppercase;
        }
        .ael-hero {
          margin: 8px;
          border-radius: 22px;
          min-height: min(560px, 90vh);
          color: #fff;
          padding: 18px 18px 44px;
          display: flex;
          flex-direction: column;
          background: linear-gradient(180deg, rgba(20,110,230,.25), rgba(255,255,255,0) 60%),
                      linear-gradient(135deg, #1b73e8 0%, #2f8cf0 45%, #60a5fa 100%);
          background-position: center;
          background-size: cover;
          box-shadow: 0 12px 36px rgba(20, 110, 230, 0.18);
        }
        .ael-nav {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        .ael-logo {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 17px;
          font-weight: 500;
          color: #fff;
        }
        .ael-links {
          display: flex;
          gap: 34px;
        }
        .ael-links a[aria-current="page"] {
          text-decoration: underline;
          text-underline-offset: 6px;
        }
        .ael-acts {
          display: flex;
          gap: 8px;
          align-items: center;
        }
        .ael-btn {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          border-radius: 999px;
          padding: 12px 18px;
          background: var(--lime);
          color: var(--ink);
          font-family: 'Space Mono', monospace;
          font-size: 11px;
          letter-spacing: .08em;
          text-transform: uppercase;
          border: 0;
          cursor: pointer;
          white-space: nowrap;
          font-weight: 600;
          transition: transform 0.15s ease, opacity 0.15s ease;
        }
        .ael-btn:hover {
          opacity: 0.94;
          transform: translateY(-1px);
        }
        .ael-btn.dk {
          background: rgba(13,58,102,.75);
          color: #fff;
        }
        .ael-btn .arr {
          width: 26px;
          height: 26px;
          border-radius: 50%;
          background: var(--ink);
          color: #fff;
          display: grid;
          place-items: center;
          font-size: 13px;
          margin: -6px -10px -6px 0;
        }
        .ael-hc {
          margin: auto;
          text-align: center;
          padding-top: 40px;
          width: 100%;
        }
        .ael-hero h1 {
          font-weight: 500;
          font-size: clamp(38px, 6.2vw, 60px);
          line-height: 1.06;
          letter-spacing: -.045em;
          color: #fff;
          margin: 0;
        }
        .ael-hero h1 span {
          opacity: .72;
        }
        .ael-hero p.sub {
          max-width: 420px;
          margin: 18px auto 0;
          font-size: 14px;
          line-height: 1.5;
          opacity: .95;
          color: #f0f7ff;
        }
        .ael-sbox {
          display: flex;
          gap: 8px;
          background: #fff;
          border-radius: 999px;
          padding: 6px;
          max-width: 540px;
          margin: 26px auto 0;
          box-shadow: 0 10px 30px rgba(10,50,120,.18);
        }
        .ael-sbox input {
          flex: 1;
          border: 0;
          background: none;
          padding: 10px 16px;
          color: var(--ink);
          min-width: 0;
          outline: none;
        }
        .ael-sbox input::placeholder {
          color: #8a8a8a;
        }
        .ael-sbox button {
          border: 0;
          background: var(--lime);
          color: var(--ink);
          border-radius: 999px;
          padding: 0 20px;
          cursor: pointer;
          font-family: 'Space Mono', monospace;
          font-size: 11px;
          letter-spacing: .08em;
          text-transform: uppercase;
          font-weight: 600;
        }
        .ael-wrap {
          max-width: 1160px;
          margin: 0 auto;
          padding: 0 18px;
        }
        .ael-strip {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 12px;
          margin: 14px auto 0;
        }
        .ael-s {
          border-radius: 18px;
          padding: 18px;
          min-height: 110px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          background: var(--card);
        }
        .ael-s span {
          font-size: 13px;
          font-weight: 500;
        }
        .ael-s big {
          font-size: 32px;
          letter-spacing: -.04em;
          line-height: 1;
          display: block;
          margin-top: 10px;
          font-weight: 600;
        }
        .ael-s.l {
          background: var(--lime);
          color: var(--ink);
        }
        .ael-s.d {
          background: var(--ink);
          color: #fff;
        }
        .ael-s.b {
          background: linear-gradient(180deg, #2d7fe0, #8cc8f6);
          color: #fff;
        }
        .ael-sec {
          padding-top: 54px;
        }
        .ael-sec h2 {
          font-weight: 500;
          font-size: clamp(28px, 4vw, 40px);
          letter-spacing: -.045em;
          line-height: 1.1;
          color: var(--ink);
          margin: 0;
        }
        .ael-sec h2 span {
          color: var(--mute);
        }
        .ael-tools {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          margin: 20px 0 14px;
        }
        .ael-tabs {
          display: inline-flex;
          gap: 4px;
          background: var(--card);
          padding: 4px;
          border-radius: 999px;
          flex-wrap: wrap;
        }
        .ael-tabs::-webkit-scrollbar {
          display: none;
        }
        .ael-tabs button {
          border: 0;
          background: none;
          border-radius: 999px;
          padding: 9px 16px;
          cursor: pointer;
          font-size: 13px;
          font-weight: 500;
          color: var(--ink);
          transition: background 0.15s, color 0.15s, border-color 0.15s;
        }
        .ael-tabs button[aria-pressed="true"] {
          background: var(--ink);
          color: #fff;
        }
        .ael-sort-wrap {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .ael-sort-label {
          display: none;
          font-size: 11px;
          font-weight: 600;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          white-space: nowrap;
        }
        .ael-select {
          background: var(--card);
          border: 1px solid transparent;
          border-radius: 999px;
          padding: 10px 34px 10px 14px;
          cursor: pointer;
          font-size: 13px;
          font-weight: 500;
          color: var(--ink);
          outline: none;
          appearance: none;
          -webkit-appearance: none;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23475569' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 12px center;
        }
        .ael-cnt {
          color: var(--mute);
          margin-bottom: 12px;
        }
        .ael-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
        }
        .ael-cc {
          background: var(--card);
          border-radius: 18px;
          padding: 18px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          border: 0;
          text-align: left;
          cursor: pointer;
          width: 100%;
          transition: transform .15s, box-shadow .15s;
          color: var(--ink);
        }
        .ael-cc:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 24px rgba(0,0,0,0.06);
        }
        .ael-cc .top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }
        .ael-ic {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          display: grid;
          place-items: center;
          font-size: 18px;
          background: #fff;
          color: var(--ink);
          box-shadow: 0 2px 6px rgba(0,0,0,0.06);
        }
        .ael-cc h3 {
          font-weight: 500;
          font-size: 18px;
          letter-spacing: -.03em;
          line-height: 1.2;
          margin: 0 0 4px;
        }
        .ael-cc small {
          color: var(--mute);
          font-size: 12px;
        }
        .ael-tag {
          border-radius: 999px;
          padding: 4px 10px;
          font-size: 11px;
          background: #fff;
          white-space: nowrap;
          color: var(--ink);
          font-weight: 500;
          box-shadow: 0 1px 3px rgba(0,0,0,0.05);
        }
        .ael-meta {
          display: flex;
          gap: 14px;
          font-size: 12px;
          color: #555;
          flex-wrap: wrap;
        }
        .ael-cc .more {
          margin-top: auto;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 12px;
          padding-top: 6px;
        }
        .ael-cc .more i {
          width: 30px;
          height: 30px;
          border-radius: 50%;
          background: var(--ink);
          color: #fff;
          display: grid;
          place-items: center;
          font-style: normal;
          font-size: 13px;
        }
        .ael-cc.l {
          background: var(--lime);
          color: var(--ink);
        }
        .ael-cc.d {
          background: var(--ink);
          color: #fff;
        }
        .ael-cc.d small,
        .ael-cc.d .ael-meta {
          color: #ccc;
        }
        .ael-cc.d .more i {
          background: var(--lime);
          color: var(--ink);
        }
        .ael-empty {
          background: var(--card);
          border-radius: 18px;
          padding: 40px;
          text-align: center;
          color: var(--mute);
          font-size: 14px;
        }
        .ael-cta {
          display: grid;
          grid-template-columns: 1.4fr 1fr;
          gap: 12px;
          margin-top: 60px;
        }
        .ael-cta > div {
          border-radius: 22px;
          padding: 34px;
          min-height: 230px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }
        .ael-c1 {
          background: var(--lime);
          color: var(--ink);
        }
        .ael-c1 h2 {
          max-width: 420px;
          font-weight: 500;
          font-size: clamp(28px, 4vw, 40px);
          letter-spacing: -.045em;
          line-height: 1.1;
          margin: 0;
        }
        .ael-c2 {
          background: var(--ink);
          color: #fff;
        }
        .ael-c2 p {
          line-height: 1.5;
          opacity: .85;
          font-size: 14px;
          margin: 0;
        }
        .ael-foot {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          padding: 40px 0 30px;
          color: var(--mute);
          font-size: 12px;
        }
        .ael-modal-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(13, 13, 13, 0.65);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          z-index: 1000;
          display: grid;
          place-items: center;
          padding: 16px;
        }
        .ael-modal {
          border: 1px solid rgba(226, 232, 240, 0.9);
          border-radius: 28px;
          padding: 0;
          width: min(540px, 92vw);
          color: var(--ink);
          box-shadow: 0 30px 80px rgba(0, 0, 0, 0.3);
          background: #fff;
          overflow: hidden;
          animation: aelModalIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        }
        @keyframes aelModalIn {
          from {
            opacity: 0;
            transform: scale(0.96) translateY(8px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        .ael-dh {
          padding: 26px 26px 18px;
          background: linear-gradient(180deg, #2d7fe0, #8cc8f6);
          color: #fff;
          position: relative;
        }
        .ael-dh .ael-ic {
          margin-bottom: 14px;
        }
        .ael-dh h3 {
          font-weight: 500;
          font-size: 28px;
          letter-spacing: -.04em;
          line-height: 1.1;
          margin: 0 0 4px;
          color: #fff;
        }
        .ael-dh small {
          opacity: .9;
          font-size: 13px;
        }
        .ael-x {
          position: absolute;
          right: 14px;
          top: 14px;
          width: 34px;
          height: 34px;
          border-radius: 50%;
          border: 0;
          background: rgba(255,255,255,.3);
          color: #fff;
          cursor: pointer;
          font-size: 16px;
          display: grid;
          place-items: center;
          transition: background 0.15s;
        }
        .ael-x:hover {
          background: rgba(255,255,255,.45);
        }
        .ael-db {
          padding: 22px 26px 26px;
        }
        .ael-db p {
          line-height: 1.55;
          color: #444;
          margin: 0;
          font-size: 14px;
        }
        .ael-db ul {
          padding-left: 18px;
          margin: 12px 0 18px;
          display: grid;
          gap: 6px;
          line-height: 1.45;
          color: #333;
          font-size: 13px;
        }
        .ael-chips {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          margin-top: 14px;
        }
        .ael-chips .ael-tag {
          background: var(--card);
        }
        .ael-da {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          margin-top: 20px;
        }
        .ael-da .ael-btn.alt {
          background: var(--card);
          color: var(--ink);
        }
        .ael-lock {
          display: flex;
          gap: 8px;
          align-items: center;
          color: var(--mute);
          font-size: 12px;
          margin-top: 14px;
        }
        .ael-student-hub {
          margin: 18px 0 10px;
          background: linear-gradient(135deg, #0d1b2a 0%, #1b263b 60%, #0d0d0d 100%);
          border-radius: 20px;
          padding: 22px 24px;
          color: #fff;
          display: flex;
          flex-direction: column;
          gap: 16px;
          box-shadow: 0 12px 32px rgba(13,27,42,0.22);
          border: 1px solid rgba(255,255,255,0.08);
        }
        .ael-hub-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 14px;
        }
        .ael-hub-left {
          display: flex;
          align-items: center;
          gap: 14px;
        }
        .ael-hub-av {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          background: var(--lime);
          color: var(--ink);
          display: grid;
          place-items: center;
          font-weight: 700;
          font-size: 16px;
          flex-shrink: 0;
          box-shadow: 0 4px 12px rgba(212,251,82,0.3);
        }
        .ael-hub-pills {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 10px;
          padding-top: 14px;
          border-top: 1px solid rgba(255,255,255,0.1);
        }
        .ael-hub-pill {
          background: rgba(255,255,255,0.06);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 14px;
          padding: 10px 14px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          color: #fff;
          transition: background 0.15s, transform 0.15s;
          text-decoration: none;
        }
        .ael-hub-pill:hover {
          background: rgba(255,255,255,0.12);
          transform: translateY(-1px);
        }
        .ael-pbar {
          height: 5px;
          background: #e2e8f0;
          border-radius: 999px;
          overflow: hidden;
          margin-top: 6px;
        }
        .ael-pbar i {
          display: block;
          height: 100%;
          background: #2f8cf0;
          border-radius: 999px;
          transition: width 0.3s ease;
        }
        .ael-toast {
          position: fixed;
          bottom: 24px;
          right: 24px;
          z-index: 2000;
          background: #0d0d0d;
          color: #fff;
          padding: 12px 20px;
          border-radius: 999px;
          font-size: 13px;
          font-weight: 500;
          box-shadow: 0 10px 30px rgba(0,0,0,0.25);
          display: flex;
          align-items: center;
          gap: 10px;
          border: 1px solid rgba(212,251,82,0.4);
          animation: aelToastIn 0.25s ease;
        }
        @keyframes aelToastIn {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media(max-width:900px){
          .ael-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .ael-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
          .ael-cta { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
          .ael-links { display: none; }
          .ael-hub-pills { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media(max-width:600px){
          .ael-wrap { padding: 0 12px; }
          .ael-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
          .ael-hero { padding-bottom: 30px; }
          .ael-btn.dk { display: none; }
          .ael-hub-pills { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
          .ael-cta { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 36px; }
          .ael-cta > div { padding: 18px 14px; min-height: 170px; border-radius: 18px; }
          .ael-c1 h2 { font-size: clamp(18px, 4.8vw, 26px); }
          .ael-tools {
            flex-direction: column;
            align-items: stretch;
            gap: 10px;
            margin: 16px 0 12px;
            padding: 12px;
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 18px;
          }
          .ael-tabs {
            display: flex;
            flex-wrap: nowrap;
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
            scrollbar-width: none;
            gap: 6px;
            padding: 0;
            background: transparent;
            border-radius: 0;
            width: 100%;
          }
          .ael-tabs button {
            flex: 0 0 auto;
            white-space: nowrap;
            background: #ffffff;
            border: 1px solid #e2e8f0;
            padding: 8px 14px;
            font-size: 12px;
            font-weight: 600;
            box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
          }
          .ael-tabs button[aria-pressed="true"] {
            background: var(--ink);
            color: #fff;
            border-color: var(--ink);
            box-shadow: 0 4px 10px rgba(13, 13, 13, 0.14);
          }
          .ael-sort-wrap {
            justify-content: space-between;
            border-top: 1px solid #e2e8f0;
            padding-top: 10px;
            width: 100%;
          }
          .ael-sort-label {
            display: inline-block;
          }
          .ael-select {
            flex: 1;
            max-width: 210px;
            min-height: 38px;
            padding: 8px 32px 8px 14px;
            font-size: 12px;
            font-weight: 600;
            background-color: #ffffff;
            border: 1px solid #cbd5e1;
          }
        }
        @media(max-width:440px){
          .ael-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
          .ael-s { min-height: 92px; padding: 14px; }
          .ael-s big { font-size: 26px; }
          .ael-hero h1 { font-size: clamp(26px, 7vw, 36px); }
          .ael-sbox { flex-direction: column; border-radius: 20px; padding: 6px; }
          .ael-sbox button { width: 100%; padding: 10px 0; border-radius: 14px; min-height: 44px; }
          .ael-hub-top { flex-direction: column; align-items: flex-start; }
        }
      `}</style>

      {/* Hero Section with Header Navigation */}
      <header className="ael-hero">
        <MainNavbar activePath="/courses" />

        <div className="ael-hc">
          <h1>
            Every course, <span>in one place.</span>
          </h1>
          <p className="sub">
            {isStudent
              ? `Welcome back, ${user?.fullName?.split(' ')[0] || 'Amara'}. Explore full curriculum tracks or jump straight into your enrolled dashboard modules.`
              : 'Browse our full catalog for free. Create an account when you\'re ready to enroll and start learning.'}
          </p>
          <form className="ael-sbox" id="sf" role="search" onSubmit={handleSearchSubmit}>
            <input
              type="search"
              id="q"
              placeholder="Search by course, code or tutor"
              aria-label="Search courses"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button type="submit">Search</button>
          </form>
        </div>
      </header>

      <div className="ael-wrap">
        {/* Student Learning Hub Ribbon (Synced with Student Dashboard) */}
        {isStudent && (
          <section className="ael-student-hub" aria-label="Student Learning Hub">
            <div className="ael-hub-top">
              <div className="ael-hub-left">
                <div className="ael-hub-av">
                  {user?.fullName?.charAt(0) || 'L'}
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h2 style={{ fontSize: '18px', fontWeight: 600, margin: 0, color: '#fff' }}>
                      Welcome back, {user?.fullName || 'Learner'}
                    </h2>
                    <span
                      style={{
                        fontSize: '10px',
                        fontFamily: "'Space Mono', monospace",
                        background: 'rgba(212, 251, 82, 0.2)',
                        color: 'var(--lime)',
                        border: '1px solid rgba(212, 251, 82, 0.4)',
                        padding: '2px 8px',
                        borderRadius: '999px',
                        textTransform: 'uppercase',
                        fontWeight: 600,
                      }}
                    >
                      🎓 Student Dashboard Synced
                    </span>
                  </div>
                  <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#94a3b8' }}>
                    {enrolledCount > 0
                      ? `${enrolledCount} Active Enrolled ${enrolledCount === 1 ? 'Programme' : 'Programmes'}`
                      : 'No active course enrollments yet'}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <Link
                  to="/student/dashboard"
                  className="ael-btn"
                  style={{
                    background: 'var(--lime)',
                    color: 'var(--ink)',
                    padding: '9px 16px',
                    fontSize: '11px',
                    fontWeight: 700,
                  }}
                >
                  Open Student Dashboard <span className="arr" style={{ width: '22px', height: '22px', fontSize: '11px' }}>↗</span>
                </Link>
              </div>
            </div>

            {/* Direct 1-Click Jump Links to Student Dashboard Views */}
            <div className="ael-hub-pills">
              <Link
                to="/student/dashboard?view=courses"
                className="ael-hub-pill"
                title="View your enrolled courses on dashboard"
              >
                <div>
                  <span style={{ fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block' }}>
                    Active Courses
                  </span>
                  <strong style={{ fontSize: '13px', fontWeight: 600, color: 'var(--lime)' }}>
                    {enrolledCount} Enrolled
                  </strong>
                </div>
                <span style={{ fontSize: '14px', color: '#94a3b8' }}>▤</span>
              </Link>

              <Link
                to="/student/dashboard?view=assignments"
                className="ael-hub-pill"
                title="View pending assignments"
              >
                <div>
                  <span style={{ fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block' }}>
                    Assignments
                  </span>
                  <strong style={{ fontSize: '13px', fontWeight: 600, color: '#60a5fa' }}>
                    {enrolledCount > 0 ? 'View Track' : 'No Tasks'}
                  </strong>
                </div>
                <span style={{ fontSize: '14px', color: '#94a3b8' }}>✎</span>
              </Link>

              <Link
                to="/student/dashboard?view=schedule"
                className="ael-hub-pill"
                title="View weekly timetable"
              >
                <div>
                  <span style={{ fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block' }}>
                    Timetable
                  </span>
                  <strong style={{ fontSize: '13px', fontWeight: 600, color: '#f1f5f9' }}>
                    {enrolledCount > 0 ? 'Weekly Sessions' : 'No Sessions'}
                  </strong>
                </div>
                <span style={{ fontSize: '14px', color: '#94a3b8' }}>◷</span>
              </Link>

              <Link
                to="/student/dashboard?view=grades"
                className="ael-hub-pill"
                title="View academic record"
              >
                <div>
                  <span style={{ fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block' }}>
                    Academic Record
                  </span>
                  <strong style={{ fontSize: '13px', fontWeight: 600, color: '#34d399' }}>
                    {enrolledCount > 0 ? 'Record Active' : 'No Grades'}
                  </strong>
                </div>
                <span style={{ fontSize: '14px', color: '#94a3b8' }}>◍</span>
              </Link>
            </div>
          </section>
        )}

        {/* Highlights / Why Strip */}
        <section className="ael-strip" id="why" aria-label="Highlights">
          <div className="ael-s l">
            <span>Courses</span>
            <big id="n1">{courses.length}</big>
          </div>
          <div className="ael-s">
            <span>Expert tutors</span>
            <big>{courses.length > 0 ? new Set(courses.map((c) => c.tutor)).size : 0}</big>
          </div>
          <div className="ael-s b">
            <span>Students learning</span>
            <big>{courses.reduce((acc, c) => acc + (c.students || 0), 0)}</big>
          </div>
          <div className="ael-s d">
            <span>Average rating</span>
            <big>
              {courses.length > 0
                ? (courses.reduce((acc, c) => acc + (c.rating || 0), 0) / courses.length).toFixed(1)
                : '—'}
            </big>
          </div>
        </section>

        {/* Course Catalog Grid Section */}
        <section className="ael-sec" id="courses" ref={coursesSectionRef}>
          <h2>
            Browse all courses <span>and find your fit.</span>
          </h2>

          <div className="ael-tools">
            <div className="ael-tabs" id="ct" role="tablist" aria-label="Course Categories">
              {categoriesList.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  data-c={cat}
                  role="tab"
                  aria-pressed={selectedCategory === cat}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </button>
              ))}
              {isStudent && (
                <button
                  type="button"
                  data-c="Enrolled"
                  role="tab"
                  aria-pressed={selectedCategory === 'Enrolled'}
                  onClick={() => setSelectedCategory('Enrolled')}
                  style={{
                    background: selectedCategory === 'Enrolled' ? 'var(--lime)' : undefined,
                    color: selectedCategory === 'Enrolled' ? 'var(--ink)' : undefined,
                    fontWeight: 600,
                  }}
                >
                  🎓 My Enrolled ({enrolledCount})
                </button>
              )}
            </div>

            <div className="ael-sort-wrap">
              <span className="ael-sort-label ael-mono">Sort by</span>
              <select
                id="so"
                className="ael-select"
                aria-label="Sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
              >
                <option value="pop">Most popular</option>
                <option value="new">Newest</option>
                <option value="short">Shortest</option>
                <option value="rate">Top rated</option>
              </select>
            </div>
          </div>

          <div className="ael-cnt ael-mono" id="rc" role="status">
            {filteredAndSortedCourses.length} {filteredAndSortedCourses.length === 1 ? 'course' : 'courses'}
            {selectedCategory === 'Enrolled' && ' · Enrolled on your Student Dashboard'}
          </div>

          <div className="ael-grid" id="gr">
            {filteredAndSortedCourses.map(({ course }) => {
              const enrollment = enrolledMap[course.id];
              const isEnrolled = !!enrollment;
              const progress = enrollment?.progress ?? 0;

              const mappedCourse = {
                id: course.id,
                code: course.code,
                title: course.title,
                tagline: course.description,
                category: course.category as any,
                level: course.level,
                durationHours: course.hours,
                weeklyCommitmentHours: 4,
                totalModules: course.lessons,
                rating: course.rating,
                reviewCount: 0,
                enrolledCount: course.students,
                instructor: {
                  id: 'instructor',
                  name: course.tutor,
                  title: 'Faculty Instructor',
                  organization: 'Vanguard Studio',
                  bio: '',
                  verified: true,
                },
                overview: course.description,
                learningOutcomes: course.outcomes,
                prerequisites: [],
                modules: [],
                bannerGradient: '',
                thumbnailUrl: course.thumbnailUrl,
                icon: course.icon,
                isEnrolled,
                progress,
                price: course.price,
              } as Course & { price?: number };

              return (
                <CourseCard
                  key={course.id}
                  course={mappedCourse}
                  isEnrolled={isEnrolled}
                  progress={progress}
                  onSelect={() => setSelectedCourse(course)}
                  onAction={() => setSelectedCourse(course)}
                />
              );
            })}
          </div>

          {filteredAndSortedCourses.length === 0 && (
            <div
              className="ael-empty"
              id="em"
              style={{
                textAlign: 'center',
                padding: '56px 20px',
                background: '#f8fafc',
                borderRadius: '24px',
                border: '1px solid #e2e8f0',
                margin: '24px 0',
              }}
            >
              <div style={{ fontSize: '32px', marginBottom: '10px' }}>📖</div>
              <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#0d0d0d', margin: '0 0 6px' }}>
                No Courses Published Yet
              </h3>
              <p style={{ fontSize: '13px', color: '#64748b', maxWidth: '440px', margin: '0 auto' }}>
                The curriculum is clean and ready. Administrators can log in to create and publish new courses.
              </p>
            </div>
          )}
        </section>

        {/* Dual CTA Section */}
        <section className="ael-cta">
          <div className="ael-c1">
            <h2>{isStudent ? 'Continue your coursework' : 'Ready to start learning?'}</h2>
            <p style={{ fontSize: '13px', margin: '8px 0 16px', opacity: 0.9 }}>
              {isStudent
                ? 'Jump back into your enrolled modules, submit assignments, or check upcoming exam schedules on your student dashboard.'
                : 'Browse our full catalog for free. Create an account when you\'re ready to enroll and start learning.'}
            </p>
            <div>
              <Link
                className="ael-btn dk"
                style={{ background: 'var(--ink)' }}
                to={
                  isAuthenticated
                    ? user?.role === UserRole.ADMIN || user?.role === UserRole.SUPER_ADMIN
                      ? '/admin/dashboard'
                      : user?.role === UserRole.INSTRUCTOR
                      ? '/instructor/dashboard'
                      : '/student/dashboard'
                    : '/register'
                }
              >
                {user?.role === UserRole.ADMIN || user?.role === UserRole.SUPER_ADMIN
                  ? 'Open Super Admin Panel'
                  : isStudent
                  ? 'Go to Student Dashboard'
                  : isAuthenticated
                  ? 'Open Studio Workspace'
                  : 'Create free account'}{' '}
                <span className="arr" style={{ background: 'var(--lime)', color: 'var(--ink)' }}>↗</span>
              </Link>
            </div>
          </div>
          <div className="ael-c2">
            <h3 style={{ fontSize: '18px', fontWeight: 600, margin: '0 0 6px', color: '#fff' }}>
              {isStudent ? 'Assignments & Timetable' : 'Existing Members'}
            </h3>
            <p>
              {isStudent
                ? 'Check your enrolled modules, submit coursework, and track your active progress on your student dashboard.'
                : 'Already have an account? Sign in to pick up your courses, lessons and deadlines where you left off.'}
            </p>
            <div style={{ marginTop: '14px' }}>
              <Link
                className="ael-btn"
                to={
                  isAuthenticated
                    ? user?.role === UserRole.ADMIN || user?.role === UserRole.SUPER_ADMIN
                      ? '/admin/dashboard'
                      : user?.role === UserRole.INSTRUCTOR
                      ? '/instructor/dashboard'
                      : '/student/dashboard?view=assignments'
                    : '/login'
                }
              >
                {user?.role === UserRole.ADMIN || user?.role === UserRole.SUPER_ADMIN
                  ? 'Admin Portal'
                  : isStudent
                  ? 'View My Assignments'
                  : isAuthenticated
                  ? 'Go to Portal'
                  : 'Sign in'}
              </Link>
            </div>
          </div>
        </section>

      </div>

      {/* Main Studio Footer */}
      <MainFooter />

      {/* Interactive Course Overview Dialog Modal */}
      {selectedCourse && (
        <div
          className="ael-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedCourse(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="ael-dialog-title"
        >
          <div className="ael-modal">
            <div className="ael-dh">
              <button
                className="ael-x"
                id="dx"
                aria-label="Close dialog"
                onClick={() => setSelectedCourse(null)}
              >
                ✕
              </button>
              <div className="ael-ic">{selectedCourse.icon}</div>
              <h3 id="ael-dialog-title">{selectedCourse.title}</h3>
              <small>{selectedCourse.code} · {selectedCourse.tutor}</small>
            </div>

            <div className="ael-db">
              <p>{selectedCourse.description}</p>
              <ul>
                {selectedCourse.outcomes.map((outcome, idx) => (
                  <li key={idx}>{outcome}</li>
                ))}
              </ul>
              <div className="ael-chips">
                <span className="ael-tag">★ {selectedCourse.rating}</span>
                <span className="ael-tag">{selectedCourse.lessons} lessons</span>
                <span className="ael-tag">{selectedCourse.hours} hours</span>
                <span className="ael-tag">{selectedCourse.level}</span>
                <span className="ael-tag">{selectedCourse.students.toLocaleString()} students</span>
              </div>

              {/* Student Enrollment Status Indicator */}
              {isStudent && enrolledMap[selectedCourse.id] && (
                <div
                  style={{
                    background: 'rgba(47, 140, 240, 0.08)',
                    border: '1px solid rgba(47, 140, 240, 0.25)',
                    borderRadius: '14px',
                    padding: '12px 16px',
                    margin: '14px 0',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600, fontSize: '12px', color: '#1e40af' }}>
                      ✓ Active Enrolled Programme on Student Dashboard
                    </span>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#1e40af' }}>
                      {enrolledMap[selectedCourse.id].progress}% Completed
                    </span>
                  </div>
                  <div className="ael-pbar">
                    <i style={{ width: `${enrolledMap[selectedCourse.id].progress}%` }} />
                  </div>
                  <p style={{ margin: '6px 0 0', fontSize: '11px', color: '#64748b' }}>
                    Synced live with your Year 3 semester coursework and laboratory schedule.
                  </p>
                </div>
              )}

              <div className="ael-da">
                {isStudent && enrolledMap[selectedCourse.id] ? (
                  <>
                    <Link
                      className="ael-btn"
                      to="/student/dashboard?view=courses"
                      onClick={() => setSelectedCourse(null)}
                    >
                      Open in Student Dashboard <span className="arr">↗</span>
                    </Link>
                    {(enrolledMap[selectedCourse.id]?.progress ?? 0) >= 100 ? (
                      <Link
                        className="ael-btn alt"
                        to={`/student/courses/${selectedCourse.id}`}
                        onClick={() => setSelectedCourse(null)}
                      >
                        Completed ✓
                      </Link>
                    ) : (
                      <Link
                        className="ael-btn alt"
                        to={`/student/courses/${selectedCourse.id}/learn/les-1-1`}
                        onClick={() => setSelectedCourse(null)}
                      >
                        Resume Next Lesson
                      </Link>
                    )}
                  </>
                ) : isStudent ? (
                  <>
                    <button
                      type="button"
                      className="ael-btn"
                      onClick={() => {
                        handleEnrollCourse(selectedCourse);
                        setSelectedCourse(null);
                      }}
                    >
                      Enroll &amp; Add to Dashboard <span className="arr">+</span>
                    </button>
                    <Link
                      className="ael-btn alt"
                      to="/student/dashboard"
                      onClick={() => setSelectedCourse(null)}
                    >
                      Go to Dashboard
                    </Link>
                  </>
                ) : isAuthenticated ? (
                  <Link
                    className="ael-btn"
                    to="/student/dashboard?view=courses"
                    onClick={() => setSelectedCourse(null)}
                  >
                    Open in Student Portal <span className="arr">↗</span>
                  </Link>
                ) : (
                  <>
                    <Link
                      className="ael-btn"
                      to="/register"
                      onClick={() => setSelectedCourse(null)}
                    >
                      Sign up to enroll <span className="arr">↗</span>
                    </Link>
                    <Link
                      className="ael-btn alt"
                      to="/login"
                      onClick={() => setSelectedCourse(null)}
                    >
                      I have an account
                    </Link>
                  </>
                )}
              </div>
              <div className="ael-lock">
                {isStudent && enrolledMap[selectedCourse.id]
                  ? '✓ Active course. Tracked on your Student Dashboard.'
                  : isAuthenticated
                  ? '✓ You are logged in with active learner access.'
                  : '🔒 Enrolling needs a free account.'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Action Toast Notification */}
      {enrollToast && (
        <div className="ael-toast" role="status">
          <span>{enrollToast}</span>
        </div>
      )}
    </div>
  );
};
