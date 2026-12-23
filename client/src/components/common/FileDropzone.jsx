import { useRef, useState } from 'react';
import { UploadCloud, FileText } from 'lucide-react';

const DEFAULT_ACCEPT = '.pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export default function FileDropzone({
  onFileSelect,
  accept = DEFAULT_ACCEPT,
  maxSizeBytes = 5 * 1024 * 1024,
  label = 'Upload your CV (PDF, DOC, DOCX — max 5 MB)',
  disabled = false,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [selectedName, setSelectedName] = useState('');

  const handleFile = (file) => {
    setError('');
    if (!file) return;
    if (file.size > maxSizeBytes) {
      setError(`File exceeds maximum size of ${Math.round(maxSizeBytes / (1024 * 1024))} MB.`);
      return;
    }
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'doc', 'docx'].includes(ext)) {
      setError('Only PDF, DOC, and DOCX files are allowed.');
      return;
    }
    setSelectedName(file.name);
    onFileSelect?.(file);
  };

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (disabled) return;
          const file = e.dataTransfer.files?.[0];
          handleFile(file);
        }}
        onClick={() => !disabled && inputRef.current?.click()}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
          dragging
            ? 'border-indigo-500 bg-indigo-50'
            : 'border-slate-300 bg-slate-50 hover:border-indigo-400 hover:bg-indigo-50/40'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          disabled={disabled}
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        <UploadCloud className="w-8 h-8 text-indigo-500 mx-auto mb-2" />
        <p className="text-sm font-medium text-slate-800">{label}</p>
        <p className="text-xs text-slate-500 mt-1">Drag and drop or click to browse</p>
        {selectedName && (
          <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 bg-indigo-100 px-3 py-1 rounded-full">
            <FileText className="w-3.5 h-3.5" />
            {selectedName}
          </div>
        )}
      </div>
      {error && <p className="mt-1.5 text-xs text-rose-600">{error}</p>}
    </div>
  );
}
