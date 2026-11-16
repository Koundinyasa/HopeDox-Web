import { useCallback, useRef, useState } from 'react';
import { FiUploadCloud, FiFileText, FiImage, FiX, FiCheckCircle, FiAlertCircle } from 'react-icons/fi';
import { Button } from './ui';
import { UPLOAD_RULES } from '../api/config';
import { reportService } from '../api/services';
import { formatSize } from '../utils/format';

let seq = 0;

/** Holds selected files and uploads them one by one with progress. */
export function useFileQueue() {
  const [files, setFiles] = useState([]);

  const add = useCallback((list) => {
    const incoming = Array.from(list || []).map((file) => {
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      let error = '';
      if (!UPLOAD_RULES.extensions.includes(ext)) error = 'Unsupported file type';
      else if (file.size > UPLOAD_RULES.maxSizeMB * 1024 * 1024) error = `Larger than ${UPLOAD_RULES.maxSizeMB} MB`;
      return { id: `f${++seq}`, file, ext, progress: 0, status: error ? 'invalid' : 'ready', error };
    });
    setFiles((cur) => [...cur, ...incoming]);
  }, []);

  const remove = useCallback((id) => setFiles((cur) => cur.filter((f) => f.id !== id)), []);
  const patch = (id, p) => setFiles((cur) => cur.map((f) => (f.id === id ? { ...f, ...p } : f)));

  /** Uploads every "ready" or "failed" file; resolves with the created report objects. */
  const uploadAll = useCallback(async (meta = {}) => {
    const created = [];
    const pending = files.filter((f) => f.status === 'ready' || f.status === 'failed');
    for (const f of pending) {
      patch(f.id, { status: 'uploading', progress: 0, error: '' });
      try {
        const report = await reportService.upload(f.file, meta, (progress) => patch(f.id, { progress }));
        patch(f.id, { status: 'done', progress: 100, report });
        created.push(report);
      } catch (e) {
        patch(f.id, { status: 'failed', error: e.message || 'Upload failed' });
      }
    }
    const alreadyDone = files.filter((f) => f.status === 'done' && f.report).map((f) => f.report);
    return [...alreadyDone, ...created];
  }, [files]);

  const validCount = files.filter((f) => f.status !== 'invalid').length;
  const busy = files.some((f) => f.status === 'uploading');
  return { files, add, remove, uploadAll, validCount, busy };
}

export function Dropzone({ onFiles, compact }) {
  const inputRef = useRef(null);
  const [drag, setDrag] = useState(false);
  return (
    <div
      className={`dropzone ${drag ? 'is-drag' : ''} ${compact ? 'dropzone--compact' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); onFiles(e.dataTransfer.files); }}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
      aria-label="Upload files"
    >
      <FiUploadCloud className="dropzone__icon" />
      <p className="dropzone__title"><span className="only-pointer">Drag and drop your files here</span><span className="only-touch">Tap to choose files or take a photo</span></p>
      <span className="muted text-sm only-pointer">or</span>
      <Button type="button" size="sm" onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}>Browse Files</Button>
      <p className="muted text-xs">Supports PDF, JPG, PNG, DICOM (Max size {UPLOAD_RULES.maxSizeMB} MB each)</p>
      <input ref={inputRef} type="file" multiple accept={UPLOAD_RULES.accept} hidden onChange={(e) => { onFiles(e.target.files); e.target.value = ''; }} />
    </div>
  );
}

export function FileList({ files, onRemove }) {
  if (!files.length) return null;
  return (
    <ul className="stack" style={{ gap: 10 }}>
      {files.map((f) => {
        const isImg = ['jpg', 'jpeg', 'png', 'dcm'].includes(f.ext);
        return (
          <li key={f.id} className="file-row">
            <span className={`file-row__icon ${isImg ? 'file-row__icon--img' : 'file-row__icon--pdf'}`}>{isImg ? <FiImage /> : <FiFileText />}</span>
            <div className="grow">
              <div className="file-row__name">{f.file.name}</div>
              <div className="file-row__meta">
                {formatSize(f.file.size)}
                {f.status === 'uploading' && ` · Uploading ${f.progress}%`}
                {f.status === 'done' && <span style={{ color: 'var(--primary)' }}> · Uploaded</span>}
                {f.error && <span style={{ color: 'var(--red)' }}> · {f.error}</span>}
              </div>
              {f.status === 'uploading' && <div className="progress"><span style={{ width: `${f.progress}%` }} /></div>}
            </div>
            {f.status === 'done' ? <FiCheckCircle style={{ color: 'var(--primary)', flex: 'none' }} />
              : f.status === 'invalid' || f.status === 'failed' ? <FiAlertCircle style={{ color: 'var(--red)', flex: 'none' }} /> : null}
            {f.status !== 'uploading' && f.status !== 'done' && (
              <button className="icon-btn" aria-label={`Remove ${f.file.name}`} onClick={() => onRemove(f.id)}><FiX /></button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
