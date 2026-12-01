import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Course } from '../types/course';
import { CourseService } from '../services/courseService';
import { getCourseById as getMockCourseById } from '../data/mockCourses';
import { StudentAiTutorDrawer } from '../components/ai/StudentAiTutorDrawer';
import { CourseTutorMessageDrawer } from '../components/tutor/CourseTutorMessageDrawer';
import { StudioSkeleton, StudioBarLoader } from '../components/ui/StudioLoaders';

interface LessonItem {
  id: string;
  title: string;
  type: string;
  durationMinutes: number;
  completed: boolean;
  moduleIndex: number;
}

export const CourseDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [course, setCourse] = useState<Course | null>(() => (id ? getMockCourseById(id) : null));
  const [isLoadingCourse, setIsLoadingCourse] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'cu' | 'ab' | 'as'>('cu');
  const [isTutorOpen, setIsTutorOpen] = useState(false);
  const [isTutorMessageOpen, setIsTutorMessageOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Expanded modules state: default module 0 or 3 expanded
  const [openModules, setOpenModules] = useState<Record<number, boolean>>({
    0: true,
    3: true,
  });

  // Track completion per lesson id dynamically based on course progress
  const [completedLessons, setCompletedLessons] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    if (course && course.modules && course.modules.length > 0) {
      const all: string[] = [];
      course.modules.forEach((m) => m.lessons.forEach((l) => all.push(l.id)));
      const countToComplete = Math.floor(all.length * ((course.progress ?? 50) / 100));
      all.slice(0, countToComplete).forEach((lesId) => {
        initial[lesId] = true;
      });
      return initial;
    }
    return {
      'les-1-1': true,
      'les-1-2': true,
      'les-1-3': true,
      'les-2-1': true,
      'les-2-2': true,
      'les-2-3': true,
      'les-3-1': true,
      'les-3-2': true,
      'les-4-1': true,
    };
  });

  useEffect(() => {
    let isMounted = true;
    if (id) {
      CourseService.getCourseById(id)
        .then((data) => {
          if (isMounted && data) {
            setCourse(data);
            if (data.modules && data.modules.length > 0) {
              const all: string[] = [];
              data.modules.forEach((m) => m.lessons.forEach((l) => all.push(l.id)));
              const countToComplete = Math.floor(all.length * ((data.progress ?? 50) / 100));
              const nextMap: Record<string, boolean> = {};
              all.slice(0, countToComplete).forEach((lesId) => {
                nextMap[lesId] = true;
              });
              setCompletedLessons(nextMap);
            }
          }
        })
        .finally(() => {
          if (isMounted) setIsLoadingCourse(false);
        });
    } else {
      setIsLoadingCourse(false);
    }
    return () => {
      isMounted = false;
    };
  }, [id]);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2200);
  };

  // Modules list normalized from course syllabus
  const modulesList = useMemo(() => {
    if (course && course.modules && course.modules.length > 0) {
      return course.modules;
    }
    return [];
  }, [course]);

  // Flattened all lessons
  const allLessons: LessonItem[] = useMemo(() => {
    const list: LessonItem[] = [];
    modulesList.forEach((m, mIdx) => {
      m.lessons.forEach((l) => {
        list.push({
          id: l.id,
          title: l.title,
          type: l.type,
          durationMinutes: l.durationMinutes || 5,
          completed: !!completedLessons[l.id],
          moduleIndex: mIdx,
        });
      });
    });
    return list;
  }, [modulesList, completedLessons]);

  // Next incomplete lesson
  const nextLesson = useMemo(() => {
    return allLessons.find((l) => !l.completed) || null;
  }, [allLessons]);

  // Calculations
  const completedCount = useMemo(() => {
    return allLessons.filter((l) => l.completed).length;
  }, [allLessons]);

  const progressPercent = useMemo(() => {
    if (allLessons.length === 0) return 0;
    return Math.round((completedCount / allLessons.length) * 100);
  }, [completedCount, allLessons.length]);

  const minutesLeft = useMemo(() => {
    return allLessons
      .filter((l) => !l.completed)
      .reduce((acc, l) => acc + l.durationMinutes, 0);
  }, [allLessons]);

  const formatMinutes = (m: number) => {
    return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${('0' + (m % 60)).slice(-2)}m`;
  };

  const allExpanded = useMemo(() => {
    return modulesList.every((_, idx) => !!openModules[idx]);
  }, [modulesList, openModules]);

  const toggleExpandAll = () => {
    if (allExpanded) {
      setOpenModules({});
    } else {
      const next: Record<number, boolean> = {};
      modulesList.forEach((_, idx) => {
        next[idx] = true;
      });
      setOpenModules(next);
    }
  };

  const toggleModule = (idx: number) => {
    setOpenModules((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  const toggleLesson = (e: React.MouseEvent, lesson: LessonItem) => {
    e.stopPropagation();
    setCompletedLessons((prev) => ({
      ...prev,
      [lesson.id]: !prev[lesson.id],
    }));
    showToast(
      !lesson.completed
        ? `Marked "${lesson.title}" as completed`
        : `Marked "${lesson.title}" as incomplete`
    );
  };

  const handleOpenLesson = (lesson: LessonItem) => {
    showToast(`Opening "${lesson.title}" in sandbox workspace`);
    navigate(`/lesson/${lesson.id}`);
  };

  const handleResume = () => {
    if (nextLesson) {
      showToast(`Resuming "${nextLesson.title}"`);
      navigate(`/lesson/${nextLesson.id}`);
    } else {
      showToast('Course complete! Congratulations on finishing all modules.');
    }
  };

  const handleMessageTutor = () => {
    setIsTutorMessageOpen(true);
  };

  // Instructor initials
  const instructorInitials = useMemo(() => {
    if (!course?.instructor?.name) return 'KA';
    const parts = course.instructor.name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }, [course]);

  return (
    <div className="course-page min-h-screen bg-white text-slate-900 selection:bg-studio-lime selection:text-studio-ink">
      <div className="course-wrap font-tight">
        {/* Top Navigation Bar matching Aeline Learn */}
        <nav className="course-nav" aria-label="Main Navigation">
          <Link to="/" className="logo">
            <svg width="22" height="18" viewBox="0 0 22 18" fill="#0d0d0d" aria-hidden="true">
              <path d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z" />
            </svg>
            <span className="font-extrabold tracking-tight">MEDIA VANGUARD</span>
          </Link>
          <Link to="/courses" className="back mono" id="bk">
            ← Curriculum
          </Link>
        </nav>

      {isLoadingCourse && !course ? (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-8 shadow-xs space-y-6 my-6">
          <div className="flex items-center justify-between">
            <span className="mono text-xs text-slate-500 font-medium">Loading Course Workspace...</span>
            <span className="ring sm-ink" aria-hidden="true" />
          </div>
          <StudioBarLoader color="blue" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <StudioSkeleton hasAvatar={true} lines={4} />
            <StudioSkeleton hasAvatar={false} lines={5} />
          </div>
        </div>
      ) : course ? (
        <>
          {/* Course Banner / Thumbnail Image */}
          {course.thumbnailUrl && (
            <div className="mb-6 rounded-2xl overflow-hidden border border-slate-200/80 shadow-xs max-h-80 bg-slate-950 relative">
              <img
                src={course.thumbnailUrl}
                alt={course.title}
                className="w-full h-full object-cover max-h-80"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
            </div>
          )}

          {/* Hero Header */}
          <header className="course-hero">
            <div>
              <div className="chips">
                <span>{course.code || 'CRS'}</span>
                <span>{course.credits ? `${course.credits} credits` : 'Course'}</span>
                <span>{course.instructor?.name || 'Faculty Instructor'}</span>
                <span id="ch">{allLessons.length} lessons</span>
              </div>
              <h1>
                {course.title} {course.tagline && <span>{course.tagline}</span>}
              </h1>
              <p>
                {course.overview || course.description || 'Comprehensive interactive syllabus with real-world practice.'}
              </p>
            </div>

            {/* Right Continue Learning Card */}
            <div className="course-cont">
              <small>Continue learning</small>
              <h3 id="nxt">
                {nextLesson
                  ? `Module ${nextLesson.moduleIndex + 1} · ${nextLesson.title}`
                  : 'Course complete'}
              </h3>
              <div className="course-pb">
                <i id="hf" style={{ width: `${progressPercent}%` }} />
              </div>
              <div className="course-row2">
                <span id="hp">{progressPercent}% complete</span>
                <span id="ht">{formatMinutes(minutesLeft)} left</span>
              </div>
              <button className="course-btn" id="go" onClick={handleResume}>
                <span>{progressPercent === 0 ? 'Start course' : 'Resume lesson'}</span>
                <i>↗</i>
              </button>
            </div>
          </header>

          {/* Stats Bar */}
          <section className="course-stats">
            <div className="course-s l">
              <span>Course progress</span>
              <big id="s1">{progressPercent}%</big>
            </div>
            <div className="course-s">
              <span>Lessons completed</span>
              <big id="s2">
                {completedCount} / {allLessons.length}
              </big>
            </div>
            <div className="course-s b">
              <span>Time spent</span>
              <big>{course.durationHours ? `${course.durationHours}h` : '9.5h'}</big>
            </div>
            <div className="course-s d">
              <span>Next deadline</span>
              <big style={{ fontSize: '22px', lineHeight: 1.2 }}>Fri 13 Nov</big>
            </div>
          </section>

          {/* Main 2-Column Split */}
          <div className="course-cols">
            {/* Left Column: Tabs & Sections */}
            <div>
              <div className="course-tabs mono" role="tablist" id="tb">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'cu'}
                  onClick={() => setActiveTab('cu')}
                >
                  Curriculum
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'ab'}
                  onClick={() => setActiveTab('ab')}
                >
                  About
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'as'}
                  onClick={() => setActiveTab('as')}
                >
                  Assessment
                </button>
              </div>

              {/* Tab 1: Curriculum */}
              {activeTab === 'cu' && (
                <section id="cu">
                  <div className="course-hd">
                    <span className="mono" id="cs" style={{ color: 'var(--mute)' }}>
                      {modulesList.length} modules · {allLessons.length} lessons
                    </span>
                    <button type="button" className="course-lnk" id="ex" onClick={toggleExpandAll}>
                      {allExpanded ? 'Collapse all' : 'Expand all'}
                    </button>
                  </div>

                  {/* Modules Accordion List */}
                  <div id="ml" className="space-y-2.5">
                    {modulesList.map((m, mIdx) => {
                      const lessonsInMod = m.lessons.map((l) => ({
                        ...l,
                        completed: !!completedLessons[l.id],
                      }));
                      const doneInMod = lessonsInMod.filter((l) => l.completed).length;
                      const isModComplete = doneInMod === lessonsInMod.length;
                      const totalMins = lessonsInMod.reduce(
                        (sum, l) => sum + (l.durationMinutes || 5),
                        0
                      );
                      const isOpen = !!openModules[mIdx];

                      return (
                        <div key={m.id || mIdx} className="course-mod">
                          <button
                            type="button"
                            className="course-mh"
                            onClick={() => toggleModule(mIdx)}
                            aria-expanded={isOpen}
                          >
                            <span className={`n ${isModComplete ? 'ok' : ''}`}>
                              {isModComplete ? '✓' : mIdx + 1}
                            </span>
                            <span className="b">
                              <b>{m.title}</b>
                              <small>
                                {doneInMod} of {lessonsInMod.length} lessons · {formatMinutes(totalMins)}
                              </small>
                            </span>
                            <span className="ch">⌄</span>
                          </button>

                          {isOpen && (
                            <div>
                              {lessonsInMod.map((les) => {
                                const isCurrent = nextLesson && nextLesson.id === les.id;
                                const isDone = !!completedLessons[les.id];

                                return (
                                  <div
                                    key={les.id}
                                    className="course-lsn group"
                                    onClick={() =>
                                      handleOpenLesson({
                                        ...les,
                                        moduleIndex: mIdx,
                                      })
                                    }
                                  >
                                    <button
                                      type="button"
                                      className={`course-dot ${isDone ? 'ok' : ''}`}
                                      onClick={(e) =>
                                        toggleLesson(e, {
                                          ...les,
                                          moduleIndex: mIdx,
                                        })
                                      }
                                      title={isDone ? 'Mark as incomplete' : 'Mark as complete'}
                                    >
                                      {isDone ? '✓' : ''}
                                    </button>
                                    <span className="b">
                                      <b className="group-hover:text-studio-blue transition-colors">
                                        {les.title}
                                      </b>
                                      <small>
                                        {les.type} · {les.durationMinutes || 5} min
                                      </small>
                                    </span>
                                    {isCurrent && <span className="course-tag k">Up next</span>}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Tab 2: About */}
              {activeTab === 'ab' && (
                <section className="course-panel" id="ab">
                  <h2>About this course</h2>
                  <p>
                    {course.overview ||
                      'This course covers the tools and habits that make remote and hybrid teams effective. You will practise real workflows rather than memorising features.'}
                  </p>
                  <h3>What you will learn</h3>
                  <ul>
                    {course.learningOutcomes && course.learningOutcomes.length > 0 ? (
                      course.learningOutcomes.map((item, idx) => <li key={idx}>{item}</li>)
                    ) : (
                      <>
                        <li>Run clear, productive online meetings.</li>
                        <li>Organise shared workspaces with the right roles and permissions.</li>
                        <li>Track changes and recover earlier versions of shared work.</li>
                        <li>Protect data when working with external guests.</li>
                      </>
                    )}
                  </ul>
                  <h3>Prerequisites</h3>
                  <ul>
                    {course.prerequisites && course.prerequisites.length > 0 ? (
                      course.prerequisites.map((item, idx) => <li key={idx}>{item}</li>)
                    ) : (
                      <>
                        <li>Basic computer literacy</li>
                        <li>Introduction to Information Technology</li>
                      </>
                    )}
                  </ul>
                </section>
              )}

              {/* Tab 3: Assessment */}
              {activeTab === 'as' && (
                <section className="course-panel" id="as">
                  <h2>Assessment</h2>
                  <table className="course-tbl">
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th>Weight</th>
                        <th>Due</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>Module quizzes</td>
                        <td>20%</td>
                        <td>End of each module</td>
                      </tr>
                      <tr>
                        <td>Cloud project proposal</td>
                        <td>20%</td>
                        <td>Fri 13 Nov</td>
                      </tr>
                      <tr>
                        <td>Midterm exam</td>
                        <td>20%</td>
                        <td>Exam week</td>
                      </tr>
                      <tr>
                        <td>Final project</td>
                        <td>40%</td>
                        <td>Week 14</td>
                      </tr>
                    </tbody>
                  </table>
                </section>
              )}
            </div>

            {/* Right Column: Tutor & Deadlines Stack */}
            <aside className="course-stack">
              {/* Tutor Section */}
              <section className="course-panel">
                <div className="course-hd">
                  <h2>Your tutor</h2>
                </div>
                <div className="course-tut">
                  <div className="course-av" aria-hidden="true">
                    {instructorInitials}
                  </div>
                  <div>
                    <b style={{ fontWeight: 500 }}>
                      {course.instructor?.name || 'Dr. K. Asante'}
                    </b>
                    <br />
                    <small>{course.instructor?.title || 'Computing department'}</small>
                    <br />
                    <small>
                      {course.instructor?.organization || 'Office hours: Mon 09:30, Block C'}
                    </small>
                  </div>
                </div>
                <button
                  type="button"
                  className="course-btn w-full justify-center !mt-4"
                  id="ms"
                  onClick={handleMessageTutor}
                >
                  <span>Ask Tutor/ Message</span>
                  <i>↗</i>
                </button>
              </section>

              {/* Coming Up Section */}
              <section className="course-panel w">
                <div className="course-hd">
                  <h2>Coming up</h2>
                </div>
                <div className="course-dl">
                  <span className="course-tag k">Fri 13</span>
                  <div className="b">
                    <b style={{ fontWeight: 500 }}>Cloud project proposal</b>
                    <small>Assignment · 20% weight</small>
                  </div>
                </div>
                <div className="course-dl">
                  <span className="course-tag">Mon 9</span>
                  <div className="b">
                    <b style={{ fontWeight: 500 }}>Live online class</b>
                    <small>15:00 · {course.code || 'BITN 434'}</small>
                  </div>
                </div>
                <div className="course-dl">
                  <span className="course-tag">Thu 12</span>
                  <div className="b">
                    <b style={{ fontWeight: 500 }}>Interactive lab clinic</b>
                    <small>10:00 · {course.code || 'BITN 434'}</small>
                  </div>
                </div>
              </section>
            </aside>
          </div>
        </>
      ) : (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-12 text-center my-8">
          <h2 className="text-lg font-bold text-slate-800">Programme Not Found</h2>
          <p className="text-sm text-slate-500 mt-2 mb-6">
            The requested curriculum could not be retrieved from the catalog.
          </p>
          <Link to="/courses" className="course-btn inline-flex">
            <span>Browse Catalogue</span>
            <i>↗</i>
          </Link>
        </div>
      )}

      </div>

      {/* Floating Interactive Toast */}
      {toast && (
        <div className="course-toast" id="toast" role="status">
          {toast}
        </div>
      )}

      {/* Direct Messaging Drawer to the Course Tutor in Charge */}
      {course && (
        <CourseTutorMessageDrawer
          isOpen={isTutorMessageOpen}
          onClose={() => setIsTutorMessageOpen(false)}
          course={course}
          instructor={course.instructor}
          onMessageSent={() =>
            showToast(`Direct message sent to ${course.instructor?.name || 'Course Tutor'}`)
          }
        />
      )}

      {/* Embedded Gloria AI Tutor Drawer */}
      <StudentAiTutorDrawer
        isOpen={isTutorOpen}
        onClose={() => setIsTutorOpen(false)}
        context={{
          lessonId: nextLesson?.id || 'les-1-1',
          lessonTitle: nextLesson?.title || course?.title || 'Course Curriculum',
          courseId: course?.id || 'cloud-collaboration-systems',
        }}
      />
    </div>
  );
};
