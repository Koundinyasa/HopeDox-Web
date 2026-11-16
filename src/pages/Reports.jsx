import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  FiFileText,
  FiImage,
  FiMoreVertical,
  FiUploadCloud,
  FiDownload,
  FiEye,
  FiTrash2,
  FiShare2,
  FiEdit2,
  FiShield,
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import {
  Alert,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  PageHeader,
  Skeleton,
  Tabs,
  Tag,
} from '../components/ui';
import { reportService } from '../api/services';
import { REPORT_CATEGORIES, formatDate, formatSize } from '../utils/format';
import '../styles/pages/reports.css';

const TABS = [
  { value: 'all', label: 'All Reports' },
  { value: 'lab', label: 'Lab Tests' },
  { value: 'imaging', label: 'Imaging & Scans' },
  { value: 'prescription', label: 'Prescriptions' },
  { value: 'summary', label: 'Summaries' },
];

function RowMenu({ report, onView, onDownload, onRename, onShare, onDelete }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  return (
    <div className="menu-wrap" ref={ref}>
      <button
        className="icon-btn"
        aria-label={`Actions for ${report.name}`}
        onClick={() => setOpen((o) => !o)}
      >
        <FiMoreVertical />
      </button>
      {open && (
        <div className="menu">
          <button
            onClick={() => {
              setOpen(false);
              onView(report);
            }}
          >
            <FiEye /> View
          </button>
          <button
            onClick={() => {
              setOpen(false);
              onDownload(report);
            }}
          >
            <FiDownload /> Download
          </button>
          <button
            onClick={() => {
              setOpen(false);
              onRename(report);
            }}
          >
            <FiEdit2 /> Rename
          </button>
          <button
            onClick={() => {
              setOpen(false);
              onShare(report);
            }}
          >
            <FiShare2 /> Share
          </button>
          <button
            className="is-danger"
            onClick={() => {
              setOpen(false);
              onDelete(report);
            }}
          >
            <FiTrash2 /> Delete
          </button>
        </div>
      )}
    </div>
  );
}

export default function Reports() {
  const location = useLocation();
  const [tab, setTab] = useState('all');
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modals state
  const [notice, setNotice] = useState(
    location.state?.uploaded ? `${location.state.uploaded} report(s) uploaded successfully.` : ''
  );
  const [viewing, setViewing] = useState(null);
  const [deletingReport, setDeletingReport] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [renamingReport, setRenamingReport] = useState(null);
  const [newName, setNewName] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);

  const [sharingReport, setSharingReport] = useState(null);
  const [shareUserId, setShareUserId] = useState('1');
  const [sharePermission, setSharePermission] = useState('VIEW');
  const [isSharing, setIsSharing] = useState(false);

  // Fetch reports from API
  const loadReports = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await reportService.getMedicalReports({ page: 1, limit: 50 });
      const rawList = Array.isArray(res) ? res : res?.items || [];
      const normalized = rawList.map((r) => {
        const id = r.id || r.report_id;
        const name = r.report_name || r.name || 'Medical Report';
        const date = r.report_date || r.date || r.created_at || new Date().toISOString();
        const ext = name.split('.').pop()?.toUpperCase() || 'PDF';
        const fileType = ['PDF', 'JPG', 'JPEG', 'PNG', 'WEBP', 'DICOM'].includes(ext)
          ? ext
          : r.file_type || 'PDF';

        // Auto infer category from name if not specified
        const lowerName = name.toLowerCase();
        let cat = r.category || 'other';
        if (lowerName.includes('blood') || lowerName.includes('lab') || lowerName.includes('test')) {
          cat = 'lab';
        } else if (lowerName.includes('mri') || lowerName.includes('scan') || lowerName.includes('xray') || lowerName.includes('ct')) {
          cat = 'imaging';
        } else if (lowerName.includes('prescription') || lowerName.includes('rx')) {
          cat = 'prescription';
        }

        return {
          id,
          name,
          date,
          fileType,
          sizeBytes: r.file_size || r.sizeBytes || 1024 * 512,
          category: cat,
          url: r.file_url || r.fileUrl || r.url || null,
        };
      });
      setReports(normalized);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  const hasLoadedRef = useRef(false);

  useEffect(() => {
    if (hasLoadedRef.current) return;
    hasLoadedRef.current = true;
    loadReports();
  }, []);

  // Filter tabs
  const filteredReports = useMemo(() => {
    return reports.filter((r) => (tab === 'all' ? true : r.category === tab));
  }, [reports, tab]);

  const counts = useMemo(() => {
    const c = { all: reports.length };
    reports.forEach((r) => {
      c[r.category] = (c[r.category] || 0) + 1;
    });
    return c;
  }, [reports]);

  // Download Handler (Blob)
  const handleDownload = async (report) => {
    try {
      toast.loading(`Downloading ${report.name}...`, { id: 'downloading' });
      await reportService.downloadReportFile(report.id, report.name);
      toast.success(`Downloaded ${report.name}`, { id: 'downloading' });
    } catch (err) {
      toast.error(err.message || 'Could not download report file', { id: 'downloading' });
    }
  };

  // Delete Handler
  const handleDeleteSubmit = async () => {
    if (!deletingReport) return;
    setIsDeleting(true);
    try {
      await reportService.deleteMedicalReport(deletingReport.id);
      setReports((list) => list.filter((r) => r.id !== deletingReport.id));
      toast.success(`“${deletingReport.name}” deleted.`);
      setDeletingReport(null);
    } catch (err) {
      toast.error(err.message || 'Failed to delete report.');
    } finally {
      setIsDeleting(false);
    }
  };

  // Rename Handler
  const handleRenameSubmit = async (e) => {
    e.preventDefault();
    if (!renamingReport || !newName.trim()) return;
    setIsRenaming(true);
    try {
      await reportService.updateMedicalReport(renamingReport.id, {
        reportName: newName.trim(),
      });
      setReports((list) =>
        list.map((r) => (r.id === renamingReport.id ? { ...r, name: newName.trim() } : r))
      );
      toast.success('Report renamed successfully');
      setRenamingReport(null);
    } catch (err) {
      toast.error(err.message || 'Failed to rename report');
    } finally {
      setIsRenaming(false);
    }
  };

  // Share Handler
  const handleShareSubmit = async (e) => {
    e.preventDefault();
    if (!sharingReport) return;
    setIsSharing(true);
    try {
      await reportService.shareMedicalReport(sharingReport.id, {
        sharedWithUserId: Number(shareUserId),
        permissionCode: sharePermission,
      });
      toast.success(`Shared “${sharingReport.name}” successfully!`);
      setSharingReport(null);
    } catch (err) {
      toast.error(err.message || 'Could not share report');
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <div>
      <PageHeader
        back="/dashboard"
        title="My Medical Reports"
        subtitle="Secure repository of all your medical documents, lab tests and scans."
        actions={
          <Button as="link" to="/reports/upload" icon={<FiUploadCloud />}>
            Upload Reports
          </Button>
        }
      />

      {notice && (
        <Alert tone="success" onClose={() => setNotice('')}>
          {notice}
        </Alert>
      )}

      <Card className="reports">
        <Tabs
          tabs={TABS.map((t) => ({ ...t, count: counts[t.value] || 0 }))}
          value={tab}
          onChange={setTab}
        />

        {error ? (
          <ErrorState error={error} onRetry={loadReports} />
        ) : loading ? (
          <div className="stack" style={{ padding: 16 }}>
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} h={52} />
            ))}
          </div>
        ) : filteredReports.length === 0 ? (
          <EmptyState
            icon={<FiFileText />}
            title="No reports in this category"
            text="Upload lab tests, imaging scans or prescriptions to share with your doctors."
            action={
              <Button as="link" to="/reports/upload" icon={<FiUploadCloud />}>
                Upload Reports
              </Button>
            }
          />
        ) : (
          <ul className="report-list">
            <li className="report-list__head" aria-hidden="true">
              <span>Name</span>
              <span>Date</span>
              <span>Size</span>
              <span>Type</span>
              <span />
            </li>
            {filteredReports.map((r) => {
              const cat = REPORT_CATEGORIES[r.category] || REPORT_CATEGORIES.other;
              const isImg = ['JPG', 'JPEG', 'PNG', 'WEBP'].includes(r.fileType);

              return (
                <li key={r.id} className="report">
                  <button className="report__main" onClick={() => setViewing(r)}>
                    <span
                      className={`file-row__icon ${
                        isImg ? 'file-row__icon--img' : 'file-row__icon--pdf'
                      }`}
                    >
                      {isImg ? <FiImage /> : <FiFileText />}
                    </span>
                    <span className="grow">
                      <span className="report__name">{r.name}</span>
                      <span className="report__meta">
                        {formatDate(r.date)} · {r.fileType} · {formatSize(r.sizeBytes)}
                      </span>
                    </span>
                  </button>
                  <span className="report__col">{formatDate(r.date)}</span>
                  <span className="report__col">
                    {r.fileType} · {formatSize(r.sizeBytes)}
                  </span>
                  <span className="report__tag">
                    <Tag tone={cat.tone}>{cat.label}</Tag>
                  </span>
                  <RowMenu
                    report={r}
                    onView={setViewing}
                    onDownload={handleDownload}
                    onRename={(rep) => {
                      setRenamingReport(rep);
                      setNewName(rep.name);
                    }}
                    onShare={setSharingReport}
                    onDelete={setDeletingReport}
                  />
                </li>
              );
            })}
          </ul>
        )}

        <p className="secure-note secure-note--card">
          <FiShield /> Your reports are securely stored and encrypted. Doctors only receive access upon your confirmation.
        </p>
      </Card>

      {/* Delete Confirmation Modal */}
      <Modal
        open={!!deletingReport}
        onClose={() => setDeletingReport(null)}
        title="Delete Medical Report"
        size="sm"
        footer={
          <>
            <Button variant="soft" onClick={() => setDeletingReport(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={isDeleting} onClick={handleDeleteSubmit}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm">
          Are you sure you want to delete <strong>“{deletingReport?.name}”</strong>? This action
          cannot be undone.
        </p>
      </Modal>

      {/* Rename Modal */}
      <Modal
        open={!!renamingReport}
        onClose={() => setRenamingReport(null)}
        title="Rename Report"
        size="sm"
        footer={
          <>
            <Button variant="soft" onClick={() => setRenamingReport(null)}>
              Cancel
            </Button>
            <Button loading={isRenaming} onClick={handleRenameSubmit}>
              Save Name
            </Button>
          </>
        }
      >
        <form onSubmit={handleRenameSubmit} className="stack" style={{ gap: 12 }}>
          <Input
            label="Report Name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Enter report title"
            autoFocus
          />
        </form>
      </Modal>

      {/* Share Report Modal */}
      <Modal
        open={!!sharingReport}
        onClose={() => setSharingReport(null)}
        title={`Share “${sharingReport?.name || ''}”`}
        size="sm"
        footer={
          <>
            <Button variant="soft" onClick={() => setSharingReport(null)}>
              Cancel
            </Button>
            <Button loading={isSharing} onClick={handleShareSubmit}>
              Share Report
            </Button>
          </>
        }
      >
        <form onSubmit={handleShareSubmit} className="stack" style={{ gap: 14 }}>
          <p className="text-sm muted">
            Authorize a physician or care coordinator to view this report.
          </p>
          <div className="field">
            <span className="field__label">Recipient / Doctor ID</span>
            <input
              type="number"
              className="input"
              value={shareUserId}
              onChange={(e) => setShareUserId(e.target.value)}
              placeholder="User ID (e.g., 1)"
            />
          </div>
          <div className="field">
            <span className="field__label">Access Permission</span>
            <select
              className="input"
              value={sharePermission}
              onChange={(e) => setSharePermission(e.target.value)}
            >
              <option value="VIEW">View Only</option>
              <option value="DOWNLOAD">View & Download</option>
            </select>
          </div>
        </form>
      </Modal>

      {/* View / Download Modal */}
      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.name || 'Report Preview'}
        size="lg"
        footer={
          <>
            <Button variant="soft" onClick={() => setViewing(null)}>
              Close
            </Button>
            <Button icon={<FiDownload />} onClick={() => handleDownload(viewing)}>
              Download File
            </Button>
          </>
        }
      >
        {viewing && (
          <div className="stack" style={{ gap: 16 }}>
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong>{viewing.name}</strong>
                <p className="muted text-xs">
                  {viewing.fileType} · {formatSize(viewing.sizeBytes)} · Uploaded {formatDate(viewing.date)}
                </p>
              </div>
              <Tag tone="green">{viewing.category.toUpperCase()}</Tag>
            </div>

            {viewing.url ? (
              viewing.fileType === 'PDF' ? (
                <iframe title={viewing.name} src={viewing.url} className="report-viewer" />
              ) : (
                <img src={viewing.url} alt={viewing.name} className="report-viewer" />
              )
            ) : (
              <EmptyState
                icon={<FiFileText />}
                title="Direct Preview"
                text="Click the Download File button below to retrieve the encrypted file from the server."
                action={
                  <Button icon={<FiDownload />} onClick={() => handleDownload(viewing)}>
                    Download File
                  </Button>
                }
              />
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
