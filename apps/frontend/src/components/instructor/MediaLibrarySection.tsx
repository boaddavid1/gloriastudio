import React, { useState, useEffect, useRef } from 'react';
import { CourseService } from '../../services/courseService';
import { Upload, FileText, Video, Image as ImageIcon, Trash2, Copy, Check, ExternalLink, RefreshCw, AlertCircle } from 'lucide-react';

interface UploadItem {
  id: number;
  userId: number;
  originalName: string;
  storedFilename: string;
  fileUrl: string;
  mimeType: string;
  fileCategory: 'video' | 'document' | 'image' | 'other';
  sizeBytes: number;
  createdAt: string;
}

export const MediaLibrarySection: React.FC = () => {
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'video' | 'document' | 'image'>('all');
  
  // Upload states
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchUploads = async () => {
    try {
      setLoading(true);
      setError(null);
      const params: any = { limit: 50 };
      if (categoryFilter !== 'all') {
        params.category = categoryFilter;
      }
      const res = await CourseService.getMediaUploads(params);
      setUploads(res.items || []);
      setTotal(res.total || 0);
    } catch (err: any) {
      setError(err?.message || 'Failed to load media library.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUploads();
  }, [categoryFilter]);

  const handleFileUpload = async (file: File) => {
    try {
      setIsUploading(true);
      setError(null);
      setUploadProgressText(`Uploading and verifying ${file.name} (${formatBytes(file.size)})...`);

      await CourseService.uploadMediaFile(file);
      setUploadProgressText('Verifying integrity and saving to registry...');
      await fetchUploads();
    } catch (err: any) {
      setError(err?.message || 'File upload failed. Please verify format and file integrity.');
    } finally {
      setIsUploading(false);
      setUploadProgressText(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const handleCopyUrl = (item: UploadItem) => {
    const fullUrl = `${window.location.origin}${item.fileUrl}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this media asset? Any linked course lessons will no longer access it.')) {
      return;
    }

    try {
      setDeletingId(id);
      await CourseService.deleteMediaUpload(id);
      setUploads((prev) => prev.filter((item) => item.id !== id));
      setTotal((prev) => Math.max(0, prev - 1));
    } catch (err: any) {
      alert(err?.message || 'Failed to delete file.');
    } finally {
      setDeletingId(null);
    }
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'video':
        return <Video className="w-5 h-5 text-indigo-500" />;
      case 'document':
        return <FileText className="w-5 h-5 text-emerald-500" />;
      case 'image':
        return <ImageIcon className="w-5 h-5 text-amber-500" />;
      default:
        return <FileText className="w-5 h-5 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <span>Media Library &amp; Resource Storage</span>
            <span className="text-xs font-mono font-normal px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
              {total} Assets
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Securely upload lecture videos (.mp4, .webm), course notes (.pdf, .docx), and media assets with cryptographic integrity.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Category Tabs */}
          <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold text-slate-600">
            {(['all', 'video', 'document', 'image'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg capitalize transition-all ${
                  categoryFilter === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={fetchUploads}
            disabled={loading}
            className="p-2 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors"
            title="Refresh assets"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        className={`relative border-2 border-dashed rounded-2xl p-6 text-center transition-all ${
          isDragging
            ? 'border-indigo-500 bg-indigo-50/50 scale-[1.005]'
            : 'border-slate-200 bg-white hover:border-slate-300'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".mp4,.webm,.mov,.ogg,.pdf,.doc,.docx,.txt,.png,.jpg,.jpeg,.webp"
          onChange={onFileInputChange}
          disabled={isUploading}
          className="hidden"
          id="media-file-input"
        />

        <div className="max-w-md mx-auto space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs">
            {isUploading ? (
              <RefreshCw className="w-6 h-6 animate-spin text-indigo-600" />
            ) : (
              <Upload className="w-6 h-6" />
            )}
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {isUploading ? uploadProgressText : 'Upload Learning Material or Video'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Drag &amp; drop files here, or{' '}
              <label
                htmlFor="media-file-input"
                className="text-indigo-600 font-semibold cursor-pointer hover:underline"
              >
                browse files
              </label>{' '}
              from your device
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
              MP4 / WebM (Videos)
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
              PDF / Word (Handouts)
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
              PNG / JPG (Posters)
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
              Max 100MB
            </span>
          </div>
        </div>
      </div>

      {/* Media Assets Grid */}
      {loading ? (
        <div className="text-center py-12">
          <RefreshCw className="w-6 h-6 animate-spin text-slate-400 mx-auto mb-2" />
          <p className="text-xs text-slate-500">Loading stored assets...</p>
        </div>
      ) : uploads.length === 0 ? (
        <div className="text-center py-12 border border-slate-100 rounded-2xl bg-slate-50/50">
          <Upload className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <h4 className="text-sm font-semibold text-slate-700">No media assets found</h4>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            {categoryFilter === 'all'
              ? 'Upload your first lecture video or syllabus PDF above to attach it to your courses.'
              : `No ${categoryFilter} files found. Switch filter or upload new content.`}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {uploads.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-slate-200/80 rounded-2xl p-4 hover:border-slate-300 hover:shadow-xs transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 shrink-0">
                    {getCategoryIcon(item.fileCategory)}
                  </div>
                  <span className="text-[10px] font-mono font-semibold uppercase px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                    {item.fileCategory}
                  </span>
                </div>

                <h4
                  className="text-xs font-bold text-slate-900 truncate"
                  title={item.originalName}
                >
                  {item.originalName}
                </h4>

                <div className="flex items-center gap-2 mt-1.5 text-[11px] text-slate-500">
                  <span>{formatBytes(item.sizeBytes)}</span>
                  <span>&bull;</span>
                  <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopyUrl(item)}
                    className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors text-xs flex items-center gap-1"
                    title="Copy direct file URL"
                  >
                    {copiedId === item.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span className="text-[10px]">{copiedId === item.id ? 'Copied' : 'Copy URL'}</span>
                  </button>

                  <a
                    href={item.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors text-xs flex items-center gap-1"
                    title="Open in new window"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span className="text-[10px]">Open</span>
                  </a>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  disabled={deletingId === item.id}
                  className="p-1.5 text-rose-500 hover:text-rose-700 rounded-lg hover:bg-rose-50 transition-colors"
                  title="Delete file"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

