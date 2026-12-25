import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
} from 'lucide-react';
import { DEMO_PROFILES, MENTOR_X_BRAND } from '../data/seedData';
import { formatRelativeTime, formatShortDate } from '../lib/format';
import type {
  Chapter,
  LearningActivity,
  RecentAccessEntry,
  StudyDocument,
  SubjectName,
} from '../types/portal';

interface StudentDashboardProps {
  chapters: Chapter[];
  documents: StudyDocument[];
  recentAccess: RecentAccessEntry[];
  completedDocIds: string[];
  activities: LearningActivity[];
  onOpenLibrary: (filters?: { classLevel?: 'Class 10' | 'Class 9'; subject?: SubjectName | 'All'; chapterId?: string }) => void;
  onOpenDocument: (doc: StudyDocument) => void;
  onOpenBooking: () => void;
}

export function StudentDashboard({
  chapters,
  documents,
  recentAccess,
  completedDocIds,
  activities,
  onOpenLibrary,
  onOpenDocument,
  onOpenBooking,
}: StudentDashboardProps) {
  const class10Chapters = chapters.filter((c) => c.classLevel === 'Class 10');
  const visibleDocsForStudent = documents.filter((d) => d.visibility !== 'draft');
  const publishedDocs = documents.filter((d) => d.visibility === 'published');

  const mathChapters = class10Chapters.filter((c) => c.subject === 'Mathematics');
  const scienceChapters = class10Chapters.filter((c) => c.subject === 'Science');

  const calcSubjectProgress = (list: Chapter[]) => {
    if (list.length === 0) return 0;
    return Math.round(list.reduce((sum, c) => sum + c.progressPercent, 0) / list.length);
  };

  const mathProgress = calcSubjectProgress(mathChapters);
  const scienceProgress = calcSubjectProgress(scienceChapters);
  const overallProgress = calcSubjectProgress(class10Chapters);

  const recentDocItems = recentAccess
    .map((entry) => {
      const doc = documents.find((d) => d.id === entry.documentId);
      const chapter = chapters.find((c) => c.id === entry.chapterId);
      if (!doc || doc.visibility === 'draft') return null;
      return { entry, doc, chapter };
    })
    .filter((item): item is { entry: RecentAccessEntry; doc: StudyDocument; chapter: Chapter | undefined } => item !== null)
    .slice(0, 4);

  const recentChapterIds = Array.from(new Set(recentAccess.map((r) => r.chapterId)));
  const recentChapters = recentChapterIds
    .map((id) => chapters.find((c) => c.id === id))
    .filter((c): c is Chapter => Boolean(c))
    .slice(0, 4);

  const upcomingActivities = activities.filter((a) => a.status === 'Upcoming').slice(0, 3);

  const mathPublishedCount = visibleDocsForStudent.filter(
    (d) => d.classLevel === 'Class 10' && d.subject === 'Mathematics'
  ).length;
  const sciencePublishedCount = visibleDocsForStudent.filter(
    (d) => d.classLevel === 'Class 10' && d.subject === 'Science'
  ).length;

  return (
    <div className="space-y-8">
      {/* Greeting & Focal Overview */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-slate-500">
            {DEMO_PROFILES.student.subtitle} · Demo Workspace
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#0B1B34]">
            Welcome back, {DEMO_PROFILES.student.name.split(' ')[0]}
          </h1>
          <p className="text-[15px] text-slate-600 leading-relaxed">
            Pick up your Class 10 Mathematics and Science study notes right where you left off.
            Every sheet below is organized for hands-on practice — {MENTOR_X_BRAND.tagline.toLowerCase()}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onOpenLibrary({ classLevel: 'Class 10', subject: 'All' })}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#E84D24] hover:bg-[#D13E18] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            Browse Library
          </button>
          <button
            type="button"
            onClick={onOpenBooking}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1B34] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CalendarDays className="w-4 h-4 text-slate-600" />
            Book Free Demo
          </button>
        </div>
      </section>

      {/* Quiet Metric Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Available Notes</p>
          <p className="mt-2 text-2xl font-bold text-[#0B1B34] font-mono tabular-nums">
            {publishedDocs.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Published demo PDFs</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Notes Completed</p>
          <p className="mt-2 text-2xl font-bold text-[#0B1B34] font-mono tabular-nums">
            {completedDocIds.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Marked in this demo</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Class 10 Chapters</p>
          <p className="mt-2 text-2xl font-bold text-[#0B1B34] font-mono tabular-nums">
            {class10Chapters.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Math &amp; Science tracks</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Overall Progress</p>
          <p className="mt-2 text-2xl font-bold text-[#0B1B34] font-mono tabular-nums">
            {overallProgress}%
          </p>
          <p className="mt-1 text-xs text-slate-500">Sample chapter completion</p>
        </div>
      </section>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Subjects + Recently Accessed Notes */}
        <div className="xl:col-span-8 space-y-6">
          {/* Subject Cards */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold text-[#0B1B34]">Available Subjects</h2>
              <button
                type="button"
                onClick={() => onOpenLibrary({ classLevel: 'Class 10', subject: 'All' })}
                className="text-sm font-medium text-[#E84D24] hover:text-[#D13E18] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                All chapters
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Mathematics Card */}
              <button
                type="button"
                onClick={() => onOpenLibrary({ classLevel: 'Class 10', subject: 'Mathematics' })}
                className="text-left bg-white border border-slate-200 hover:border-[#0B1B34]/30 rounded-xl p-6 transition-colors group cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500">
                      Class 10 · {mathChapters.length} chapters · {mathPublishedCount} documents
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#E84D24] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                  <h3 className="mt-2.5 text-xl font-bold text-[#0B1B34]">Mathematics</h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    Real Numbers, Polynomials, Linear Equations, and Quadratic Equations with worked proofs.
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="text-slate-500">Sample progress</span>
                    <span className="font-mono font-medium text-[#0B1B34] tabular-nums">
                      {mathProgress}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0B1B34] rounded-full transition-all"
                      style={{ width: `${mathProgress}%` }}
                    />
                  </div>
                </div>
              </button>

              {/* Science Card */}
              <button
                type="button"
                onClick={() => onOpenLibrary({ classLevel: 'Class 10', subject: 'Science' })}
                className="text-left bg-white border border-slate-200 hover:border-[#0B1B34]/30 rounded-xl p-6 transition-colors group cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500">
                      Class 10 · {scienceChapters.length} chapters · {sciencePublishedCount} documents
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#E84D24] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                  <h3 className="mt-2.5 text-xl font-bold text-[#0B1B34]">Science</h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    Chemical Reactions, Acids &amp; Bases, Life Processes, and Electricity concept guides.
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="text-slate-500">Sample progress</span>
                    <span className="font-mono font-medium text-[#0B1B34] tabular-nums">
                      {scienceProgress}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#E84D24] rounded-full transition-all"
                      style={{ width: `${scienceProgress}%` }}
                    />
                  </div>
                </div>
              </button>
            </div>
          </section>

          {/* Recently Accessed Notes */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <h2 className="text-base font-semibold text-[#0B1B34]">Recently Accessed Notes</h2>
              <span className="text-xs text-slate-500">Click any note to open PDF reader</span>
            </div>

            {recentDocItems.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <p className="text-sm text-slate-600">No notes opened yet in this session.</p>
                <button
                  type="button"
                  onClick={() => onOpenLibrary()}
                  className="mt-3 text-sm font-medium text-[#E84D24] hover:text-[#D13E18] cursor-pointer"
                >
                  Open the Subject Library
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentDocItems.map(({ entry, doc, chapter }) => {
                  const isRestricted = doc.visibility === 'restricted';
                  const isDone = completedDocIds.includes(doc.id);
                  return (
                    <li key={`${doc.id}-${entry.accessedAt}`}>
                      <button
                        type="button"
                        onClick={() => onOpenDocument(doc)}
                        className="w-full px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors text-left cursor-pointer"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-[#F4F6FA] flex items-center justify-center shrink-0 mt-0.5">
                            {isRestricted ? (
                              <Lock className="w-4 h-4 text-amber-700" />
                            ) : (
                              <FileText className="w-4 h-4 text-[#0B1B34]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#0B1B34] truncate">
                              {doc.title}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500 truncate">
                              {doc.subject} · {chapter?.title ?? 'Chapter'} · {doc.docType}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 shrink-0 text-right">
                          <div className="hidden sm:block">
                            <p className="text-xs font-mono text-slate-600 tabular-nums">
                              Page {entry.lastPage}/{doc.pageCount}
                            </p>
                            <p className="text-xs text-slate-400">
                              {formatRelativeTime(entry.accessedAt)}
                            </p>
                          </div>
                          {isDone ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-label="Completed" />
                          ) : (
                            <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Recently Viewed Chapters */}
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-[#0B1B34]">Recently Viewed Chapters</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {recentChapters.map((chapter) => (
                <button
                  key={chapter.id}
                  type="button"
                  onClick={() =>
                    onOpenLibrary({
                      classLevel: chapter.classLevel as 'Class 10' | 'Class 9',
                      subject: chapter.subject,
                      chapterId: chapter.id,
                    })
                  }
                  className="text-left bg-white border border-slate-200 hover:border-[#0B1B34]/30 rounded-xl p-4 transition-colors cursor-pointer"
                >
                  <p className="text-xs text-slate-500">
                    {chapter.subject} · Chapter {chapter.number}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#0B1B34] line-clamp-1">
                    {chapter.title}
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <div className="h-1.5 flex-1 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0B1B34] rounded-full"
                        style={{ width: `${chapter.progressPercent}%` }}
                      />
                    </div>
                    <span className="text-xs font-mono text-slate-600 tabular-nums">
                      {chapter.progressPercent}%
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Upcoming Learning Activities & Study Shortcuts */}
        <div className="xl:col-span-4 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="text-base font-semibold text-[#0B1B34]">Upcoming Learning Activities</h2>
              <p className="text-xs text-slate-500 mt-0.5">Illustrative 1:1 schedule (demo data)</p>
            </div>
            <ul className="divide-y divide-slate-100">
              {upcomingActivities.map((act) => (
                <li key={act.id} className="px-5 py-4">
                  <p className="text-xs font-medium text-[#E84D24]">
                    {act.activityType} · {act.subject}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#0B1B34]">{act.title}</p>
                  <p className="mt-1 text-xs text-slate-500 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>{act.scheduledFor}</span>
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#0B1B34]">Quick Navigation</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Jump directly into study collections
              </p>
            </div>
            <div className="divide-y divide-slate-100">
              <button
                type="button"
                onClick={() => onOpenLibrary({ classLevel: 'Class 10', subject: 'Mathematics' })}
                className="w-full py-3 flex items-center justify-between text-sm text-slate-700 hover:text-[#0B1B34] font-medium transition-colors cursor-pointer"
              >
                <span>Class 10 Mathematics Notes</span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={() => onOpenLibrary({ classLevel: 'Class 10', subject: 'Science' })}
                className="w-full py-3 flex items-center justify-between text-sm text-slate-700 hover:text-[#0B1B34] font-medium transition-colors cursor-pointer"
              >
                <span>Class 10 Science Notes</span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={() => onOpenLibrary({ classLevel: 'Class 9', subject: 'All' })}
                className="w-full py-3 flex items-center justify-between text-sm text-slate-700 hover:text-[#0B1B34] font-medium transition-colors cursor-pointer"
              >
                <span>Class 9 Sample Structure</span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={onOpenBooking}
                className="w-full py-3 flex items-center justify-between text-sm text-[#E84D24] hover:text-[#D13E18] font-medium transition-colors cursor-pointer"
              >
                <span>Request a Free 1:1 Demo</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>

          <section className="bg-[#0B1B34] rounded-xl p-5 text-white space-y-2">
            <p className="text-xs font-medium text-slate-300">Prototype Note</p>
            <p className="text-sm leading-relaxed text-slate-100">
              Showing {MENTOR_X_BRAND.flagshipProduct} demo workflow. All PDFs, progress bars, and
              activity dates shown here are sample data stored locally in your browser.
            </p>
            <p className="text-xs text-slate-300 pt-1">
              Last refreshed: {formatShortDate(documents[0]?.updatedAt ?? '2026-12-24')}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
