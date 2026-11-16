import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiArrowLeft,
  FiPhone,
  FiVideo,
  FiPaperclip,
  FiSend,
  FiCheck,
  FiCheckCircle,
  FiSmile,
  FiInfo,
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import { Avatar, Button, Card, ErrorState, Loader, Modal, Tag } from '../components/ui';
import { caseService, reportService } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { formatTime, formatDate } from '../utils/format';
import '../styles/pages/care.css';

const POLL_INTERVAL_MS = 4000;

function dayLabel(iso) {
  if (!iso) return 'Today';
  const d = new Date(iso);
  const today = new Date();
  const y = new Date();
  y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return formatDate(iso);
}

export default function CareCoordinator() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [activeCase, setActiveCase] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);

  const listRef = useRef(null);
  const fileRef = useRef(null);
  const taRef = useRef(null);

  const coordinator = {
    name: 'Anita Sharma',
    role: 'Senior Care Coordinator',
    online: true,
    photoUrl: '',
    phone: '+919876543210',
  };

  // 1. Initialize or fetch existing active case
  const initChat = async () => {
    setLoading(true);
    setError(null);
    try {
      const casesRes = await caseService.getCases({ page: 1, limit: 10 });
      const caseList = Array.isArray(casesRes) ? casesRes : casesRes?.items || [];
      let currentCase = caseList[0];

      if (!currentCase) {
        // Create new support case if none exists
        currentCase = await caseService.createCase({
          subject: 'Medical Evaluation Support',
          description: 'Patient inquiry regarding healthcare journey and treatment options',
          priority: 'HIGH',
        });
      }

      setActiveCase(currentCase);
      const caseId = currentCase.id || currentCase.case_id;

      // Fetch messages for this case
      if (caseId) {
        const msgRes = await caseService.getCaseMessages(caseId);
        const rawMsgs = Array.isArray(msgRes) ? msgRes : msgRes?.items || [];
        setMessages(normalizeMessages(rawMsgs, user));
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  const normalizeMessages = (list, currentUser) => {
    return list.map((m) => {
      const id = m.id || m.message_id || `m-${Math.random()}`;
      const msgText = m.messageText || m.message_text || m.text || m.content || '';
      const senderType = String(m.senderType || m.sender_type || '').toUpperCase();
      const isMine =
        senderType === 'PATIENT' ||
        m.senderId === currentUser?.id ||
        m.from === 'patient' ||
        (!senderType && !m.from);

      return {
        id,
        text: msgText,
        from: isMine ? 'patient' : 'coordinator',
        sentAt: m.sentAt || m.created_at || m.createdAt || new Date().toISOString(),
        status: m.status || 'read',
      };
    });
  };

  const hasLoadedRef = useRef(false);

  useEffect(() => {
    if (hasLoadedRef.current) return;
    hasLoadedRef.current = true;
    initChat();
  }, []);

  // Refresh messages manually on demand
  const refreshMessages = async () => {
    const caseId = activeCase?.id || activeCase?.case_id;
    if (!caseId) return;
    try {
      const msgRes = await caseService.getCaseMessages(caseId);
      const rawMsgs = Array.isArray(msgRes) ? msgRes : msgRes?.items || [];
      setMessages(normalizeMessages(rawMsgs, user));
      toast.success('Chat refreshed');
    } catch {
      // ignore
    }
  };

  // Auto-scroll chat list
  useLayoutEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, typing]);

  const autoGrow = (el) => {
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  };

  // Send message
  const handleSend = async (e) => {
    e?.preventDefault();
    const body = text.trim();
    if (!body || sending || !activeCase) return;

    const caseId = activeCase.id || activeCase.case_id;
    const tempId = `tmp-${Date.now()}`;
    const tempMsg = {
      id: tempId,
      from: 'patient',
      text: body,
      sentAt: new Date().toISOString(),
      status: 'sending',
    };

    setMessages((m) => [...m, tempMsg]);
    setText('');
    if (taRef.current) taRef.current.style.height = 'auto';
    setSending(true);

    try {
      const res = await caseService.sendCaseMessage(caseId, { messageText: body });
      const savedId = res?.id || res?.message_id || tempId;
      setMessages((m) =>
        m.map((x) => (x.id === tempId ? { ...x, id: savedId, status: 'sent' } : x))
      );

      // Coordinator response feedback
      setTyping(true);
      setTimeout(() => setTyping(false), 5000);
    } catch (err) {
      toast.error(err.message || 'Message could not be sent');
      setMessages((m) =>
        m.map((x) => (x.id === tempId ? { ...x, status: 'failed' } : x))
      );
    } finally {
      setSending(false);
    }
  };

  // Attach report
  const handleAttach = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      toast.loading(`Uploading ${file.name}...`, { id: 'attach' });
      const res = await reportService.uploadMedicalReport({
        file,
        reportName: file.name,
        reportDate: new Date().toISOString().slice(0, 10),
      });
      toast.success(`Attached ${file.name}`, { id: 'attach' });
      setText((t) => `${t ? `${t} ` : ''}[Report uploaded: ${file.name}]`);
    } catch (err) {
      toast.error(err.message || 'Failed to upload report', { id: 'attach' });
    }
  };

  // Toggle case status
  const handleStatusToggle = async () => {
    if (!activeCase) return;
    const caseId = activeCase.id || activeCase.case_id;
    const currentStatus = String(activeCase.status || 'OPEN').toUpperCase();
    const nextStatus = currentStatus === 'RESOLVED' ? 'OPEN' : 'RESOLVED';

    setStatusUpdating(true);
    try {
      await caseService.updateCaseStatus(caseId, { status: nextStatus });
      setActiveCase((prev) => ({ ...prev, status: nextStatus }));
      toast.success(`Case marked as ${nextStatus}`);
    } catch (err) {
      toast.error(err.message || 'Failed to update case status');
    } finally {
      setStatusUpdating(false);
    }
  };

  if (loading) return <Loader block label="Connecting you to your Care Coordinator…" />;
  if (error) return <ErrorState error={error} onRetry={initChat} />;

  let lastDay = '';
  const caseStatus = String(activeCase?.status || 'OPEN').toUpperCase();

  return (
    <Card className="chat">
      <header className="chat__head">
        <button
          className="page-header__back"
          onClick={() => navigate(-1)}
          aria-label="Go back"
        >
          <FiArrowLeft />
        </button>
        <Avatar
          name={coordinator.name}
          src={coordinator.photoUrl}
          size={48}
          online={coordinator.online}
        />
        <div className="grow chat__who">
          <strong>{coordinator.name}</strong>
          <span className="muted text-xs">{coordinator.role}</span>
          <span className={`chat__status ${coordinator.online ? 'is-online' : ''}`}>
            {coordinator.online ? 'Online · Typically replies in 5m' : 'Away'}
          </span>
        </div>

        <div className="row" style={{ gap: 8, alignItems: 'center' }}>
          <Tag tone={caseStatus === 'RESOLVED' ? 'green' : 'blue'}>
            Case #{activeCase?.id || activeCase?.case_id || '1'} · {caseStatus}
          </Tag>
          <Button
            size="sm"
            variant="ghost"
            loading={statusUpdating}
            onClick={handleStatusToggle}
          >
            {caseStatus === 'RESOLVED' ? 'Reopen' : 'Resolve'}
          </Button>
          <a
            className="chat__call"
            href={`tel:${coordinator.phone.replace(/\s/g, '')}`}
            aria-label="Call coordinator"
          >
            <FiPhone />
          </a>
          <button
            className="chat__call"
            aria-label="Book consultation"
            onClick={() => navigate('/consultations/new')}
          >
            <FiVideo />
          </button>
        </div>
      </header>

      <div className="chat__list" ref={listRef} aria-live="polite">
        {messages.length === 0 ? (
          <div
            style={{
              padding: '32px 16px',
              textAlign: 'center',
              color: 'var(--text-muted, #68796d)',
            }}
          >
            <FiCheckCircle style={{ fontSize: 32, marginBottom: 8, color: 'var(--primary)' }} />
            <p>
              Hi {user?.fullName || 'there'}, I am Anita, your HopeDox Care Coordinator.
            </p>
            <p className="text-xs">
              Feel free to ask about specialist recommendations, consultations, or upload reports
              here.
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const day = dayLabel(m.sentAt);
            const showDay = day !== lastDay;
            lastDay = day;
            const mine = m.from === 'patient';

            return (
              <div key={m.id}>
                {showDay && (
                  <div className="chat__day">
                    <span>{day}</span>
                  </div>
                )}
                <div className={`msg ${mine ? 'msg--me' : ''}`}>
                  {!mine && (
                    <Avatar
                      name={coordinator.name}
                      src={coordinator.photoUrl}
                      size={30}
                    />
                  )}
                  <div className="msg__bubble">
                    <p>{m.text}</p>
                    <span className="msg__meta">
                      {formatTime(m.sentAt)}
                      {mine &&
                        (m.status === 'failed' ? (
                          <em className="msg__failed">Not sent</em>
                        ) : (
                          <span
                            className={`msg__tick ${
                              m.status === 'read' ? 'is-read' : ''
                            }`}
                          >
                            <FiCheck />
                            {m.status === 'read' && <FiCheck />}
                          </span>
                        ))}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}

        {typing && (
          <div className="msg">
            <Avatar name={coordinator.name} src={coordinator.photoUrl} size={30} />
            <div
              className="msg__bubble msg__typing"
              aria-label={`${coordinator.name} is typing`}
            >
              <span />
              <span />
              <span />
            </div>
          </div>
        )}
      </div>

      <form className="chat__composer" onSubmit={handleSend}>
        <button type="button" className="icon-btn" aria-label="Emoji">
          <FiSmile />
        </button>
        <textarea
          ref={taRef}
          rows={1}
          placeholder={`Message ${coordinator.name.split(' ')[0]}…`}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            autoGrow(e.target);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          aria-label="Type your message"
        />
        <button
          type="button"
          className="icon-btn"
          aria-label="Attach a file"
          onClick={() => fileRef.current?.click()}
        >
          <FiPaperclip />
        </button>
        <input
          ref={fileRef}
          type="file"
          hidden
          accept=".pdf,.jpg,.jpeg,.png,.dcm"
          onChange={handleAttach}
        />
        <button
          type="submit"
          className="chat__send"
          aria-label="Send message"
          disabled={!text.trim() || sending}
        >
          <FiSend />
        </button>
      </form>
    </Card>
  );
}
