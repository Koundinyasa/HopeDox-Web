import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiShield, FiUploadCloud, FiFileText, FiX, FiCheckCircle, FiAlertCircle } from 'react-icons/fi';
import { HiOutlineSparkles } from 'react-icons/hi2';
import toast from 'react-hot-toast';
import { Alert, Button, Card, Input, PageHeader } from '../components/ui';
import { Dropzone } from '../components/FileUploader';
import { reportService } from '../api/services';
import { formatSize } from '../utils/format';
import '../styles/pages/reports.css';

const EXTRACTS = [
  'Key medical parameters & lab values',
  'Radiology findings and impressions',
  'Clinical diagnosis & treatment records',
  'Safe encryption & instant doctor access',
];

export default function UploadReports() {
  const navigate = useNavigate();
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [reportDate, setReportDate] = useState(new Date().toISOString().slice(0, 10));
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFiles = (incomingList) => {
    setError('');
    const newItems = Array.from(incomingList || []).map((file, idx) => ({
      id: `${Date.now()}-${idx}-${file.name}`,
      file,
      reportName: file.name.replace(/\.[^/.]+$/, ''),
      reportDate: reportDate,
      status: 'ready',
      progress: 0,
      error: '',
    }));
    setSelectedFiles((prev) => [...prev, ...newItems]);
  };

  const removeFile = (id) => {
    setSelectedFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const updateFileName = (id, newName) => {
    setSelectedFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, reportName: newName } : f))
    );
  };

  const handleUploadAll = async () => {
    if (!selectedFiles.length) {
      setError('Please select at least one medical report file.');
      return;
    }

    setError('');
    setUploading(true);
    let successCount = 0;

    for (let i = 0; i < selectedFiles.length; i++) {
      const item = selectedFiles[i];
      if (item.status === 'done') {
        successCount++;
        continue;
      }

      // Mark uploading
      setSelectedFiles((prev) =>
        prev.map((f) => (f.id === item.id ? { ...f, status: 'uploading', progress: 20 } : f))
      );

      try {
        await reportService.uploadMedicalReport(
          {
            file: item.file,
            reportName: item.reportName.trim() || item.file.name,
            reportDate: reportDate,
          },
          (progress) => {
            setSelectedFiles((prev) =>
              prev.map((f) => (f.id === item.id ? { ...f, progress } : f))
            );
          }
        );

        setSelectedFiles((prev) =>
          prev.map((f) => (f.id === item.id ? { ...f, status: 'done', progress: 100 } : f))
        );
        successCount++;
      } catch (err) {
        setSelectedFiles((prev) =>
          prev.map((f) =>
            f.id === item.id
              ? { ...f, status: 'failed', error: err.message || 'Upload failed' }
              : f
          )
        );
      }
    }

    setUploading(false);

    if (successCount === selectedFiles.length) {
      toast.success(`${successCount} report(s) uploaded successfully!`);
      navigate('/reports', { state: { uploaded: successCount } });
    } else if (successCount > 0) {
      toast.success(`${successCount} report(s) uploaded, some failed.`);
      setError('Some files could not be uploaded. Check the errors below and try again.');
    } else {
      toast.error('Failed to upload reports. Please try again.');
      setError('Upload failed. Please ensure file size is under 10MB.');
    }
  };

  return (
    <div className="upload-page">
      <PageHeader
        back="/reports"
        title="Upload Your Medical Reports"
        subtitle="Securely upload your diagnostic records, lab tests, scans, or prescriptions."
      />

      <div className="upload-grid">
        <div className="stack" style={{ gap: 16 }}>
          <Dropzone onFiles={handleFiles} />

          {selectedFiles.length > 0 && (
            <div className="stack" style={{ gap: 12 }}>
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="text-sm font-semibold">
                  Selected Files ({selectedFiles.length})
                </span>
                <div className="row" style={{ gap: 8, alignItems: 'center' }}>
                  <span className="text-xs muted">Default Date:</span>
                  <input
                    type="date"
                    className="input"
                    style={{ padding: '4px 8px', fontSize: 13 }}
                    value={reportDate}
                    onChange={(e) => setReportDate(e.target.value)}
                  />
                </div>
              </div>

              <ul className="stack" style={{ gap: 10 }}>
                {selectedFiles.map((f) => (
                  <li
                    key={f.id}
                    className="file-row"
                    style={{
                      padding: '12px 16px',
                      background: 'var(--surface)',
                      borderRadius: 12,
                      border: '1px solid var(--border)',
                    }}
                  >
                    <FiFileText className="file-row__icon" style={{ fontSize: 24, color: 'var(--primary)' }} />
                    <div className="grow stack" style={{ gap: 4 }}>
                      <input
                        type="text"
                        className="input"
                        style={{ padding: '4px 8px', fontSize: 14 }}
                        value={f.reportName}
                        placeholder="Report Name (e.g. Blood Test, MRI)"
                        disabled={f.status === 'uploading' || f.status === 'done'}
                        onChange={(e) => updateFileName(f.id, e.target.value)}
                      />
                      <div className="file-row__meta text-xs muted">
                        {formatSize(f.file.size)}
                        {f.status === 'uploading' && ` · Uploading ${f.progress}%`}
                        {f.status === 'done' && (
                          <span style={{ color: 'var(--primary)' }}> · Ready in repository</span>
                        )}
                        {f.error && <span style={{ color: 'var(--red)' }}> · {f.error}</span>}
                      </div>
                    </div>
                    {f.status === 'done' ? (
                      <FiCheckCircle style={{ color: 'var(--primary)', fontSize: 20 }} />
                    ) : f.status === 'failed' ? (
                      <FiAlertCircle style={{ color: 'var(--red)', fontSize: 20 }} />
                    ) : (
                      <button
                        className="icon-btn"
                        aria-label="Remove"
                        disabled={uploading}
                        onClick={() => removeFile(f.id)}
                      >
                        <FiX />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {error && <Alert onClose={() => setError('')}>{error}</Alert>}
        </div>

        <aside className="stack" style={{ gap: 16 }}>
          <Card className="extract">
            <div className="row" style={{ gap: 10, alignItems: 'center' }}>
              <HiOutlineSparkles className="extract__icon" />
              <strong>Automated Analysis</strong>
            </div>
            <ul className="extract__list" style={{ marginTop: 12 }}>
              {EXTRACTS.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </Card>

          <p className="secure-note">
            <FiShield /> Your documents are stored with end-to-end medical encryption and are accessible only to you and authorized doctors.
          </p>

          <Button
            size="lg"
            block
            loading={uploading}
            disabled={!selectedFiles.length}
            onClick={handleUploadAll}
          >
            Upload {selectedFiles.length ? `(${selectedFiles.length}) Reports` : ''} & Continue
          </Button>
        </aside>
      </div>
    </div>
  );
}
