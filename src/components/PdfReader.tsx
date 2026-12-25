import { useCallback, useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  Lock,
  Maximize2,
  Minimize2,
  MoveHorizontal,
  RotateCcw,
  ShieldAlert,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { formatFileSize, formatShortDate, getVisibilityMeta } from '../lib/format';
import { generateSamplePdfBytes } from '../lib/samplePdfGenerator';
import { getPdfBlob } from '../lib/storage';
import type { Chapter, StudyDocument, UserRole } from '../types/portal';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

interface PdfReaderProps {
  document: StudyDocument;
  chapter?: Chapter;
  role: UserRole;
  isCompleted: boolean;
  onBack: () => void;
  onToggleComplete: (docId: string) => void;
  onPageChanged: (docId: string, page: number) => void;
}

const MIN_ZOOM = 0.6;
const MAX_ZOOM = 2.2;

export function PdfReader({
  document: doc,
  chapter,
  role,
  isCompleted,
  onBack,
  onToggleComplete,
  onPageChanged,
}: PdfReaderProps) {
  const isRestrictedForStudent = role === 'student' && doc.visibility === 'restricted';

  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewerScrollRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const loadingTaskRef = useRef<pdfjsLib.PDFDocumentLoadingTask | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);

  const [loading, setLoading] = useState(!isRestrictedForStudent);
  const [error, setError] = useState<string | null>(null);
  const [numPages, setNumPages] = useState(doc.pageCount || 1);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [zoom, setZoom] = useState(1);
  const [fitToWidth, setFitToWidth] = useState(true);
  const [containerWidth, setContainerWidth] = useState(820);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showInfoPanel, setShowInfoPanel] = useState(false);
  const [renderedScale, setRenderedScale] = useState(1);

  const loadPdfDocument = useCallback(async () => {
    if (isRestrictedForStudent) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let bytes: Uint8Array;

      if (doc.source === 'uploaded') {
        const blob = await getPdfBlob(doc.id);
        if (!blob) {
          throw new Error(
            'This uploaded PDF file could not be found in local browser storage. Try re-uploading it from Admin Documents.'
          );
        }
        const buffer = await blob.arrayBuffer();
        bytes = new Uint8Array(buffer);
      } else {
        bytes = await generateSamplePdfBytes(doc);
      }

      if (loadingTaskRef.current) {
        try {
          await loadingTaskRef.current.destroy();
        } catch {
          // Ignore destroy errors
        }
        loadingTaskRef.current = null;
        pdfDocRef.current = null;
      }

      const loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
      loadingTaskRef.current = loadingTask;
      const loadedPdf = await loadingTask.promise;
      pdfDocRef.current = loadedPdf;
      setNumPages(loadedPdf.numPages);
      setCurrentPage(1);
      setPageInput('1');
      setLoading(false);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to render this PDF document. The file may be corrupted or unsupported.';
      setError(msg);
      setLoading(false);
    }
  }, [doc, isRestrictedForStudent]);

  useEffect(() => {
    void loadPdfDocument();

    return () => {
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // Ignore
        }
      }
      if (loadingTaskRef.current) {
        void loadingTaskRef.current.destroy().catch(() => {});
        loadingTaskRef.current = null;
        pdfDocRef.current = null;
      }
    };
  }, [loadPdfDocument]);

  // Measure available width for Fit-to-Width responsiveness
  useEffect(() => {
    const el = viewerScrollRef.current;
    if (!el) return;

    const updateWidth = () => {
      const padding = window.innerWidth < 640 ? 24 : 56;
      setContainerWidth(Math.max(280, el.clientWidth - padding));
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, [showInfoPanel, isFullscreen]);

  // Render active page to HiDPI canvas
  useEffect(() => {
    const pdf = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!pdf || !canvas || loading || error || isRestrictedForStudent) return;

    let cancelled = false;

    const renderPage = async () => {
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // Ignore
        }
      }

      const page = await pdf.getPage(Math.min(Math.max(1, currentPage), pdf.numPages));
      if (cancelled) return;

      const baseViewport = page.getViewport({ scale: 1 });
      const targetScale = fitToWidth
        ? Math.min(Math.max(containerWidth / baseViewport.width, 0.45), 1.85)
        : zoom;

      setRenderedScale(targetScale);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale: targetScale });

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, viewport.width, viewport.height);

      const task = page.render({
        canvas,
        canvasContext: ctx,
        viewport,
      });
      renderTaskRef.current = task;

      try {
        await task.promise;
        if (!cancelled) {
          onPageChanged(doc.id, currentPage);
        }
      } catch (err) {
        if ((err as { name?: string })?.name !== 'RenderingCancelledException') {
          if (!cancelled) {
            setError('Failed to draw this PDF page. Please try reloading.');
          }
        }
      }
    };

    void renderPage();

    return () => {
      cancelled = true;
    };
  }, [currentPage, zoom, fitToWidth, containerWidth, loading, error, isRestrictedForStudent, doc.id, onPageChanged]);

  // Keep page input synchronized
  useEffect(() => {
    setPageInput(String(currentPage));
  }, [currentPage]);

  // Sync fullscreen state with native browser Fullscreen API fallback
  useEffect(() => {
    const onFsChange = () => {
      if (!window.document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    window.document.addEventListener('fullscreenchange', onFsChange);
    return () => window.document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    const el = containerRef.current;
    try {
      if (next && el?.requestFullscreen) {
        await el.requestFullscreen();
      } else if (!next && window.document.fullscreenElement && window.document.exitFullscreen) {
        await window.document.exitFullscreen();
      }
    } catch {
      // Fallback CSS fixed fullscreen already applied via isFullscreen state
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.key === 'ArrowRight') {
        setCurrentPage((p) => Math.min(numPages, p + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentPage((p) => Math.max(1, p - 1));
      } else if (e.key === '+' || e.key === '=') {
        setFitToWidth(false);
        setZoom((z) => Math.min(MAX_ZOOM, Number((z + 0.15).toFixed(2))));
      } else if (e.key === '-') {
        setFitToWidth(false);
        setZoom((z) => Math.max(MIN_ZOOM, Number((z - 0.15).toFixed(2))));
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [numPages, isFullscreen]);

  const handlePageJump = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(pageInput, 10);
    if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= numPages) {
      setCurrentPage(parsed);
    } else {
      setPageInput(String(currentPage));
    }
  };

  const handleZoomOut = () => {
    const current = fitToWidth ? renderedScale : zoom;
    setFitToWidth(false);
    setZoom(Math.max(MIN_ZOOM, Number((current - 0.2).toFixed(2))));
  };

  const handleZoomIn = () => {
    const current = fitToWidth ? renderedScale : zoom;
    setFitToWidth(false);
    setZoom(Math.min(MAX_ZOOM, Number((current + 0.2).toFixed(2))));
  };

  const visibilityMeta = getVisibilityMeta(doc.visibility);

  // Restricted state for Student role (transparent demo lock)
  if (isRestrictedForStudent) {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0B1B34] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to chapter library
        </button>

        <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-2xl mx-auto text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6 text-amber-700" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-amber-700">
              Restricted Document · Demo Access Control
            </p>
            <h1 className="text-xl font-bold text-[#0B1B34]">{doc.title}</h1>
            <p className="text-sm text-slate-600">
              {doc.classLevel} · {doc.subject} · {chapter?.title ?? 'Chapter'}
            </p>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed max-w-lg mx-auto">
            This item is marked as <strong>Restricted</strong> to illustrate how Mentor X can limit
            mentor-only worksheets or session sets. In Student demo mode, it remains locked. You
            can switch to <strong>Admin</strong> mode to preview it or update its visibility to
            Published.
          </p>
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-lg p-4 text-left text-xs text-slate-600 leading-relaxed">
            <strong>Security note:</strong> This lock is a frontend demonstration control only.
            Real content access protection requires server-side authentication, authorization
            checks, and short-lived signed file streaming.
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-2.5 rounded-lg bg-[#0B1B34] hover:bg-[#112647] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Return to Library
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`flex flex-col bg-[#F4F6FA] ${
        isFullscreen
          ? 'fixed inset-0 z-50 h-screen w-screen'
          : 'rounded-xl border border-slate-200 overflow-hidden min-h-[calc(100vh-140px)]'
      }`}
    >
      {/* Reader Header */}
      <div className="bg-[#0B1B34] text-white px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              if (isFullscreen) {
                setIsFullscreen(false);
                if (window.document.fullscreenElement && window.document.exitFullscreen) {
                  void window.document.exitFullscreen().catch(() => {});
                }
              } else {
                onBack();
              }
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {isFullscreen ? 'Exit Full Screen' : 'Back to Chapter'}
          </button>

          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-white truncate">{doc.title}</h1>
            <p className="text-xs text-slate-300 truncate">
              {doc.classLevel} · {doc.subject} · {chapter?.title ?? 'Chapter'} · {doc.docType}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {role === 'student' && (
            <button
              type="button"
              onClick={() => onToggleComplete(doc.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isCompleted
                  ? 'bg-emerald-600/20 text-emerald-200 hover:bg-emerald-600/30'
                  : 'bg-white/10 text-slate-100 hover:bg-white/20'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {isCompleted ? 'Completed' : 'Mark Reviewed'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowInfoPanel((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showInfoPanel
                ? 'bg-[#E84D24] text-white'
                : 'bg-white/10 text-slate-100 hover:bg-white/20'
            }`}
          >
            <Info className="w-3.5 h-3.5" />
            Details
          </button>
        </div>
      </div>

      {/* Controls Toolbar */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
        {/* Page Navigation */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage <= 1 || loading || Boolean(error)}
            className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <form onSubmit={handlePageJump} className="flex items-center gap-1.5 text-xs text-slate-600">
            <input
              type="text"
              inputMode="numeric"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              onBlur={handlePageJump}
              disabled={loading || Boolean(error)}
              aria-label="Current page number"
              className="w-11 h-8 text-center rounded-md border border-slate-200 font-mono tabular-nums text-[#0B1B34] bg-[#F8FAFC] focus:bg-white focus:border-[#0B1B34] focus:outline-none"
            />
            <span className="font-mono tabular-nums text-slate-500">
              / {numPages}
            </span>
          </form>

          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
            disabled={currentPage >= numPages || loading || Boolean(error)}
            className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            aria-label="Next page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Zoom & View Mode */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={loading || Boolean(error)}
            className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="min-w-[52px] text-center text-xs font-mono tabular-nums font-medium text-[#0B1B34]">
            {Math.round(renderedScale * 100)}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={loading || Boolean(error)}
            className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <div className="w-px h-5 bg-slate-200 mx-1 hidden sm:block" />

          <button
            type="button"
            onClick={() => setFitToWidth((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              fitToWidth
                ? 'border-[#0B1B34] bg-[#0B1B34] text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <MoveHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Fit Width</span>
          </button>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">
              {isFullscreen ? 'Exit' : 'Full Screen'}
            </span>
          </button>
        </div>
      </div>

      {/* Main Reader Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* PDF Canvas Area */}
        <div
          ref={viewerScrollRef}
          className="flex-1 overflow-auto bg-[#E6ECF5] p-3 sm:p-7 flex flex-col items-center"
        >
          {loading && (
            <div className="w-full max-w-[720px] bg-white border border-slate-200 rounded-lg p-10 space-y-5 shadow-sm">
              <div className="h-4 w-32 bg-slate-200 rounded" />
              <div className="h-7 w-3/4 bg-slate-200 rounded" />
              <div className="space-y-3 pt-4">
                <div className="h-3 w-full bg-slate-100 rounded" />
                <div className="h-3 w-11/12 bg-slate-100 rounded" />
                <div className="h-3 w-4/5 bg-slate-100 rounded" />
              </div>
              <p className="text-xs text-slate-500 pt-6 text-center">
                Rendering PDF pages locally with PDF.js...
              </p>
            </div>
          )}

          {error && !loading && (
            <div className="w-full max-w-lg bg-white border border-red-200 rounded-xl p-8 text-center space-y-3 my-auto">
              <AlertCircle className="w-8 h-8 text-red-600 mx-auto" />
              <h2 className="text-base font-semibold text-[#0B1B34]">Could not open PDF</h2>
              <p className="text-sm text-slate-600">{error}</p>
              <button
                type="button"
                onClick={() => void loadPdfDocument()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B1B34] hover:bg-[#112647] text-white text-xs font-medium cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Retry Loading
              </button>
            </div>
          )}

          {!loading && !error && (
            <div className="bg-white shadow-md rounded-sm overflow-hidden shrink-0 border border-slate-300/60">
              <canvas
                ref={canvasRef}
                className="block max-w-none"
                aria-label={`${doc.title} page ${currentPage} of ${numPages}`}
              />
            </div>
          )}

          {/* Honest Browser Protection Notice */}
          {!loading && !error && (
            <div className="mt-5 w-full max-w-[760px] flex items-start gap-2.5 text-xs text-slate-600 bg-white/80 border border-slate-200/80 rounded-lg px-4 py-3">
              <ShieldAlert className="w-4 h-4 text-[#0B1B34] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>Content protection transparency:</strong> This prototype omits public
                download links and separates draft/restricted views in the UI. However, no
                browser-based PDF viewer can completely prevent screenshots, printing, or copying —
                production protection requires backend authentication, signed streaming, and
                per-user watermarking.
              </p>
            </div>
          )}
        </div>

        {/* Collapsible Metadata Drawer */}
        {showInfoPanel && (
          <aside className="w-full sm:w-80 bg-white border-l border-slate-200 p-5 overflow-y-auto shrink-0 space-y-5 absolute sm:static right-0 inset-y-0 z-20 shadow-lg sm:shadow-none">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#0B1B34]">Document Metadata</h2>
              <button
                type="button"
                onClick={() => setShowInfoPanel(false)}
                className="text-xs text-slate-500 hover:text-[#0B1B34] cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs text-slate-500">Title</p>
                <p className="font-medium text-[#0B1B34] mt-0.5">{doc.title}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Description</p>
                <p className="text-slate-600 text-xs leading-relaxed mt-0.5">
                  {doc.description || 'No description added.'}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">Class</p>
                  <p className="text-xs font-medium text-[#0B1B34] mt-0.5">{doc.classLevel}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Subject</p>
                  <p className="text-xs font-medium text-[#0B1B34] mt-0.5">{doc.subject}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Chapter</p>
                  <p className="text-xs font-medium text-[#0B1B34] mt-0.5">
                    {chapter?.title ?? '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Visibility</p>
                  <p className={`text-xs font-medium mt-0.5 ${visibilityMeta.textClass}`}>
                    {visibilityMeta.label}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">File Size</p>
                  <p className="text-xs font-mono tabular-nums text-[#0B1B34] mt-0.5">
                    {formatFileSize(doc.fileSizeBytes)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Updated</p>
                  <p className="text-xs font-mono tabular-nums text-[#0B1B34] mt-0.5">
                    {formatShortDate(doc.updatedAt)}
                  </p>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100">
                <p className="text-xs text-slate-500">Source</p>
                <p className="text-xs text-slate-700 mt-0.5">
                  {doc.source === 'uploaded'
                    ? `Uploaded locally (${doc.fileName})`
                    : 'Generated in-browser sample PDF (pdf-lib)'}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
              Keyboard shortcuts: <span className="font-mono text-slate-700">← / →</span> to turn
              pages, <span className="font-mono text-slate-700">+ / −</span> to zoom,{' '}
              <span className="font-mono text-slate-700">Esc</span> to exit full screen.
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
