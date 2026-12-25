import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Eye,
  FileText,
  Lock,
  Search,
  X,
} from 'lucide-react';
import { CLASS_LEVELS, DOC_TYPES, SUBJECTS } from '../data/seedData';
import { formatFileSize, formatShortDate, getVisibilityMeta } from '../lib/format';
import type {
  Chapter,
  ClassLevel,
  DocType,
  StudyDocument,
  SubjectName,
  UserRole,
} from '../types/portal';

interface SubjectLibraryProps {
  role: UserRole;
  chapters: Chapter[];
  documents: StudyDocument[];
  completedDocIds: string[];
  initialClass?: ClassLevel | 'All';
  initialSubject?: SubjectName | 'All';
  initialChapterId?: string | null;
  onOpenDocument: (doc: StudyDocument) => void;
  onToggleComplete: (docId: string) => void;
  onSwitchToAdmin?: () => void;
}

export function SubjectLibrary({
  role,
  chapters,
  documents,
  completedDocIds,
  initialClass = 'Class 10',
  initialSubject = 'All',
  initialChapterId = null,
  onOpenDocument,
  onToggleComplete,
  onSwitchToAdmin,
}: SubjectLibraryProps) {
  const [selectedClass, setSelectedClass] = useState<ClassLevel | 'All'>(initialClass);
  const [selectedSubject, setSelectedSubject] = useState<SubjectName | 'All'>(initialSubject);
  const [selectedType, setSelectedType] = useState<DocType | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedChapterIds, setExpandedChapterIds] = useState<Set<string>>(() => {
    if (initialChapterId) return new Set([initialChapterId]);
    return new Set(chapters.filter((c) => c.classLevel === 'Class 10').map((c) => c.id));
  });

  const isAdmin = role === 'admin';

  // Documents visible to the active role (Drafts stay strictly hidden from Students)
  const roleDocuments = useMemo(() => {
    if (isAdmin) return documents;
    return documents.filter((doc) => doc.visibility !== 'draft');
  }, [documents, isAdmin]);

  // Filtered chapters and documents
  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return chapters
      .filter((ch) => {
        if (selectedClass !== 'All' && ch.classLevel !== selectedClass) return false;
        if (selectedSubject !== 'All' && ch.subject !== selectedSubject) return false;
        return true;
      })
      .map((ch) => {
        const docs = roleDocuments.filter((d) => {
          if (d.chapterId !== ch.id) return false;
          if (selectedType !== 'All' && d.docType !== selectedType) return false;
          if (!q) return true;
          return (
            d.title.toLowerCase().includes(q) ||
            d.description.toLowerCase().includes(q) ||
            d.docType.toLowerCase().includes(q) ||
            ch.title.toLowerCase().includes(q) ||
            ch.subject.toLowerCase().includes(q)
          );
        });

        const chapterMatchesQuery =
          !q ||
          ch.title.toLowerCase().includes(q) ||
          ch.summary.toLowerCase().includes(q) ||
          ch.subject.toLowerCase().includes(q);

        return {
          chapter: ch,
          documents: docs,
          visible: q ? docs.length > 0 || chapterMatchesQuery : true,
        };
      })
      .filter((group) => group.visible)
      .sort((a, b) => {
        if (a.chapter.classLevel !== b.chapter.classLevel) {
          return b.chapter.classLevel.localeCompare(a.chapter.classLevel);
        }
        if (a.chapter.subject !== b.chapter.subject) {
          return a.chapter.subject.localeCompare(b.chapter.subject);
        }
        return a.chapter.number - b.chapter.number;
      });
  }, [chapters, roleDocuments, selectedClass, selectedSubject, selectedType, searchQuery]);

  const totalMatchingDocs = filteredGroups.reduce((acc, g) => acc + g.documents.length, 0);

  const toggleChapter = (id: string) => {
    setExpandedChapterIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const resetFilters = () => {
    setSelectedClass('All');
    setSelectedSubject('All');
    setSelectedType('All');
    setSearchQuery('');
  };

  const expandAll = () => {
    setExpandedChapterIds(new Set(filteredGroups.map((g) => g.chapter.id)));
  };

  const collapseAll = () => {
    setExpandedChapterIds(new Set());
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Hierarchy: Class / Subject / Chapter / Document
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-[-0.02em] text-[#0B1B34]">
            Subject &amp; Chapter Library
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isAdmin
              ? 'Previewing all documents including internal Drafts and Restricted mentor sets.'
              : 'Showing Published study notes and demo Restricted access states. Draft items are hidden from students.'}
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500 shrink-0">
          <span className="font-mono tabular-nums text-[#0B1B34] font-medium">
            {filteredGroups.length} chapters
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-[#0B1B34] font-medium">
            {totalMatchingDocs} documents
          </span>
          {isAdmin && onSwitchToAdmin && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onSwitchToAdmin}
                className="text-[#E84D24] hover:text-[#D13E18] font-medium cursor-pointer"
              >
                Manage Uploads
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chapters, note titles, or topics (e.g., Electricity, Polynomials)..."
              className="w-full h-10 pl-10 pr-9 rounded-lg border border-slate-200 bg-[#F8FAFC] focus:bg-white text-sm text-[#0B1B34] placeholder:text-slate-400 focus:border-[#0B1B34] focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Class Select */}
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value as ClassLevel | 'All')}
            aria-label="Filter by class"
            className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-[#0B1B34] font-medium focus:border-[#0B1B34] focus:outline-none cursor-pointer"
          >
            <option value="All">All Classes (5–10)</option>
            {CLASS_LEVELS.slice()
              .reverse()
              .map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                  {cls === 'Class 10' ? ' (Primary Demo)' : ' (Sample Structure)'}
                </option>
              ))}
          </select>

          {/* Document Type Select */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value as DocType | 'All')}
            aria-label="Filter by document type"
            className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-[#0B1B34] font-medium focus:border-[#0B1B34] focus:outline-none cursor-pointer"
          >
            <option value="All">All Document Types</option>
            {DOC_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {/* Interactive Subject Segmented Control */}
          <div className="inline-flex items-center p-1 bg-[#F4F6FA] rounded-lg border border-slate-200/70">
            {(['All', ...SUBJECTS] as const).map((subj) => {
              const active = selectedSubject === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSelectedSubject(subj)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#0B1B34] shadow-sm'
                      : 'text-slate-600 hover:text-[#0B1B34]'
                  }`}
                >
                  {subj === 'All' ? 'All Subjects' : subj}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-4 text-xs">
            <button
              type="button"
              onClick={expandAll}
              className="text-slate-600 hover:text-[#0B1B34] font-medium cursor-pointer"
            >
              Expand all
            </button>
            <button
              type="button"
              onClick={collapseAll}
              className="text-slate-600 hover:text-[#0B1B34] font-medium cursor-pointer"
            >
              Collapse all
            </button>
            {(selectedClass !== 'All' ||
              selectedSubject !== 'All' ||
              selectedType !== 'All' ||
              searchQuery) && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[#E84D24] hover:text-[#D13E18] font-medium cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Chapter Accuracy Notice for Classes 5-9 */}
      {selectedClass !== 'Class 10' && (
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 text-xs text-slate-600 leading-relaxed">
          Mentor X’s business profile highlights mentoring for Classes 5–10 and existing Class 10
          CBSE short notes. Classes 5–9 slots shown here are illustrative structure placeholders to
          demonstrate scalable document organization — not claims of current course catalog coverage.
        </div>
      )}

      {/* Chapter List */}
      {filteredGroups.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl py-14 px-6 text-center space-y-3">
          <p className="text-base font-semibold text-[#0B1B34]">No matching chapters or notes</p>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            No documents matched your current filter combination. Clear your filters to view the
            available library structure.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center px-4 py-2 rounded-lg bg-[#0B1B34] hover:bg-[#112647] text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Show All Chapters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredGroups.map(({ chapter, documents: chDocs }) => {
            const isExpanded = expandedChapterIds.has(chapter.id) || Boolean(searchQuery.trim());
            return (
              <section
                key={chapter.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleChapter(chapter.id)}
                  className="w-full px-6 py-4 flex items-start sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors text-left cursor-pointer"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="mt-1 text-slate-400 shrink-0">
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-500">
                        {chapter.classLevel} · {chapter.subject} · Chapter{' '}
                        <span className="font-mono tabular-nums">{chapter.number}</span>
                      </p>
                      <h2 className="mt-0.5 text-base font-semibold text-[#0B1B34]">
                        {chapter.title}
                      </h2>
                      <p className="mt-1 text-xs text-slate-500 line-clamp-1">{chapter.summary}</p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right hidden sm:flex items-center gap-5">
                    <div>
                      <p className="text-xs font-mono font-medium text-[#0B1B34] tabular-nums">
                        {chDocs.length} {chDocs.length === 1 ? 'document' : 'documents'}
                      </p>
                      <p className="text-xs text-slate-400 tabular-nums">
                        ~{chapter.estimatedMinutes} min study
                      </p>
                    </div>
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-100">
                    {chDocs.length === 0 ? (
                      <div className="px-6 py-6 text-sm text-slate-500 flex items-center justify-between">
                        <span>No documents uploaded for this chapter under the selected filter.</span>
                        {isAdmin && onSwitchToAdmin && (
                          <button
                            type="button"
                            onClick={onSwitchToAdmin}
                            className="text-xs font-medium text-[#E84D24] hover:text-[#D13E18] cursor-pointer"
                          >
                            Upload PDF
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-slate-100 bg-[#F8FAFC] text-xs font-medium text-slate-500">
                              <th className="py-2.5 pl-12 pr-4">Document Title</th>
                              <th className="py-2.5 px-4 hidden md:table-cell">Type</th>
                              <th className="py-2.5 px-4 hidden lg:table-cell">Updated</th>
                              <th className="py-2.5 px-4">Access Status</th>
                              <th className="py-2.5 pl-4 pr-6 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {chDocs.map((doc) => {
                              const meta = getVisibilityMeta(doc.visibility);
                              const isRestrictedForStudent =
                                !isAdmin && doc.visibility === 'restricted';
                              const isCompleted = completedDocIds.includes(doc.id);

                              return (
                                <tr
                                  key={doc.id}
                                  className="hover:bg-slate-50/80 transition-colors"
                                >
                                  <td className="py-3.5 pl-12 pr-4 min-w-[220px]">
                                    <div className="flex items-start gap-2.5">
                                      {isRestrictedForStudent ? (
                                        <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                                      ) : (
                                        <FileText className="w-4 h-4 text-[#0B1B34] shrink-0 mt-0.5" />
                                      )}
                                      <div className="min-w-0">
                                        <button
                                          type="button"
                                          onClick={() => onOpenDocument(doc)}
                                          className="text-sm font-semibold text-[#0B1B34] hover:text-[#E84D24] text-left transition-colors cursor-pointer"
                                        >
                                          {doc.title}
                                        </button>
                                        <p className="mt-0.5 text-xs text-slate-500">
                                          <span className="font-mono tabular-nums">
                                            {doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'}
                                          </span>
                                          {' · '}
                                          <span className="font-mono tabular-nums">
                                            {formatFileSize(doc.fileSizeBytes)}
                                          </span>
                                          {doc.source === 'uploaded' && ' · Uploaded locally'}
                                        </p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 text-xs text-slate-600 hidden md:table-cell whitespace-nowrap">
                                    {doc.docType}
                                  </td>
                                  <td className="py-3.5 px-4 text-xs text-slate-500 font-mono tabular-nums hidden lg:table-cell whitespace-nowrap">
                                    {formatShortDate(doc.updatedAt)}
                                  </td>
                                  <td className="py-3.5 px-4 whitespace-nowrap">
                                    <span className={`text-xs font-medium ${meta.textClass}`}>
                                      {isRestrictedForStudent ? 'Restricted (Demo Lock)' : meta.label}
                                    </span>
                                  </td>
                                  <td className="py-3.5 pl-4 pr-6 text-right whitespace-nowrap">
                                    <div className="inline-flex items-center gap-2">
                                      {!isAdmin && !isRestrictedForStudent && (
                                        <button
                                          type="button"
                                          onClick={() => onToggleComplete(doc.id)}
                                          title={
                                            isCompleted
                                              ? 'Mark as unread'
                                              : 'Mark document as reviewed'
                                          }
                                          className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                                            isCompleted
                                              ? 'text-emerald-700 hover:bg-emerald-50'
                                              : 'text-slate-400 hover:text-[#0B1B34] hover:bg-slate-100'
                                          }`}
                                          aria-label={
                                            isCompleted
                                              ? `Mark ${doc.title} incomplete`
                                              : `Mark ${doc.title} completed`
                                          }
                                        >
                                          <CheckCircle2 className="w-4 h-4" />
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => onOpenDocument(doc)}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                          isRestrictedForStudent
                                            ? 'border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                            : 'bg-[#0B1B34] hover:bg-[#112647] text-white'
                                        }`}
                                      >
                                        {isRestrictedForStudent ? (
                                          <>
                                            <Lock className="w-3.5 h-3.5" />
                                            Access Info
                                          </>
                                        ) : (
                                          <>
                                            <Eye className="w-3.5 h-3.5" />
                                            Open Reader
                                          </>
                                        )}
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
