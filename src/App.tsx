import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  UserCheck,
  Users,
  X,
  AlertCircle,
} from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { BrandMark } from './components/BrandMark';
import { DemoBooking } from './components/DemoBooking';
import { ParentDashboard } from './components/ParentDashboard';
import { PdfReader } from './components/PdfReader';
import { StudentDashboard } from './components/StudentDashboard';
import { SubjectLibrary } from './components/SubjectLibrary';
import { DEMO_PROFILES, MENTOR_X_BRAND, SEED_STATE } from './data/seedData';
import {
  deletePdfBlob,
  loadPortalState,
  resetAllDemoData,
  savePdfBlob,
  savePortalState,
} from './lib/storage';
import type {
  AppRoute,
  Chapter,
  ClassLevel,
  DemoBooking as DemoBookingRecord,
  PortalState,
  StudyDocument,
  SubjectName,
  UserRole,
} from './types/portal';

interface LibraryPreset {
  classLevel?: ClassLevel | 'All';
  subject?: SubjectName | 'All';
  chapterId?: string | null;
  key: number;
}

interface ToastState {
  message: string;
  tone: 'success' | 'error';
}

const DEFAULT_ROUTE_FOR_ROLE: Record<UserRole, AppRoute> = {
  student: 'student-dashboard',
  admin: 'admin-documents',
  parent: 'parent-overview',
};

export default function App() {
  const [role, setRole] = useState<UserRole>('student');
  const [route, setRoute] = useState<AppRoute>('student-dashboard');
  const [previousRoute, setPreviousRoute] = useState<AppRoute>('library');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [state, setState] = useState<PortalState>(() => structuredClone(SEED_STATE));
  const [hydrated, setHydrated] = useState(false);

  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [libraryPreset, setLibraryPreset] = useState<LibraryPreset>({
    classLevel: 'Class 10',
    subject: 'All',
    chapterId: null,
    key: 0,
  });

  const [toast, setToast] = useState<ToastState | null>(null);

  // Load persisted state from IndexedDB on mount
  useEffect(() => {
    let active = true;
    void loadPortalState().then((loaded) => {
      if (!active) return;
      setState(loaded);
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist changes back to IndexedDB after hydration
  useEffect(() => {
    if (!hydrated) return;
    void savePortalState(state);
  }, [state, hydrated]);

  const notify = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleRoleSwitch = (nextRole: UserRole) => {
    setRole(nextRole);
    setRoute(DEFAULT_ROUTE_FOR_ROLE[nextRole]);
    setActiveDocId(null);
    setMobileMenuOpen(false);
    notify(`Switched to ${nextRole.charAt(0).toUpperCase() + nextRole.slice(1)} demo view.`);
  };

  const handleOpenLibrary = (filters?: {
    classLevel?: ClassLevel | 'All';
    subject?: SubjectName | 'All';
    chapterId?: string;
  }) => {
    setLibraryPreset((prev) => ({
      classLevel: filters?.classLevel ?? 'Class 10',
      subject: filters?.subject ?? 'All',
      chapterId: filters?.chapterId ?? null,
      key: prev.key + 1,
    }));
    setRoute('library');
    setMobileMenuOpen(false);
  };

  const handleOpenDocument = (doc: StudyDocument) => {
    setPreviousRoute(route === 'reader' ? 'library' : route);
    setActiveDocId(doc.id);
    setRoute('reader');
    setMobileMenuOpen(false);

    // Record recent access when readable
    if (!(role === 'student' && doc.visibility === 'restricted')) {
      setState((prev) => {
        const filtered = prev.recentAccess.filter((r) => r.documentId !== doc.id);
        return {
          ...prev,
          recentAccess: [
            {
              documentId: doc.id,
              chapterId: doc.chapterId,
              accessedAt: new Date().toISOString(),
              lastPage: 1,
            },
            ...filtered,
          ].slice(0, 8),
        };
      });
    }
  };

  const handlePageChanged = useCallback((docId: string, page: number) => {
    setState((prev) => {
      const idx = prev.recentAccess.findIndex((r) => r.documentId === docId);
      if (idx === -1 || prev.recentAccess[idx].lastPage === page) return prev;
      const updated = prev.recentAccess.slice();
      updated[idx] = { ...updated[idx], lastPage: page };
      return { ...prev, recentAccess: updated };
    });
  }, []);

  const handleToggleComplete = (docId: string) => {
    setState((prev) => {
      const exists = prev.completedDocIds.includes(docId);
      return {
        ...prev,
        completedDocIds: exists
          ? prev.completedDocIds.filter((id) => id !== docId)
          : [...prev.completedDocIds, docId],
      };
    });
  };

  const handleUploadDocument = async (
    doc: StudyDocument,
    file: File,
    newChapter?: Chapter
  ) => {
    await savePdfBlob(doc.id, file);
    setState((prev) => ({
      ...prev,
      chapters: newChapter ? [...prev.chapters, newChapter] : prev.chapters,
      documents: [doc, ...prev.documents],
    }));
  };

  const handleUpdateDocument = async (doc: StudyDocument) => {
    setState((prev) => ({
      ...prev,
      documents: prev.documents.map((d) => (d.id === doc.id ? doc : d)),
    }));
  };

  const handleDeleteDocument = async (docId: string) => {
    const target = state.documents.find((d) => d.id === docId);
    if (target?.source === 'uploaded') {
      await deletePdfBlob(docId);
    }
    setState((prev) => ({
      ...prev,
      documents: prev.documents.filter((d) => d.id !== docId),
      recentAccess: prev.recentAccess.filter((r) => r.documentId !== docId),
      completedDocIds: prev.completedDocIds.filter((id) => id !== docId),
    }));
  };

  const handleCreateChapter = async (chapter: Chapter) => {
    setState((prev) => ({
      ...prev,
      chapters: [...prev.chapters, chapter],
    }));
  };

  const handleSubmitBooking = async (booking: DemoBookingRecord) => {
    setState((prev) => ({
      ...prev,
      bookings: [booking, ...prev.bookings],
    }));
    notify('Free demo booking saved locally in this prototype.');
  };

  const handleDeleteBooking = async (bookingId: string) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.filter((b) => b.id !== bookingId),
    }));
    notify('Removed local demo booking entry.');
  };

  const handleResetDemoData = async () => {
    const fresh = await resetAllDemoData();
    setState(fresh);
    setActiveDocId(null);
  };

  const activeDoc = activeDocId ? state.documents.find((d) => d.id === activeDocId) : undefined;
  const activeChapter = activeDoc
    ? state.chapters.find((c) => c.id === activeDoc.chapterId)
    : undefined;

  // Navigation items scoped cleanly to the active role
  const navItems: Array<{
    id: AppRoute;
    label: string;
    icon: typeof LayoutDashboard;
    onClick: () => void;
  }> =
    role === 'student'
      ? [
          {
            id: 'student-dashboard',
            label: 'Dashboard',
            icon: LayoutDashboard,
            onClick: () => {
              setRoute('student-dashboard');
              setMobileMenuOpen(false);
            },
          },
          {
            id: 'library',
            label: 'Subject Library',
            icon: BookOpen,
            onClick: () => handleOpenLibrary(),
          },
          {
            id: 'demo-booking',
            label: 'Free Demo',
            icon: CalendarDays,
            onClick: () => {
              setRoute('demo-booking');
              setMobileMenuOpen(false);
            },
          },
        ]
      : role === 'admin'
        ? [
            {
              id: 'admin-documents',
              label: 'Documents',
              icon: FileText,
              onClick: () => {
                setRoute('admin-documents');
                setMobileMenuOpen(false);
              },
            },
            {
              id: 'admin-chapters',
              label: 'Chapters',
              icon: FolderKanban,
              onClick: () => {
                setRoute('admin-chapters');
                setMobileMenuOpen(false);
              },
            },
            {
              id: 'admin-bookings',
              label: `Bookings (${state.bookings.length})`,
              icon: CalendarDays,
              onClick: () => {
                setRoute('admin-bookings');
                setMobileMenuOpen(false);
              },
            },
            {
              id: 'library',
              label: 'Preview Library',
              icon: BookOpen,
              onClick: () => handleOpenLibrary(),
            },
          ]
        : [
            {
              id: 'parent-overview',
              label: 'Progress Overview',
              icon: LayoutDashboard,
              onClick: () => {
                setRoute('parent-overview');
                setMobileMenuOpen(false);
              },
            },
            {
              id: 'parent-report',
              label: 'Weekly Report',
              icon: FileText,
              onClick: () => {
                setRoute('parent-report');
                setMobileMenuOpen(false);
              },
            },
            {
              id: 'demo-booking',
              label: 'Free Demo',
              icon: CalendarDays,
              onClick: () => {
                setRoute('demo-booking');
                setMobileMenuOpen(false);
              },
            },
          ];

  const routeLabel: Record<AppRoute, string> = {
    'student-dashboard': 'Student Dashboard',
    library: 'Subject Library',
    reader: activeDoc?.title ?? 'PDF Reader',
    'admin-documents': 'Admin Documents',
    'admin-chapters': 'Admin Chapters',
    'admin-bookings': 'Demo Bookings',
    'parent-overview': 'Parent Progress',
    'parent-report': 'Weekly Report',
    'demo-booking': 'Free Demo Booking',
  };

  const activeProfile = DEMO_PROFILES[role];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#0B1B34] text-slate-200">
      {/* Brand Header */}
      <div className="px-5 h-16 flex items-center justify-between border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => {
            setRoute(DEFAULT_ROUTE_FOR_ROLE[role]);
            setMobileMenuOpen(false);
          }}
          className="cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 rounded-md"
        >
          <BrandMark variant="dark" />
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 px-3 py-5 overflow-y-auto space-y-6">
        <nav aria-label="Primary navigation" className="space-y-1">
          <p className="px-3 mb-2 text-[11px] font-medium text-slate-400">
            {role === 'student'
              ? 'Student Workspace'
              : role === 'admin'
                ? 'Admin Console'
                : 'Parent Portal'}
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              route === item.id || (item.id === 'library' && route === 'reader' && previousRoute === 'library');
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#183056] text-white'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#F16A45]' : 'text-slate-400'}`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Demo Role Switcher */}
        <div className="pt-5 border-t border-white/10 space-y-2">
          <p className="px-3 text-[11px] font-medium text-slate-400">
            Switch Demo Mode
          </p>
          <div className="space-y-1">
            {(
              [
                { id: 'student', label: 'Student View', icon: UserCheck },
                { id: 'admin', label: 'Admin View', icon: ShieldCheck },
                { id: 'parent', label: 'Parent View', icon: Users },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const selected = role === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleRoleSwitch(opt.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'bg-[#E84D24] text-white'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    {opt.label}
                  </span>
                  {selected && <span className="text-[11px] opacity-90">Active</span>}
                </button>
              );
            })}
          </div>
          <p className="px-3 pt-1 text-[11px] text-slate-400 leading-relaxed">
            Demo navigation only — no real authentication or personal accounts are collected.
          </p>
        </div>
      </div>

      {/* Footer Profile */}
      <div className="p-4 border-t border-white/10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#1B365D] flex items-center justify-center text-xs font-semibold text-white shrink-0">
            {activeProfile.initials}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">{activeProfile.name}</p>
            <p className="text-[11px] text-slate-400 truncate">{activeProfile.subtitle}</p>
          </div>
        </div>
        <p className="mt-3 text-[11px] text-slate-400 truncate">
          Contact: {MENTOR_X_BRAND.contactPhone}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F6FA] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-[#0B1B34]/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Bar (Clean single row, crisp actions) */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 whitespace-nowrap hidden sm:inline">
                {role === 'student' ? 'Student' : role === 'admin' ? 'Admin' : 'Parent'}
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#0B1B34] truncate">
                {routeLabel[route]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {role === 'admin' ? (
              <button
                type="button"
                onClick={() => setRoute('admin-documents')}
                className="px-3.5 py-2 rounded-lg bg-[#0B1B34] hover:bg-[#112647] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Manage Documents
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setRoute('demo-booking');
                  setMobileMenuOpen(false);
                }}
                className="px-3.5 py-2 rounded-lg bg-[#E84D24] hover:bg-[#D13E18] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Book Free Demo
              </button>
            )}
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-[1320px] w-full mx-auto">
          {route === 'student-dashboard' && (
            <StudentDashboard
              chapters={state.chapters}
              documents={state.documents}
              recentAccess={state.recentAccess}
              completedDocIds={state.completedDocIds}
              activities={state.activities}
              onOpenLibrary={(filters) =>
                handleOpenLibrary({
                  classLevel: filters?.classLevel ?? 'Class 10',
                  subject: filters?.subject ?? 'All',
                  chapterId: filters?.chapterId,
                })
              }
              onOpenDocument={handleOpenDocument}
              onOpenBooking={() => setRoute('demo-booking')}
            />
          )}

          {route === 'library' && (
            <SubjectLibrary
              key={libraryPreset.key}
              role={role}
              chapters={state.chapters}
              documents={state.documents}
              completedDocIds={state.completedDocIds}
              initialClass={libraryPreset.classLevel}
              initialSubject={libraryPreset.subject}
              initialChapterId={libraryPreset.chapterId}
              onOpenDocument={handleOpenDocument}
              onToggleComplete={handleToggleComplete}
              onSwitchToAdmin={
                role === 'admin' ? () => setRoute('admin-documents') : undefined
              }
            />
          )}

          {route === 'reader' && activeDoc && (
            <PdfReader
              document={activeDoc}
              chapter={activeChapter}
              role={role}
              isCompleted={state.completedDocIds.includes(activeDoc.id)}
              onBack={() => setRoute(previousRoute)}
              onToggleComplete={handleToggleComplete}
              onPageChanged={handlePageChanged}
            />
          )}

          {(route === 'admin-documents' ||
            route === 'admin-chapters' ||
            route === 'admin-bookings') && (
            <AdminDashboard
              activeTab={route}
              chapters={state.chapters}
              documents={state.documents}
              bookings={state.bookings}
              onTabChange={(tab) => setRoute(tab)}
              onUploadDocument={handleUploadDocument}
              onUpdateDocument={handleUpdateDocument}
              onDeleteDocument={handleDeleteDocument}
              onCreateChapter={handleCreateChapter}
              onDeleteBooking={handleDeleteBooking}
              onPreviewDocument={handleOpenDocument}
              onResetDemoData={handleResetDemoData}
              onNotify={notify}
            />
          )}

          {(route === 'parent-overview' || route === 'parent-report') && (
            <ParentDashboard
              mode={route}
              chapters={state.chapters}
              activities={state.activities}
              mentorFeedback={state.mentorFeedback}
              weeklyReports={state.weeklyReports}
              onSwitchMode={(m) => setRoute(m)}
              onOpenBooking={() => setRoute('demo-booking')}
            />
          )}

          {route === 'demo-booking' && (
            <DemoBooking
              onSubmitBooking={handleSubmitBooking}
              onReturnHome={() => setRoute(DEFAULT_ROUTE_FOR_ROLE[role])}
            />
          )}
        </main>

        {/* Quiet Footer */}
        <footer className="px-4 sm:px-6 lg:px-8 py-5 border-t border-slate-200/80 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-2 max-w-[1320px] w-full mx-auto no-print">
          <p>
            Mentor X Interactive Prototype · Demonstration data only (stored locally in your
            browser)
          </p>
          <p>
            {MENTOR_X_BRAND.classRange} · {MENTOR_X_BRAND.subjects} · {MENTOR_X_BRAND.contactPhone}
          </p>
        </footer>
      </div>

      {/* Transient Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-xl shadow-lg border flex items-center gap-2.5 text-sm no-print ${
            toast.tone === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-[#0B1B34] border-[#1B365D] text-white'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#F16A45] shrink-0" />
          )}
          <span className="leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 opacity-70 hover:opacity-100 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
