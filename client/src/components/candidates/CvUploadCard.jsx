import { FileText, Download, Trash2, Sparkles } from 'lucide-react';
import Card from '../common/Card';
import Button from '../common/Button';
import FileDropzone from '../common/FileDropzone';
import { formatDate } from '../../utils/dateUtils';

const formatBytes = (bytes) => {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export default function CvUploadCard({
  cv,
  uploading = false,
  parsing = false,
  onUpload,
  onDownload,
  onDelete,
  onParse,
}) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Resume / CV</h3>
          <p className="text-sm text-slate-500">
            Stored privately with short-lived download links. Required before applying to roles.
          </p>
        </div>
      </div>

      {cv?.fileKey ? (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">{cv.originalName}</p>
              <p className="text-xs text-slate-500">
                {formatBytes(cv.sizeBytes)} &middot; Uploaded {formatDate(cv.uploadedAt)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onParse && (
              <Button size="sm" variant="outline" icon={Sparkles} loading={parsing} onClick={onParse}>
                AI Parse Draft
              </Button>
            )}
            <Button size="sm" variant="secondary" icon={Download} onClick={onDownload}>
              Download
            </Button>
            {onDelete && (
              <Button size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50" icon={Trash2} onClick={onDelete}>
                Remove
              </Button>
            )}
          </div>
        </div>
      ) : null}

      <FileDropzone
        onFileSelect={onUpload}
        disabled={uploading}
        label={cv?.fileKey ? 'Upload a new CV to replace the current file' : 'Upload your CV (PDF, DOC, DOCX — max 5 MB)'}
      />
    </Card>
  );
}
