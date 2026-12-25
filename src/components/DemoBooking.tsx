import { useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Phone,
} from 'lucide-react';
import { CLASS_LEVELS, MENTOR_X_BRAND } from '../data/seedData';
import { formatShortDate, generateId, getTodayIso } from '../lib/format';
import type { ClassLevel, DemoBooking } from '../types/portal';

interface DemoBookingProps {
  onSubmitBooking: (booking: DemoBooking) => Promise<void>;
  onReturnHome: () => void;
}

export function DemoBooking({ onSubmitBooking, onReturnHome }: DemoBookingProps) {
  const [parentName, setParentName] = useState('');
  const [studentName, setStudentName] = useState('');
  const [classLevel, setClassLevel] = useState<ClassLevel>('Class 10');
  const [subjectInterest, setSubjectInterest] = useState<DemoBooking['subjectInterest']>(
    'Both Mathematics & Science'
  );
  const [contactNumber, setContactNumber] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmed, setConfirmed] = useState<DemoBooking | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const today = getTodayIso();

  const validate = () => {
    const next: Record<string, string> = {};
    if (!parentName.trim()) next.parentName = 'Parent or guardian name is required.';
    if (!studentName.trim()) next.studentName = 'Student name is required.';
    const digitsOnly = contactNumber.replace(/\D/g, '');
    if (!digitsOnly) {
      next.contactNumber = 'Please enter a contact number for demo validation.';
    } else if (digitsOnly.length < 10 || digitsOnly.length > 13) {
      next.contactNumber = 'Enter a valid 10–13 digit phone number.';
    }
    if (!preferredDate) {
      next.preferredDate = 'Please select a preferred date.';
    } else if (preferredDate < today) {
      next.preferredDate = 'Preferred date cannot be in the past.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const booking: DemoBooking = {
        id: generateId('bk'),
        parentName: parentName.trim(),
        studentName: studentName.trim(),
        classLevel,
        subjectInterest,
        contactNumber: contactNumber.trim(),
        preferredDate,
        message: message.trim(),
        submittedAt: new Date().toISOString(),
      };
      await onSubmitBooking(booking);
      setConfirmed(booking);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBookAnother = () => {
    setConfirmed(null);
    setParentName('');
    setStudentName('');
    setContactNumber('');
    setPreferredDate('');
    setMessage('');
    setErrors({});
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500">
          Mentor X · {MENTOR_X_BRAND.classRange} · {MENTOR_X_BRAND.subjects}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-[-0.02em] text-[#0B1B34]">
          Book a Free 1:1 Demo Session
        </h1>
        <p className="mt-1 text-sm text-slate-600 max-w-2xl">
          Experience how Mentor X structures personal mentoring before enrolling. This prototype
          saves submissions locally only and does not send requests to external servers.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Verified Brand Context */}
        <aside className="lg:col-span-5 bg-[#0B1B34] text-white rounded-xl p-6 sm:p-7 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#F16A45]">Personal Mentoring Approach</p>
            <h2 className="text-xl font-bold leading-snug">
              Learning by Doing — Not Watching
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Every session is structured around active student participation, guided problem
              solving, and transparent communication with parents.
            </p>
          </div>

          <ul className="space-y-3.5 text-sm text-slate-100 border-t border-white/10 pt-5">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#F16A45] shrink-0 mt-0.5" />
              <span>1:1 personal mentoring sessions</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#F16A45] shrink-0 mt-0.5" />
              <span>Focused on Mathematics &amp; Science</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#F16A45] shrink-0 mt-0.5" />
              <span>Classes 5–10 mentoring scope</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#F16A45] shrink-0 mt-0.5" />
              <span>Weekly progress reports for parents</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#F16A45] shrink-0 mt-0.5" />
              <span>Free introductory demo session</span>
            </li>
          </ul>

          <div className="border-t border-white/10 pt-5 space-y-1.5">
            <p className="text-xs text-slate-400">Mentor X Business Contact</p>
            <p className="text-base font-mono font-medium text-white flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#F16A45]" />
              {MENTOR_X_BRAND.contactPhone}
            </p>
          </div>
        </aside>

        {/* Right: Booking Form or Confirmation */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          {confirmed ? (
            <div className="space-y-5">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-emerald-700" />
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-medium text-emerald-700">
                  Demo Confirmation (Stored Locally Only)
                </p>
                <h2 className="text-xl font-bold text-[#0B1B34]">
                  Demo booking recorded for {confirmed.studentName}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  <strong>Important prototype notice:</strong> This submission has{' '}
                  <strong>not</strong> been transmitted to Mentor X. It is saved strictly inside
                  this browser so you can inspect it under{' '}
                  <strong>Admin → Demo Bookings</strong>.
                </p>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y border-slate-100 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">Parent / Guardian</dt>
                  <dd className="font-medium text-[#0B1B34] mt-0.5">{confirmed.parentName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Student</dt>
                  <dd className="font-medium text-[#0B1B34] mt-0.5">{confirmed.studentName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Class</dt>
                  <dd className="font-medium text-[#0B1B34] mt-0.5">{confirmed.classLevel}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Subject Interest</dt>
                  <dd className="font-medium text-[#0B1B34] mt-0.5">{confirmed.subjectInterest}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Contact Number</dt>
                  <dd className="font-mono text-[#0B1B34] mt-0.5">{confirmed.contactNumber}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Preferred Date</dt>
                  <dd className="font-mono text-[#0B1B34] mt-0.5">
                    {formatShortDate(confirmed.preferredDate)}
                  </dd>
                </div>
                {confirmed.message && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-slate-500">Additional Message</dt>
                    <dd className="text-slate-700 mt-0.5">{confirmed.message}</dd>
                  </div>
                )}
              </dl>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onReturnHome}
                  className="px-4 py-2.5 rounded-lg bg-[#0B1B34] hover:bg-[#112647] text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  Return to Dashboard
                </button>
                <button
                  type="button"
                  onClick={handleBookAnother}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-[#0B1B34] transition-colors cursor-pointer"
                >
                  Submit Another Demo Request
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-lg px-4 py-3 text-xs text-slate-600">
                Please use fictional or placeholder contact details during this demo — submissions
                are stored locally in your browser only and are never sent to Mentor X.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="booking-parent"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Parent Name *
                  </label>
                  <input
                    id="booking-parent"
                    type="text"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="e.g., Meera Sharma"
                    className={`w-full h-10 px-3 rounded-lg border text-sm text-[#0B1B34] focus:outline-none ${
                      errors.parentName
                        ? 'border-red-400 bg-red-50/40'
                        : 'border-slate-200 focus:border-[#0B1B34]'
                    }`}
                  />
                  {errors.parentName && (
                    <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.parentName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="booking-student"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Student Name *
                  </label>
                  <input
                    id="booking-student"
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g., Aarav Sharma"
                    className={`w-full h-10 px-3 rounded-lg border text-sm text-[#0B1B34] focus:outline-none ${
                      errors.studentName
                        ? 'border-red-400 bg-red-50/40'
                        : 'border-slate-200 focus:border-[#0B1B34]'
                    }`}
                  />
                  {errors.studentName && (
                    <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.studentName}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="booking-class"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Class *
                  </label>
                  <select
                    id="booking-class"
                    value={classLevel}
                    onChange={(e) => setClassLevel(e.target.value as ClassLevel)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-[#0B1B34]"
                  >
                    {CLASS_LEVELS.slice()
                      .reverse()
                      .map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="booking-subject"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Subject Interest *
                  </label>
                  <select
                    id="booking-subject"
                    value={subjectInterest}
                    onChange={(e) =>
                      setSubjectInterest(e.target.value as DemoBooking['subjectInterest'])
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-[#0B1B34]"
                  >
                    <option value="Both Mathematics & Science">Both Mathematics &amp; Science</option>
                    <option value="Mathematics">Mathematics</option>
                    <option value="Science">Science</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="booking-phone"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Contact Number *
                  </label>
                  <input
                    id="booking-phone"
                    type="tel"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="e.g., 98765 43210 (demo)"
                    className={`w-full h-10 px-3 rounded-lg border text-sm text-[#0B1B34] font-mono focus:outline-none ${
                      errors.contactNumber
                        ? 'border-red-400 bg-red-50/40'
                        : 'border-slate-200 focus:border-[#0B1B34]'
                    }`}
                  />
                  {errors.contactNumber && (
                    <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.contactNumber}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="booking-date"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Preferred Date *
                  </label>
                  <input
                    id="booking-date"
                    type="date"
                    min={today}
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className={`w-full h-10 px-3 rounded-lg border text-sm text-[#0B1B34] font-mono focus:outline-none ${
                      errors.preferredDate
                        ? 'border-red-400 bg-red-50/40'
                        : 'border-slate-200 focus:border-[#0B1B34]'
                    }`}
                  />
                  {errors.preferredDate && (
                    <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.preferredDate}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="booking-message"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Additional Message (optional)
                </label>
                <textarea
                  id="booking-message"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share specific chapters, learning goals, or preferred time slots..."
                  className="w-full p-3 rounded-lg border border-slate-200 text-sm text-[#0B1B34] focus:border-[#0B1B34] focus:outline-none resize-none"
                />
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  Validated locally · Demo confirmation only
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#E84D24] hover:bg-[#D13E18] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <CalendarDays className="w-4 h-4" />
                  {submitting ? 'Recording...' : 'Submit Demo Request'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
