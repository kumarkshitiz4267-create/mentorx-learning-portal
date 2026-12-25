import { useMemo, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Eye,
  FileText,
  FileUp,
  FolderPlus,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { CLASS_LEVELS, DOC_TYPES, SUBJECTS } from '../data/seedData';
import {
  formatFileSize,
  formatShortDate,
  generateId,
  getTodayIso,
  getVisibilityMeta,
} from '../lib/format';
import type {
  Chapter,
  ClassLevel,
  DemoBooking,
  DocType,
  DocVisibility,
  StudyDocument,
  SubjectName,
} from '../types/portal';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

interface AdminDashboardProps {
  activeTab: 'admin-documents' | 'admin-chapters' | 'admin-bookings';
  chapters: Chapter[];
  documents: StudyDocument[];
  bookings: DemoBooking[];
  onTabChange: (tab: 'admin-documents' | 'admin-chapters' | 'admin-bookings') => void;
  onUploadDocument: (doc: StudyDocument, file: File, newChapter?: Chapter) => Promise<void>;
  onUpdateDocument: (doc: StudyDocument) => Promise<void>;
  onDeleteDocument: (docId: string) => Promise<void>;
  onCreateChapter: (chapter: Chapter) => Promise<void>;
  onDeleteBooking: (bookingId: string) => Promise<void>;
  onPreviewDocument: (doc: StudyDocument) => void;
  onResetDemoData: () => Promise<void>;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

const MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB demo IndexedDB limit

export function AdminDashboard({
  activeTab,
  chapters,
  documents,
  bookings,
  onTabChange,
  onUploadDocument,
  onUpdateDocument,
  onDeleteDocument,
  onCreateChapter,
  onDeleteBooking,
  onPreviewDocument,
  onResetDemoData,
  onNotify,
}: AdminDashboardProps) {
  // Search & filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterClass, setFilterClass] = useState<ClassLevel | 'All'>('All');
  const [filterSubject, setFilterSubject] = useState<SubjectName | 'All'>('All');
  const [filterVisibility, setFilterVisibility] = useState<DocVisibility | 'All'>('All');

  // Upload modal state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadClass, setUploadClass] = useState<ClassLevel>('Class 10');
  const [uploadSubject, setUploadSubject] = useState<SubjectName>('Mathematics');
  const [uploadChapterId, setUploadChapterId] = useState<string>('');
  const [createInlineChapter, setCreateInlineChapter] = useState(false);
  const [inlineChapterTitle, setInlineChapterTitle] = useState('');
  const [uploadType, setUploadType] = useState<DocType>('Handwritten Short Notes');
  const [uploadDescription, setUploadDescription] = useState('');
  const [uploadVisibility, setUploadVisibility] = useState<DocVisibility>('published');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Edit modal state
  const [editingDoc, setEditingDoc] = useState<StudyDocument | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editClass, setEditClass] = useState<ClassLevel>('Class 10');
  const [editSubject, setEditSubject] = useState<SubjectName>('Mathematics');
  const [editChapterId, setEditChapterId] = useState('');
  const [editType, setEditType] = useState<DocType>('Handwritten Short Notes');
  const [editDescription, setEditDescription] = useState('');
  const [editVisibility, setEditVisibility] = useState<DocVisibility>('published');
  const [editError, setEditError] = useState<string | null>(null);

  // Delete & Reset confirmations
  const [deletingDoc, setDeletingDoc] = useState<StudyDocument | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Chapter form state
  const [newChClass, setNewChClass] = useState<ClassLevel>('Class 10');
  const [newChSubject, setNewChSubject] = useState<SubjectName>('Mathematics');
  const [newChTitle, setNewChTitle] = useState('');
  const [newChSummary, setNewChSummary] = useState('');
  const [newChError, setNewChError] = useState<string | null>(null);

  const publishedCount = documents.filter((d) => d.visibility === 'published').length;
  const restrictedCount = documents.filter((d) => d.visibility === 'restricted').length;
  const draftCount = documents.filter((d) => d.visibility === 'draft').length;

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents
      .filter((doc) => {
        if (filterClass !== 'All' && doc.classLevel !== filterClass) return false;
        if (filterSubject !== 'All' && doc.subject !== filterSubject) return false;
        if (filterVisibility !== 'All' && doc.visibility !== filterVisibility) return false;
        if (!q) return true;
        const ch = chapters.find((c) => c.id === doc.chapterId);
        return (
          doc.title.toLowerCase().includes(q) ||
          doc.description.toLowerCase().includes(q) ||
          doc.fileName.toLowerCase().includes(q) ||
          (ch?.title.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [documents, chapters, searchQuery, filterClass, filterSubject, filterVisibility]);

  const chaptersForUpload = useMemo(
    () =>
      chapters
        .filter((c) => c.classLevel === uploadClass && c.subject === uploadSubject)
        .sort((a, b) => a.number - b.number),
    [chapters, uploadClass, uploadSubject]
  );

  const chaptersForEdit = useMemo(
    () =>
      chapters
        .filter((c) => c.classLevel === editClass && c.subject === editSubject)
        .sort((a, b) => a.number - b.number),
    [chapters, editClass, editSubject]
  );

  const openUploadModal = () => {
    const defaultChapters = chapters.filter(
      (c) => c.classLevel === 'Class 10' && c.subject === 'Mathematics'
    );
    setUploadTitle('');
    setUploadClass('Class 10');
    setUploadSubject('Mathematics');
    setUploadChapterId(defaultChapters[0]?.id ?? '');
    setCreateInlineChapter(defaultChapters.length === 0);
    setInlineChapterTitle('');
    setUploadType('Handwritten Short Notes');
    setUploadDescription('');
    setUploadVisibility('published');
    setUploadFile(null);
    setUploadError(null);
    setShowUploadModal(true);
  };

  const handleFileSelect = (file: File | null) => {
    setUploadError(null);
    if (!file) {
      setUploadFile(null);
      return;
    }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setUploadError('Please select a valid PDF file (.pdf). Other file formats are not supported.');
      setUploadFile(null);
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setUploadError('File exceeds the 15 MB browser storage demo limit. Please choose a smaller PDF.');
      setUploadFile(null);
      return;
    }
    setUploadFile(file);
    if (!uploadTitle.trim()) {
      setUploadTitle(file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim());
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);

    if (!uploadTitle.trim()) {
      setUploadError('Please enter a document title.');
      return;
    }
    if (!uploadFile) {
      setUploadError('Please attach a PDF file to upload.');
      return;
    }

    let targetChapterId = uploadChapterId;
    let newChapter: Chapter | undefined;

    if (createInlineChapter || !targetChapterId) {
      if (!inlineChapterTitle.trim()) {
        setUploadError('Please select an existing chapter or enter a new chapter title.');
        return;
      }
      const existingInGroup = chapters.filter(
        (c) => c.classLevel === uploadClass && c.subject === uploadSubject
      );
      newChapter = {
        id: generateId('ch'),
        classLevel: uploadClass,
        subject: uploadSubject,
        number: existingInGroup.length + 1,
        title: inlineChapterTitle.trim(),
        summary: `Custom demo chapter created while uploading "${uploadTitle.trim()}".`,
        estimatedMinutes: 30,
        progressPercent: 0,
      };
      targetChapterId = newChapter.id;
    }

    setIsUploading(true);
    try {
      // Detect real page count using pdfjs-dist
      let pageCount = 1;
      try {
        const buffer = await uploadFile.arrayBuffer();
        const task = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
        const pdf = await task.promise;
        pageCount = pdf.numPages;
        await task.destroy();
      } catch {
        // Proceed with fallback pageCount if metadata check fails
      }

      const newDoc: StudyDocument = {
        id: generateId('doc'),
        title: uploadTitle.trim(),
        classLevel: uploadClass,
        subject: uploadSubject,
        chapterId: targetChapterId,
        docType: uploadType,
        description:
          uploadDescription.trim() ||
          `${uploadClass} ${uploadSubject} study material uploaded in Admin demo mode.`,
        visibility: uploadVisibility,
        source: 'uploaded',
        fileName: uploadFile.name,
        fileSizeBytes: uploadFile.size,
        pageCount,
        updatedAt: getTodayIso(),
        authorLabel: 'Uploaded in Demo Admin',
      };

      await onUploadDocument(newDoc, uploadFile, newChapter);
      setShowUploadModal(false);
      onNotify(`"${newDoc.title}" uploaded locally and saved to the library.`);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Upload failed while saving to local browser storage.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const openEditModal = (doc: StudyDocument) => {
    setEditingDoc(doc);
    setEditTitle(doc.title);
    setEditClass(doc.classLevel);
    setEditSubject(doc.subject);
    setEditChapterId(doc.chapterId);
    setEditType(doc.docType);
    setEditDescription(doc.description);
    setEditVisibility(doc.visibility);
    setEditError(null);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDoc) return;
    if (!editTitle.trim()) {
      setEditError('Document title cannot be empty.');
      return;
    }
    const matchingChapter = chaptersForEdit.find((c) => c.id === editChapterId);
    if (!matchingChapter) {
      setEditError('Please choose a chapter that belongs to the selected class and subject.');
      return;
    }

    const updated: StudyDocument = {
      ...editingDoc,
      title: editTitle.trim(),
      classLevel: editClass,
      subject: editSubject,
      chapterId: editChapterId,
      docType: editType,
      description: editDescription.trim(),
      visibility: editVisibility,
      updatedAt: getTodayIso(),
    };

    await onUpdateDocument(updated);
    setEditingDoc(null);
    onNotify(`Updated "${updated.title}". Changes are live in the Student Library.`);
  };

  const handleQuickVisibilityToggle = async (doc: StudyDocument, next: DocVisibility) => {
    if (doc.visibility === next) return;
    await onUpdateDocument({ ...doc, visibility: next, updatedAt: getTodayIso() });
    onNotify(`Set "${doc.title}" to ${getVisibilityMeta(next).label}.`);
  };

  const handleConfirmDelete = async () => {
    if (!deletingDoc) return;
    const title = deletingDoc.title;
    await onDeleteDocument(deletingDoc.id);
    setDeletingDoc(null);
    onNotify(`Deleted "${title}" from the demo library.`);
  };

  const handleCreateChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewChError(null);
    if (!newChTitle.trim()) {
      setNewChError('Please enter a chapter title.');
      return;
    }
    const count = chapters.filter(
      (c) => c.classLevel === newChClass && c.subject === newChSubject
    ).length;

    const chapter: Chapter = {
      id: generateId('ch'),
      classLevel: newChClass,
      subject: newChSubject,
      number: count + 1,
      title: newChTitle.trim(),
      summary:
        newChSummary.trim() ||
        `Added in Admin demo mode for ${newChClass} ${newChSubject}.`,
      estimatedMinutes: 35,
      progressPercent: 0,
    };

    await onCreateChapter(chapter);
    setNewChTitle('');
    setNewChSummary('');
    onNotify(`Added chapter "${chapter.title}" to ${newChClass} ${newChSubject}.`);
  };

  const handleConfirmReset = async () => {
    await onResetDemoData();
    setShowResetConfirm(false);
    onNotify('Demo library and local bookings restored to initial sample state.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Demo Admin Workspace · Local IndexedDB Persistence
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-[-0.02em] text-[#0B1B34]">
            Document Management Console
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Upload PDFs, organize chapters, and control visibility. Changes reflect immediately in
            the Student Library.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo
          </button>
          <button
            type="button"
            onClick={openUploadModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E84D24] hover:bg-[#D13E18] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileUp className="w-4 h-4" />
            Upload PDF
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 font-medium">Total Documents</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0B1B34]">
            {documents.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 font-medium">Published</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {publishedCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 font-medium">Restricted</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-amber-700">
            {restrictedCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 font-medium">Drafts</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-600">
            {draftCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 col-span-2 lg:col-span-1">
          <p className="text-xs text-slate-500 font-medium">Local Bookings</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0B1B34]">
            {bookings.length}
          </p>
        </div>
      </div>

      {/* Honest Storage Notice */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-3 text-xs text-slate-600 leading-relaxed">
        <strong>Prototype storage notice:</strong> Uploaded PDF files and edits are stored locally
        inside your browser’s IndexedDB for demonstration only. This is not a secure production
        database — real multi-user document management requires authenticated backend APIs and
        private cloud object storage.
      </div>

      {/* Section Tabs */}
      <div className="inline-flex items-center p-1 bg-white border border-slate-200 rounded-lg">
        <button
          type="button"
          onClick={() => onTabChange('admin-documents')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'admin-documents'
              ? 'bg-[#0B1B34] text-white'
              : 'text-slate-600 hover:text-[#0B1B34]'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          Documents ({documents.length})
        </button>
        <button
          type="button"
          onClick={() => onTabChange('admin-chapters')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'admin-chapters'
              ? 'bg-[#0B1B34] text-white'
              : 'text-slate-600 hover:text-[#0B1B34]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          Chapters ({chapters.length})
        </button>
        <button
          type="button"
          onClick={() => onTabChange('admin-bookings')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'admin-bookings'
              ? 'bg-[#0B1B34] text-white'
              : 'text-slate-600 hover:text-[#0B1B34]'
          }`}
        >
          <CalendarDays className="w-3.5 h-3.5" />
          Demo Bookings ({bookings.length})
        </button>
      </div>

      {/* TAB 1: DOCUMENTS */}
      {activeTab === 'admin-documents' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {/* Toolbar */}
          <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search document title, chapter, or filename..."
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-[#F8FAFC] focus:bg-white text-sm text-[#0B1B34] focus:border-[#0B1B34] focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={filterClass}
                onChange={(e) => setFilterClass(e.target.value as ClassLevel | 'All')}
                aria-label="Filter documents by class"
                className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#0B1B34] cursor-pointer"
              >
                <option value="All">All Classes</option>
                {CLASS_LEVELS.slice()
                  .reverse()
                  .map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
              </select>
              <select
                value={filterSubject}
                onChange={(e) => setFilterSubject(e.target.value as SubjectName | 'All')}
                aria-label="Filter documents by subject"
                className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#0B1B34] cursor-pointer"
              >
                <option value="All">All Subjects</option>
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={filterVisibility}
                onChange={(e) => setFilterVisibility(e.target.value as DocVisibility | 'All')}
                aria-label="Filter documents by visibility"
                className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#0B1B34] cursor-pointer"
              >
                <option value="All">All Visibility</option>
                <option value="published">Published</option>
                <option value="restricted">Restricted</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>

          {filteredDocs.length === 0 ? (
            <div className="py-12 px-6 text-center space-y-2">
              <p className="text-sm font-semibold text-[#0B1B34]">No documents match filters</p>
              <p className="text-xs text-slate-500">
                Try clearing search filters or upload a new PDF document.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-[#F8FAFC] text-xs font-medium text-slate-500">
                    <th className="py-3 pl-5 pr-4">Document</th>
                    <th className="py-3 px-4 hidden md:table-cell">Organization</th>
                    <th className="py-3 px-4 hidden xl:table-cell">Size / Pages</th>
                    <th className="py-3 px-4">Visibility</th>
                    <th className="py-3 px-4 hidden lg:table-cell">Updated</th>
                    <th className="py-3 pl-4 pr-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDocs.map((doc) => {
                    const ch = chapters.find((c) => c.id === doc.chapterId);
                    const visMeta = getVisibilityMeta(doc.visibility);
                    return (
                      <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 pl-5 pr-4 min-w-[220px]">
                          <p className="text-sm font-semibold text-[#0B1B34]">{doc.title}</p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {doc.docType}
                            {' · '}
                            {doc.source === 'uploaded' ? 'Uploaded PDF' : 'Sample PDF'}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 hidden md:table-cell">
                          <p className="font-medium text-[#0B1B34]">
                            {doc.classLevel} · {doc.subject}
                          </p>
                          <p className="text-slate-500 truncate max-w-[200px]">
                            {ch?.title ?? 'Unassigned'}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-600 hidden xl:table-cell whitespace-nowrap">
                          {formatFileSize(doc.fileSizeBytes)} · {doc.pageCount}p
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <select
                            value={doc.visibility}
                            onChange={(e) =>
                              void handleQuickVisibilityToggle(
                                doc,
                                e.target.value as DocVisibility
                              )
                            }
                            aria-label={`Change visibility for ${doc.title}`}
                            className={`text-xs font-medium bg-transparent border border-slate-200 rounded-md px-2 py-1 focus:border-[#0B1B34] focus:outline-none cursor-pointer ${visMeta.textClass}`}
                          >
                            <option value="published">Published</option>
                            <option value="restricted">Restricted</option>
                            <option value="draft">Draft</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-500 hidden lg:table-cell whitespace-nowrap">
                          {formatShortDate(doc.updatedAt)}
                        </td>
                        <td className="py-3.5 pl-4 pr-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onPreviewDocument(doc)}
                              className="p-1.5 rounded-md text-slate-500 hover:text-[#0B1B34] hover:bg-slate-100 transition-colors cursor-pointer"
                              title="Preview in PDF Reader"
                              aria-label={`Preview ${doc.title}`}
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(doc)}
                              className="p-1.5 rounded-md text-slate-500 hover:text-[#0B1B34] hover:bg-slate-100 transition-colors cursor-pointer"
                              title="Edit metadata"
                              aria-label={`Edit ${doc.title}`}
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingDoc(doc)}
                              className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              title="Delete document"
                              aria-label={`Delete ${doc.title}`}
                            >
                              <Trash2 className="w-4 h-4" />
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

      {/* TAB 2: CHAPTERS */}
      {activeTab === 'admin-chapters' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="text-base font-semibold text-[#0B1B34]">Configured Chapters</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Chapters organized by class and subject across the library
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-[#F8FAFC] text-xs font-medium text-slate-500">
                    <th className="py-2.5 pl-5 pr-4">Class / Subject</th>
                    <th className="py-2.5 px-4">Chapter</th>
                    <th className="py-2.5 pl-4 pr-5 text-right">Documents</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {chapters
                    .slice()
                    .sort((a, b) => {
                      if (a.classLevel !== b.classLevel) {
                        return b.classLevel.localeCompare(a.classLevel);
                      }
                      if (a.subject !== b.subject) {
                        return a.subject.localeCompare(b.subject);
                      }
                      return a.number - b.number;
                    })
                    .map((ch) => {
                      const count = documents.filter((d) => d.chapterId === ch.id).length;
                      return (
                        <tr key={ch.id} className="hover:bg-slate-50/70">
                          <td className="py-3 pl-5 pr-4 text-xs text-slate-600 whitespace-nowrap">
                            {ch.classLevel} · {ch.subject}
                          </td>
                          <td className="py-3 px-4">
                            <p className="text-sm font-medium text-[#0B1B34]">
                              {ch.number}. {ch.title}
                            </p>
                            <p className="text-xs text-slate-500 line-clamp-1">{ch.summary}</p>
                          </td>
                          <td className="py-3 pl-4 pr-5 text-right text-xs font-mono tabular-nums text-[#0B1B34] whitespace-nowrap">
                            {count}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>

          <form
            onSubmit={handleCreateChapter}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center gap-2">
              <FolderPlus className="w-4 h-4 text-[#E84D24]" />
              <h2 className="text-base font-semibold text-[#0B1B34]">Add Chapter</h2>
            </div>

            {newChError && (
              <p className="text-xs text-red-600 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {newChError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Class</label>
                <select
                  value={newChClass}
                  onChange={(e) => setNewChClass(e.target.value as ClassLevel)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-sm text-[#0B1B34]"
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
                <label className="block text-xs font-medium text-slate-700 mb-1">Subject</label>
                <select
                  value={newChSubject}
                  onChange={(e) => setNewChSubject(e.target.value as SubjectName)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-sm text-[#0B1B34]"
                >
                  {SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Chapter Title
              </label>
              <input
                type="text"
                value={newChTitle}
                onChange={(e) => setNewChTitle(e.target.value)}
                placeholder="e.g., Arithmetic Progressions"
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm text-[#0B1B34] focus:border-[#0B1B34] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Short Summary (optional)
              </label>
              <textarea
                rows={3}
                value={newChSummary}
                onChange={(e) => setNewChSummary(e.target.value)}
                placeholder="Brief overview of topics covered..."
                className="w-full p-3 rounded-lg border border-slate-200 text-sm text-[#0B1B34] focus:border-[#0B1B34] focus:outline-none resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#0B1B34] hover:bg-[#112647] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Create Chapter
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: DEMO BOOKINGS */}
      {activeTab === 'admin-bookings' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-[#0B1B34]">
              Local Demo Booking Submissions
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Entries submitted via the Free Demo Booking form are stored locally in this browser
              only — they are not sent to Mentor X servers.
            </p>
          </div>

          {bookings.length === 0 ? (
            <div className="py-12 px-6 text-center space-y-2">
              <p className="text-sm font-semibold text-[#0B1B34]">No demo bookings submitted yet</p>
              <p className="text-xs text-slate-500">
                Switch to Student or Parent mode and submit the Free Demo Booking form to see
                entries appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-[#F8FAFC] text-xs font-medium text-slate-500">
                    <th className="py-2.5 pl-5 pr-4">Parent &amp; Student</th>
                    <th className="py-2.5 px-4">Class / Subject</th>
                    <th className="py-2.5 px-4">Contact</th>
                    <th className="py-2.5 px-4">Preferred Date</th>
                    <th className="py-2.5 pl-4 pr-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pl-5 pr-4">
                        <p className="text-sm font-semibold text-[#0B1B34]">{b.parentName}</p>
                        <p className="text-xs text-slate-500">Student: {b.studentName}</p>
                        {b.message && (
                          <p className="mt-1 text-xs text-slate-600 max-w-xs">{b.message}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700">
                        <p className="font-medium text-[#0B1B34]">{b.classLevel}</p>
                        <p className="text-slate-500">{b.subjectInterest}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {b.contactNumber}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {formatShortDate(b.preferredDate)}
                      </td>
                      <td className="py-3.5 pl-4 pr-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void onDeleteBooking(b.id)}
                          className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          aria-label={`Remove booking from ${b.parentName}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* UPLOAD PDF MODAL */}
      {showUploadModal && (
        <div
          className="fixed inset-0 z-50 bg-[#0B1B34]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="upload-modal-title"
        >
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-xl max-h-[92vh] overflow-y-auto shadow-xl">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h2 id="upload-modal-title" className="text-base font-bold text-[#0B1B34]">
                  Upload PDF Document
                </h2>
                <p className="text-xs text-slate-500">
                  Saved locally in IndexedDB and immediately readable via PDF.js
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#0B1B34] hover:bg-slate-100 cursor-pointer"
                aria-label="Close upload modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleUploadSubmit(e)} className="p-6 space-y-4">
              {uploadError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{uploadError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Document Title *
                </label>
                <input
                  type="text"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="e.g., Triangles — Similarity Theorems Notes"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm text-[#0B1B34] focus:border-[#0B1B34] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Class *</label>
                  <select
                    value={uploadClass}
                    onChange={(e) => {
                      const nextClass = e.target.value as ClassLevel;
                      setUploadClass(nextClass);
                      const list = chapters.filter(
                        (c) => c.classLevel === nextClass && c.subject === uploadSubject
                      );
                      setUploadChapterId(list[0]?.id ?? '');
                      setCreateInlineChapter(list.length === 0);
                    }}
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
                  <label className="block text-xs font-medium text-slate-700 mb-1">Subject *</label>
                  <select
                    value={uploadSubject}
                    onChange={(e) => {
                      const nextSubj = e.target.value as SubjectName;
                      setUploadSubject(nextSubj);
                      const list = chapters.filter(
                        (c) => c.classLevel === uploadClass && c.subject === nextSubj
                      );
                      setUploadChapterId(list[0]?.id ?? '');
                      setCreateInlineChapter(list.length === 0);
                    }}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-[#0B1B34]"
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-700">Chapter *</label>
                  <button
                    type="button"
                    onClick={() => setCreateInlineChapter((prev) => !prev)}
                    className="text-xs font-medium text-[#E84D24] hover:text-[#D13E18] cursor-pointer"
                  >
                    {createInlineChapter ? 'Choose existing chapter' : '+ Create new chapter'}
                  </button>
                </div>

                {createInlineChapter || chaptersForUpload.length === 0 ? (
                  <input
                    type="text"
                    value={inlineChapterTitle}
                    onChange={(e) => setInlineChapterTitle(e.target.value)}
                    placeholder={`New chapter for ${uploadClass} ${uploadSubject}...`}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm text-[#0B1B34] focus:border-[#0B1B34] focus:outline-none"
                  />
                ) : (
                  <select
                    value={uploadChapterId}
                    onChange={(e) => setUploadChapterId(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-[#0B1B34]"
                  >
                    {chaptersForUpload.map((c) => (
                      <option key={c.id} value={c.id}>
                        Chapter {c.number}: {c.title}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Document Type
                  </label>
                  <select
                    value={uploadType}
                    onChange={(e) => setUploadType(e.target.value as DocType)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-[#0B1B34]"
                  >
                    {DOC_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Visibility Status *
                  </label>
                  <select
                    value={uploadVisibility}
                    onChange={(e) => setUploadVisibility(e.target.value as DocVisibility)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-[#0B1B34]"
                  >
                    <option value="published">Published (Visible to Students)</option>
                    <option value="restricted">Restricted (Demo Lock)</option>
                    <option value="draft">Draft (Admin Only)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={uploadDescription}
                  onChange={(e) => setUploadDescription(e.target.value)}
                  placeholder="Short note helping students understand what this PDF covers..."
                  className="w-full p-3 rounded-lg border border-slate-200 text-sm text-[#0B1B34] focus:border-[#0B1B34] focus:outline-none resize-none"
                />
              </div>

              {/* File Input */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  PDF File * (max 15 MB)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(e) => handleFileSelect(e.target.files?.[0] ?? null)}
                />
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleFileSelect(e.dataTransfer.files?.[0] ?? null);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors ${
                    uploadFile
                      ? 'border-emerald-400 bg-emerald-50/50'
                      : 'border-slate-300 bg-[#F8FAFC] hover:border-[#0B1B34]'
                  }`}
                >
                  {uploadFile ? (
                    <div className="space-y-1">
                      <CheckCircle2 className="w-5 h-5 text-emerald-700 mx-auto" />
                      <p className="text-sm font-medium text-[#0B1B34] truncate">
                        {uploadFile.name}
                      </p>
                      <p className="text-xs font-mono text-slate-500">
                        {formatFileSize(uploadFile.size)} · Click to replace
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <FileUp className="w-5 h-5 text-slate-400 mx-auto" />
                      <p className="text-sm font-medium text-[#0B1B34]">
                        Click to choose a PDF file or drag and drop
                      </p>
                      <p className="text-xs text-slate-500">
                        Files stay strictly in your browser’s local storage
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-4 py-2 rounded-lg bg-[#E84D24] hover:bg-[#D13E18] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  {isUploading ? 'Saving PDF...' : 'Upload Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT METADATA MODAL */}
      {editingDoc && (
        <div
          className="fixed inset-0 z-50 bg-[#0B1B34]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0B1B34]">Edit Document Details</h2>
              <button
                type="button"
                onClick={() => setEditingDoc(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#0B1B34] hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleEditSubmit(e)} className="p-6 space-y-4">
              {editError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {editError}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm text-[#0B1B34]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Class</label>
                  <select
                    value={editClass}
                    onChange={(e) => {
                      const cls = e.target.value as ClassLevel;
                      setEditClass(cls);
                      const first = chapters.find(
                        (c) => c.classLevel === cls && c.subject === editSubject
                      );
                      setEditChapterId(first?.id ?? '');
                    }}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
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
                  <label className="block text-xs font-medium text-slate-700 mb-1">Subject</label>
                  <select
                    value={editSubject}
                    onChange={(e) => {
                      const sub = e.target.value as SubjectName;
                      setEditSubject(sub);
                      const first = chapters.find(
                        (c) => c.classLevel === editClass && c.subject === sub
                      );
                      setEditChapterId(first?.id ?? '');
                    }}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Chapter</label>
                <select
                  value={editChapterId}
                  onChange={(e) => setEditChapterId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                >
                  {chaptersForEdit.length === 0 ? (
                    <option value="">No chapters in this class/subject</option>
                  ) : (
                    chaptersForEdit.map((c) => (
                      <option key={c.id} value={c.id}>
                        Chapter {c.number}: {c.title}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
                  <select
                    value={editType}
                    onChange={(e) => setEditType(e.target.value as DocType)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                  >
                    {DOC_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Visibility
                  </label>
                  <select
                    value={editVisibility}
                    onChange={(e) => setEditVisibility(e.target.value as DocVisibility)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                  >
                    <option value="published">Published</option>
                    <option value="restricted">Restricted</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full p-3 rounded-lg border border-slate-200 text-sm resize-none"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingDoc(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0B1B34] hover:bg-[#112647] text-white text-sm font-medium cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM MODAL */}
      {deletingDoc && (
        <div
          className="fixed inset-0 z-50 bg-[#0B1B34]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-md p-6 space-y-4 shadow-xl">
            <h2 className="text-base font-bold text-[#0B1B34]">Delete Document?</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Remove <strong>{deletingDoc.title}</strong> from the local demo library? Students will
              no longer see it.
            </p>
            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setDeletingDoc(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RESET CONFIRM MODAL */}
      {showResetConfirm && (
        <div
          className="fixed inset-0 z-50 bg-[#0B1B34]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-md p-6 space-y-4 shadow-xl">
            <h2 className="text-base font-bold text-[#0B1B34]">Restore Initial Demo Data?</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              This clears any locally uploaded PDFs, edited metadata, custom chapters, and demo
              bookings, restoring the original Mentor X sample set.
            </p>
            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmReset()}
                className="px-4 py-2 rounded-lg bg-[#0B1B34] hover:bg-[#112647] text-white text-sm font-medium cursor-pointer"
              >
                Reset Demo Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
