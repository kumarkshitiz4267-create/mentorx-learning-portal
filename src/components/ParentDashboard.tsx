import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Phone,
  Printer,
} from 'lucide-react';
import { DEMO_PROFILES, MENTOR_X_BRAND } from '../data/seedData';
import { formatShortDate } from '../lib/format';
import type {
  Chapter,
  LearningActivity,
  MentorFeedback,
  WeeklyReport,
} from '../types/portal';

interface ParentDashboardProps {
  mode: 'parent-overview' | 'parent-report';
  chapters: Chapter[];
  activities: LearningActivity[];
  mentorFeedback: MentorFeedback[];
  weeklyReports: WeeklyReport[];
  onSwitchMode: (mode: 'parent-overview' | 'parent-report') => void;
  onOpenBooking: () => void;
}

export function ParentDashboard({
  mode,
  chapters,
  activities,
  mentorFeedback,
  weeklyReports,
  onSwitchMode,
  onOpenBooking,
}: ParentDashboardProps) {
  const class10Chapters = chapters.filter((c) => c.classLevel === 'Class 10');
  const mathChapters = class10Chapters.filter((c) => c.subject === 'Mathematics');
  const sciChapters = class10Chapters.filter((c) => c.subject === 'Science');

  const avg = (list: Chapter[]) =>
    list.length === 0
      ? 0
      : Math.round(list.reduce((sum, ch) => sum + ch.progressPercent, 0) / list.length);

  const mathProgress = avg(mathChapters);
  const sciProgress = avg(sciChapters);
  const completedActivities = activities.filter((a) => a.status === 'Completed');
  const upcomingActivities = activities.filter((a) => a.status === 'Upcoming');
  const report = weeklyReports[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {DEMO_PROFILES.parent.subtitle} · Conceptual Preview
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-[-0.02em] text-[#0B1B34]">
            Parent Progress Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            A conceptual preview of Mentor X’s weekly progress reporting for parents.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-white border border-slate-200 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => onSwitchMode('parent-overview')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              mode === 'parent-overview'
                ? 'bg-[#0B1B34] text-white'
                : 'text-slate-600 hover:text-[#0B1B34]'
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => onSwitchMode('parent-report')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              mode === 'parent-report'
                ? 'bg-[#0B1B34] text-white'
                : 'text-slate-600 hover:text-[#0B1B34]'
            }`}
          >
            Weekly Report Preview
          </button>
        </div>
      </div>

      {/* Transparent Sample Data Banner */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-3 text-xs text-slate-600 leading-relaxed no-print">
        <strong>Sample data disclosure:</strong> All student names, session counts, progress
        percentages, and mentor feedback below are <em>illustrative demonstration entries</em>. No
        real student academic performance data is displayed or fabricated.
      </div>

      {mode === 'parent-overview' ? (
        <div className="space-y-6">
          {/* Student Overview Strip */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="md:col-span-2">
              <p className="text-xs font-medium text-slate-500">Demo Student Profile</p>
              <h2 className="mt-1 text-xl font-bold text-[#0B1B34]">
                {DEMO_PROFILES.student.name}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Class 10 · Mathematics &amp; Science · Personal 1:1 Mentoring Track (Sample)
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Sample Sessions (Week)</p>
              <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0B1B34]">
                {report.sessionsCompleted}/{report.sessionsPlanned}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">Demo attendance count</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Notes Reviewed</p>
              <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0B1B34]">
                {report.notesReviewed}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">Across Math &amp; Science</p>
            </div>
          </div>

          {/* Subject-wise Progress */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#0B1B34]">
                  Mathematics Progress (Sample)
                </h2>
                <span className="text-sm font-mono font-semibold text-[#0B1B34] tabular-nums">
                  {mathProgress}%
                </span>
              </div>
              <div className="space-y-4">
                {mathChapters.map((ch) => (
                  <div key={ch.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">
                        Ch. {ch.number} · {ch.title}
                      </span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {ch.progressPercent}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0B1B34] rounded-full"
                        style={{ width: `${ch.progressPercent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#0B1B34]">
                  Science Progress (Sample)
                </h2>
                <span className="text-sm font-mono font-semibold text-[#0B1B34] tabular-nums">
                  {sciProgress}%
                </span>
              </div>
              <div className="space-y-4">
                {sciChapters.map((ch) => (
                  <div key={ch.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">
                        Ch. {ch.number} · {ch.title}
                      </span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {ch.progressPercent}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#E84D24] rounded-full"
                        style={{ width: `${ch.progressPercent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Mentor Feedback & Activities */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100">
                <h2 className="text-base font-semibold text-[#0B1B34]">
                  Mentor Feedback Notes (Demo)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Observations focused on independent problem solving
                </p>
              </div>
              <div className="divide-y divide-slate-100">
                {mentorFeedback.map((fb) => (
                  <article key={fb.id} className="px-6 py-4 space-y-1.5">
                    <p className="text-xs text-slate-500">
                      <span className="font-medium text-[#0B1B34]">{fb.mentorName}</span>
                      {' · '}
                      <span>{fb.subject}</span>
                      {' · '}
                      <span>{fb.focusArea}</span>
                      {' · '}
                      <span className="font-mono">{formatShortDate(fb.date)}</span>
                    </p>
                    <p className="text-sm text-slate-700 leading-relaxed">{fb.note}</p>
                  </article>
                ))}
              </div>
            </section>

            <div className="lg:col-span-5 space-y-6">
              <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100">
                  <h2 className="text-base font-semibold text-[#0B1B34]">
                    Recently Completed (Sample)
                  </h2>
                </div>
                <ul className="divide-y divide-slate-100">
                  {completedActivities.map((act) => (
                    <li key={act.id} className="px-5 py-3.5 flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-[#0B1B34]">{act.title}</p>
                        <p className="text-xs text-slate-500">
                          {act.subject} · {act.scheduledFor}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100">
                  <h2 className="text-base font-semibold text-[#0B1B34]">Upcoming Sessions</h2>
                </div>
                <ul className="divide-y divide-slate-100">
                  {upcomingActivities.map((act) => (
                    <li key={act.id} className="px-5 py-3.5">
                      <p className="text-sm font-medium text-[#0B1B34]">{act.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        {act.scheduledFor}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
        </div>
      ) : (
        /* WEEKLY REPORT PREVIEW */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden max-w-4xl">
          <div className="px-6 sm:px-8 py-6 bg-[#0B1B34] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-300">
                Mentor X · Weekly Parent Report Preview (Sample)
              </p>
              <h2 className="mt-1 text-xl font-bold">{report.weekLabel}</h2>
              <p className="text-xs text-slate-300 mt-1">
                Student: {DEMO_PROFILES.student.name} · Class 10 · Prepared{' '}
                {formatShortDate(report.preparedOn)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors shrink-0 cursor-pointer no-print"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Preview
            </button>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-3 gap-4 pb-6 border-b border-slate-100">
              <div>
                <p className="text-xs text-slate-500">Sessions Completed</p>
                <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#0B1B34]">
                  {report.sessionsCompleted}/{report.sessionsPlanned}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Notes Reviewed</p>
                <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#0B1B34]">
                  {report.notesReviewed}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Practice Sets</p>
                <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#0B1B34]">
                  {report.practiceSubmitted}
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#0B1B34]">Weekly Summary</h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{report.summary}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-semibold text-[#0B1B34]">Observed Strengths</h3>
                <ul className="mt-2.5 space-y-2 text-sm text-slate-600">
                  {report.strengths.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#0B1B34]">Areas to Practice</h3>
                <ul className="mt-2.5 space-y-2 text-sm text-slate-600 list-disc pl-5">
                  {report.areasToPractice.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-sm font-semibold text-[#0B1B34]">Next Week’s Plan</h3>
              <ul className="mt-2.5 space-y-2 text-sm text-slate-600 list-disc pl-5">
                {report.nextWeekPlan.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5" />
                Mentor X Contact: {MENTOR_X_BRAND.contactPhone}
              </p>
              <button
                type="button"
                onClick={onOpenBooking}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E84D24] hover:bg-[#D13E18] text-white text-xs font-medium cursor-pointer"
              >
                <CalendarDays className="w-3.5 h-3.5" />
                Book a Free Demo Session
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
