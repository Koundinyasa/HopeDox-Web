import { useEffect, useRef, useState } from 'react';
import {
  FiChevronRight,
  FiFileText,
  FiUsers,
  FiUpload,
  FiCheckCircle,
  FiCalendar,
  FiGlobe,
  FiClock,
} from 'react-icons/fi';
import {
  MdOutlineFlight,
  MdOutlineDirectionsCar,
  MdOutlineHotel,
  MdOutlineAssignmentInd,
} from 'react-icons/md';
import toast from 'react-hot-toast';
import {
  Alert,
  Button,
  Card,
  EmptyState,
  ErrorState,
  IconBubble,
  Input,
  Modal,
  PageHeader,
  Skeleton,
  Tag,
  Textarea,
} from '../components/ui';
import { TravelScene } from '../components/illustrations';
import { travelService } from '../api/services';
import { formatDate } from '../utils/format';
import '../styles/pages/travel.css';

const DEFAULT_SERVICES = [
  {
    id: 'visa',
    title: 'Medical Visa Invitation & Assistance',
    description: 'Get hospital visa invitation letters and priority embassy documentation support.',
    icon: <MdOutlineAssignmentInd />,
  },
  {
    id: 'travel',
    title: 'Flight Itinerary & Travel Booking',
    description: 'Assistance booking patient-friendly flight connections with stretcher or wheelchair options.',
    icon: <MdOutlineFlight />,
  },
  {
    id: 'pickup',
    title: 'Airport Transfer & Medical Ambulance',
    description: '24/7 dedicated airport greeting, private transport or ambulance to your hospital.',
    icon: <MdOutlineDirectionsCar />,
  },
  {
    id: 'stay',
    title: 'Hospital-Adjacent Accommodation',
    description: 'Curated hotels and serviced guest houses with sanitized kitchens and accessibility.',
    icon: <MdOutlineHotel />,
  },
  {
    id: 'local',
    title: 'Language Interpreter & Concierge',
    description: 'Dedicated multi-lingual coordinator assisting you at doctor visits and city navigation.',
    icon: <FiUsers />,
  },
];

const STATUS_TONES = {
  PENDING: 'orange',
  Pending: 'orange',
  IN_PROGRESS: 'blue',
  Approved: 'green',
  APPROVED: 'green',
  COMPLETED: 'green',
  REJECTED: 'red',
};

export default function TravelSupport() {
  const [services, setServices] = useState(DEFAULT_SERVICES);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal: New Request
  const [activeService, setActiveService] = useState(null);
  const [form, setForm] = useState({
    destinationCountryText: 'India',
    preferredTravelDate: '',
    visaRequired: true,
    notes: '',
  });
  const [sending, setSending] = useState(false);

  // Modal: Upload Document to Request
  const [selectedRequestForDoc, setSelectedRequestForDoc] = useState(null);
  const [docFile, setDocFile] = useState(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [svcRes, reqRes] = await Promise.allSettled([
        travelService.getTravelServices({ page: 1, limit: 10 }),
        travelService.getTravelRequests({ page: 1, limit: 20 }),
      ]);

      if (svcRes.status === 'fulfilled') {
        const list = Array.isArray(svcRes.value) ? svcRes.value : svcRes.value?.items || [];
        if (list.length > 0) {
          setServices(
            list.map((s) => ({
              ...s,
              icon: <MdOutlineFlight />,
            }))
          );
        }
      }

      if (reqRes.status === 'fulfilled') {
        const reqList = Array.isArray(reqRes.value) ? reqRes.value : reqRes.value?.items || [];
        setRequests(reqList);
      }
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
    loadData();
  }, []);

  const openModal = (svc) => {
    setActiveService(svc);
    const d = new Date();
    d.setDate(d.getDate() + 7);
    setForm({
      destinationCountryText: 'India',
      preferredTravelDate: d.toISOString().slice(0, 10),
      visaRequired: true,
      notes: svc ? `Assistance requested for: ${svc.title}` : '',
    });
  };

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await travelService.createTravelRequest({
        destinationCountryText: form.destinationCountryText.trim() || 'India',
        preferredTravelDate: form.preferredTravelDate || undefined,
        visaRequired: Boolean(form.visaRequired),
        notes: form.notes.trim() || undefined,
      });

      toast.success('Travel assistance request submitted successfully!');
      setActiveService(null);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Could not submit travel request');
    } finally {
      setSending(false);
    }
  };

  const handleDocUploadSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRequestForDoc || !docFile) return;
    setUploadingDoc(true);
    try {
      const id = selectedRequestForDoc.id || selectedRequestForDoc.request_id;
      await travelService.uploadTravelDocument(id, docFile);
      toast.success('Travel document uploaded successfully!');
      setSelectedRequestForDoc(null);
      setDocFile(null);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to upload travel document');
    } finally {
      setUploadingDoc(false);
    }
  };

  return (
    <div>
      <PageHeader
        back="/dashboard"
        title="Travel & Visa Concierge"
        subtitle="End-to-end medical travel assistance, visa guidance, and ground coordination."
        actions={
          <Button onClick={() => openModal(null)}>Request Travel Help</Button>
        }
      />

      <div className="travel">
        <Card className="travel__list">
          <h3 style={{ margin: '0 0 16px 0', fontSize: 18 }}>Available Concierge Services</h3>
          {error ? (
            <ErrorState error={error} onRetry={loadData} />
          ) : loading ? (
            <div className="stack" style={{ padding: 16 }}>
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} h={54} />
              ))}
            </div>
          ) : (
            <ul>
              {services.map((s, idx) => (
                <li key={s.id || idx}>
                  <button className="svc" onClick={() => openModal(s)}>
                    <IconBubble size={48}>{s.icon || <MdOutlineFlight />}</IconBubble>
                    <span className="grow">
                      <strong>{s.title || s.name}</strong>
                      <span className="muted text-sm">{s.description}</span>
                    </span>
                    <FiChevronRight className="svc__chev" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="travel__banner">
          <TravelScene />
          <div className="travel__banner-copy">
            <h2>Travel with Complete Peace of Mind</h2>
            <p>
              From official medical visa invitation letters to personal airport pickup and hospital
              escorts, your dedicated HopeDox care team arranges everything.
            </p>
            <Button variant="white" size="sm" onClick={() => openModal(services[0])}>
              Start with visa assistance
            </Button>
          </div>
        </div>
      </div>

      {/* Active Travel Requests Section */}
      <div style={{ marginTop: 32 }}>
        <h3 style={{ marginBottom: 16, fontSize: 18 }}>Your Travel Requests</h3>
        {requests.length === 0 ? (
          <Card style={{ padding: 24 }}>
            <EmptyState
              icon={<MdOutlineFlight />}
              title="No active travel requests"
              text="Need help booking flights, getting an Indian medical visa, or arranging hotel stay? Submit a request above."
              action={
                <Button onClick={() => openModal(null)}>Request Travel Assistance</Button>
              }
            />
          </Card>
        ) : (
          <div className="stack" style={{ gap: 12 }}>
            {requests.map((r) => {
              const id = r.id || r.request_id;
              const country = r.destinationCountryText || r.destination_country || 'India';
              const date = r.preferredTravelDate || r.preferred_travel_date;
              const status = r.status || 'PENDING';

              return (
                <Card key={id} style={{ padding: 20 }}>
                  <div
                    className="row"
                    style={{
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 12,
                    }}
                  >
                    <div className="row" style={{ gap: 16, alignItems: 'center' }}>
                      <IconBubble size={48}>
                        <MdOutlineFlight />
                      </IconBubble>
                      <div>
                        <strong>Destination: {country}</strong>
                        <div className="row" style={{ gap: 12, marginTop: 4 }}>
                          {date && (
                            <span className="muted text-xs">
                              <FiCalendar /> Travel: {formatDate(date)}
                            </span>
                          )}
                          <span className="muted text-xs">
                            <FiGlobe /> Visa Required: {r.visaRequired !== false ? 'Yes' : 'No'}
                          </span>
                        </div>
                        {r.notes && (
                          <p className="text-xs muted" style={{ marginTop: 6 }}>
                            Notes: {r.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="row" style={{ gap: 12, alignItems: 'center' }}>
                      <Tag tone={STATUS_TONES[status] || 'grey'}>{status}</Tag>
                      <Button
                        size="sm"
                        variant="outline"
                        icon={<FiUpload />}
                        onClick={() => {
                          setSelectedRequestForDoc(r);
                          setDocFile(null);
                        }}
                      >
                        Upload Document
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Submit Assistance Request Modal */}
      <Modal
        open={!!activeService}
        onClose={() => setActiveService(null)}
        title={activeService?.title || 'Request Medical Travel Concierge'}
        size="md"
      >
        <form className="stack" style={{ gap: 16 }} onSubmit={handleRequestSubmit}>
          <p className="muted text-sm">
            {activeService?.description ||
              'Provide your destination and dates. Your HopeDox care coordinator will prepare and send an invitation or booking plan.'}
          </p>

          <div className="form-grid-2">
            <Input
              label="Destination Country"
              value={form.destinationCountryText}
              onChange={(e) => setForm({ ...form, destinationCountryText: e.target.value })}
              placeholder="e.g. India"
              required
            />
            <Input
              label="Preferred Travel Date"
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              value={form.preferredTravelDate}
              onChange={(e) => setForm({ ...form, preferredTravelDate: e.target.value })}
            />
          </div>

          <label className="row" style={{ gap: 10, alignItems: 'center', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={form.visaRequired}
              onChange={(e) => setForm({ ...form, visaRequired: e.target.checked })}
              style={{ width: 18, height: 18 }}
            />
            <span className="text-sm font-semibold">I require Medical Visa assistance from HopeDox</span>
          </label>

          <Textarea
            label="Special Needs & Notes"
            placeholder="E.g. Wheelchair assistance, airport stretcher, dietary restrictions, preferred hotel near hospital..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />

          <Button type="submit" size="lg" block loading={sending}>
            Submit Assistance Request
          </Button>
        </form>
      </Modal>

      {/* Upload Document Modal */}
      <Modal
        open={!!selectedRequestForDoc}
        onClose={() => setSelectedRequestForDoc(null)}
        title="Upload Travel Document"
        size="sm"
        footer={
          <>
            <Button variant="soft" onClick={() => setSelectedRequestForDoc(null)}>
              Cancel
            </Button>
            <Button
              loading={uploadingDoc}
              disabled={!docFile}
              onClick={handleDocUploadSubmit}
            >
              Upload Document
            </Button>
          </>
        }
      >
        <div className="stack" style={{ gap: 14 }}>
          <p className="text-sm muted">
            Upload your passport copy, flight ticket, or visa application copy for request #
            {selectedRequestForDoc?.id || selectedRequestForDoc?.request_id}.
          </p>
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            className="input"
            onChange={(e) => setDocFile(e.target.files?.[0] || null)}
          />
        </div>
      </Modal>
    </div>
  );
}
