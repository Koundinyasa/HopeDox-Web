import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FiSearch, FiHeart, FiChevronDown, FiX, FiMapPin, FiAward, FiGlobe, FiDollarSign, FiMessageSquare } from 'react-icons/fi';
import { AiFillStar } from 'react-icons/ai';
import toast from 'react-hot-toast';
import { Avatar, Button, Card, EmptyState, ErrorState, Modal, PageHeader, Skeleton, Tag } from '../components/ui';
import { doctorService, patientService } from '../api/services';
import '../styles/pages/doctors.css';

const PAGE_SIZE = 12;

function useDebounced(value, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function Rating({ value, count }) {
  const numVal = Number(value) || 0;
  return (
    <span className="rating">
      <AiFillStar /> <strong>{numVal.toFixed(1)}</strong>{' '}
      {count !== undefined && <span className="muted">({count} reviews)</span>}
    </span>
  );
}

function DoctorCard({ d, onFavorite, onView, onBook }) {
  return (
    <Card className="doc">
      <div className="doc__top">
        <Avatar name={d.name} src={d.photoUrl} size={72} className="doc__avatar" />
        <div className="grow doc__info">
          <h3>{d.name}</h3>
          <p className="muted text-sm">{d.specialty}</p>
          <p className="muted text-sm">{d.hospital}{d.city ? `, ${d.city}` : ''}</p>
          <div className="row" style={{ gap: 8, alignItems: 'center', marginTop: 4 }}>
            <Rating value={d.rating} count={d.reviews} />
            {d.fee ? <Tag tone="green">₹{d.fee}</Tag> : null}
          </div>
        </div>
        <button
          className={`fav ${d.isFavorite ? 'is-on' : ''}`}
          onClick={() => onFavorite(d)}
          aria-pressed={d.isFavorite}
          aria-label={d.isFavorite ? 'Remove from favourites' : 'Add to favourites'}
        >
          <FiHeart />
        </button>
      </div>
      <div className="doc__actions">
        <Button variant="outline" size="sm" onClick={() => onView(d)}>
          View Profile
        </Button>
        <Button size="sm" onClick={() => onBook(d)}>
          Book Consultation
        </Button>
      </div>
    </Card>
  );
}

export default function FindDoctors() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  // Filters state
  const [specialtiesList, setSpecialtiesList] = useState([]);
  const [hospitalsList, setHospitalsList] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState(new Set());

  const [q, setQ] = useState(params.get('q') || '');
  const debouncedQ = useDebounced(q);
  const selectedSpecialty = params.get('specialty') || '';
  const selectedHospital = params.get('hospital') || '';

  const [rawDoctors, setRawDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Profile modal state
  const [profileDoctor, setProfileDoctor] = useState(null);
  const [doctorReviews, setDoctorReviews] = useState([]);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const hasLoadedRef = useRef(false);

  // Fetch all initial data once on mount
  useEffect(() => {
    if (hasLoadedRef.current) return;
    hasLoadedRef.current = true;

    setLoading(true);
    setError(null);

    Promise.allSettled([
      doctorService.getDoctors({ page: 1, limit: 100 }),
      doctorService.getSpecialties({ page: 1, limit: 100 }),
      doctorService.getHospitals({ page: 1, limit: 100 }),
      patientService.getFavoriteDoctors(),
    ]).then(([docRes, specRes, hospRes, favRes]) => {
      if (docRes.status === 'fulfilled') {
        const list = docRes.value?.items || (Array.isArray(docRes.value) ? docRes.value : []);
        setRawDoctors(list);
      } else {
        setError(docRes.reason);
      }

      if (specRes.status === 'fulfilled') {
        const specs = specRes.value?.items || (Array.isArray(specRes.value) ? specRes.value : []);
        setSpecialtiesList(specs);
      }

      if (hospRes.status === 'fulfilled') {
        const hosps = hospRes.value?.items || (Array.isArray(hospRes.value) ? hospRes.value : []);
        setHospitalsList(hosps);
      }

      if (favRes.status === 'fulfilled') {
        const favs = favRes.value?.items || (Array.isArray(favRes.value) ? favRes.value : []);
        const ids = new Set(favs.map((f) => String(f.id || f.doctor_id || f.doctorId)));
        setFavoriteIds(ids);
      }

      setLoading(false);
    });
  }, []);

  const fetchDoctors = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await doctorService.getDoctors({ page: 1, limit: 100 });
      const list = res?.items || (Array.isArray(res) ? res : []);
      setRawDoctors(list);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  // Sync search param to URL
  useEffect(() => {
    const next = new URLSearchParams(params);
    if (debouncedQ) next.set('q', debouncedQ);
    else next.delete('q');
    if (next.toString() !== params.toString()) {
      setParams(next, { replace: true });
    }
  }, [debouncedQ]);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  // Normalize doctor item
  const normalizedDoctors = useMemo(() => {
    return rawDoctors.map((d) => {
      const id = String(d.doctor_id || d.id || d.doctorId);
      return {
        id,
        doctorId: id,
        name: d.full_name || d.fullName || d.name || 'Doctor',
        specialty:
          d.specialty ||
          d.specialty_name ||
          d.qualification ||
          'Specialist',
        hospital: d.hospital || d.hospital_name || 'HopeDox Partner Hospital',
        city: d.city || 'Bangalore',
        rating: Number(d.rating || d.avg_rating || 4.8),
        reviews: Number(d.reviews_count || d.review_count || d.reviews || 0),
        experienceYears: d.experience_years || d.experienceYears || 5,
        fee: d.consultation_fee || d.consultationFee || 500,
        about:
          d.about ||
          `${d.full_name || d.name || 'This doctor'} is an experienced healthcare specialist committed to personalized medical care.`,
        photoUrl: d.photo_url || d.photoUrl || '',
        isFavorite: favoriteIds.has(id),
      };
    });
  }, [rawDoctors, favoriteIds]);

  // Filtered doctors
  const filteredDoctors = useMemo(() => {
    return normalizedDoctors.filter((doc) => {
      if (debouncedQ) {
        const query = debouncedQ.toLowerCase();
        const matchesName = doc.name.toLowerCase().includes(query);
        const matchesSpecialty = doc.specialty.toLowerCase().includes(query);
        const matchesHospital = doc.hospital.toLowerCase().includes(query);
        const matchesAbout = doc.about.toLowerCase().includes(query);
        if (!matchesName && !matchesSpecialty && !matchesHospital && !matchesAbout) {
          return false;
        }
      }
      if (selectedSpecialty) {
        const docSpec = doc.specialty.toLowerCase();
        const querySpec = selectedSpecialty.toLowerCase();
        if (!docSpec.includes(querySpec)) return false;
      }
      if (selectedHospital) {
        const docHosp = doc.hospital.toLowerCase();
        const queryHosp = selectedHospital.toLowerCase();
        if (!docHosp.includes(queryHosp)) return false;
      }
      return true;
    });
  }, [normalizedDoctors, debouncedQ, selectedSpecialty, selectedHospital]);

  // Toggle favorite
  const toggleFavorite = async (d) => {
    const isCurrentlyFav = favoriteIds.has(d.id);
    const newFavorites = new Set(favoriteIds);

    if (isCurrentlyFav) {
      newFavorites.delete(d.id);
      setFavoriteIds(newFavorites);
      try {
        await patientService.removeFavoriteDoctor(d.id);
        toast.success(`Removed ${d.name} from favorites`);
      } catch (err) {
        newFavorites.add(d.id);
        setFavoriteIds(new Set(newFavorites));
        toast.error('Failed to remove favorite');
      }
    } else {
      newFavorites.add(d.id);
      setFavoriteIds(newFavorites);
      try {
        await patientService.addFavoriteDoctor(d.id);
        toast.success(`Saved ${d.name} to favorites`);
      } catch (err) {
        newFavorites.delete(d.id);
        setFavoriteIds(new Set(newFavorites));
        toast.error('Failed to add favorite');
      }
    }
  };

  // Open doctor profile modal & fetch reviews
  const openProfile = async (d) => {
    setProfileDoctor(d);
    setLoadingProfile(true);
    setDoctorReviews([]);
    try {
      const [detailRes, reviewsRes] = await Promise.allSettled([
        doctorService.getDoctorById(d.id),
        doctorService.getDoctorReviews(d.id),
      ]);
      if (detailRes.status === 'fulfilled' && detailRes.value) {
        const detail = detailRes.value;
        setProfileDoctor((prev) => ({
          ...prev,
          name: detail.full_name || detail.name || prev.name,
          about: detail.about || prev.about,
          experienceYears: detail.experience_years || prev.experienceYears,
          fee: detail.consultation_fee || prev.fee,
        }));
      }
      if (reviewsRes.status === 'fulfilled' && reviewsRes.value) {
        const revs = Array.isArray(reviewsRes.value)
          ? reviewsRes.value
          : reviewsRes.value?.items || [];
        setDoctorReviews(revs);
      }
    } catch {
      // ignore
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!profileDoctor) return;
    setSubmittingReview(true);
    try {
      await doctorService.submitDoctorReview(profileDoctor.id, {
        rating: Number(reviewRating),
        appointmentId: 1, // Fallback/default consultation ref
        reviewText: reviewText.trim() || undefined,
      });
      toast.success('Thank you for submitting your review!');
      setReviewText('');
      // Reload reviews
      const revsRes = await doctorService.getDoctorReviews(profileDoctor.id);
      const revs = Array.isArray(revsRes) ? revsRes : revsRes?.items || [];
      setDoctorReviews(revs);
    } catch (err) {
      toast.error(err.message || 'Could not submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const book = (d) => navigate(`/consultations/new?doctorId=${d.id}`);

  const activeFilterCount = (selectedSpecialty ? 1 : 0) + (selectedHospital ? 1 : 0);

  return (
    <div>
      <PageHeader
        title="Find the Right Doctor"
        subtitle="Connect with experienced and trusted specialists for your condition."
      />

      {/* Search Bar */}
      <div className="search-bar">
        <div className="input input--icon search-bar__input">
          <span className="input__icon">
            <FiSearch />
          </span>
          <input
            type="search"
            placeholder="Search by condition, specialty or doctor name…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search doctors"
          />
        </div>
        <Button
          className="search-bar__btn"
          aria-label="Search"
          icon={<FiSearch />}
          onClick={() => setQ((v) => v.trim())}
        />
      </div>

      {/* Filters */}
      <div className="filters" role="group" aria-label="Filters">
        <label className={`chip-select ${selectedSpecialty ? 'is-active' : ''}`}>
          <span className="sr-only">Specialty</span>
          <select
            value={selectedSpecialty}
            onChange={(e) => setFilter('specialty', e.target.value)}
          >
            <option value="">All Specialties</option>
            {specialtiesList.map((s) => {
              const name = s.name || s.specialty_name || s.title || String(s);
              return (
                <option key={s.id || s.specialty_id || name} value={name}>
                  {name}
                </option>
              );
            })}
          </select>
          <FiChevronDown />
        </label>

        <label className={`chip-select ${selectedHospital ? 'is-active' : ''}`}>
          <span className="sr-only">Hospital</span>
          <select
            value={selectedHospital}
            onChange={(e) => setFilter('hospital', e.target.value)}
          >
            <option value="">All Hospitals</option>
            {hospitalsList.map((h) => {
              const name = h.name || h.hospital_name || String(h);
              return (
                <option key={h.id || h.hospital_id || name} value={name}>
                  {name}
                </option>
              );
            })}
          </select>
          <FiChevronDown />
        </label>

        {activeFilterCount > 0 && (
          <button
            className="chip-clear"
            onClick={() => setParams(debouncedQ ? { q: debouncedQ } : {}, { replace: true })}
          >
            <FiX /> Clear filters
          </button>
        )}
      </div>

      {!loading && !error && (
        <p className="muted text-sm results-count">
          {filteredDoctors.length} doctor{filteredDoctors.length === 1 ? '' : 's'} found
        </p>
      )}

      {error ? (
        <ErrorState error={error} onRetry={fetchDoctors} />
      ) : loading ? (
        <div className="doc-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} h={170} r={18} />
          ))}
        </div>
      ) : filteredDoctors.length === 0 ? (
        <EmptyState
          icon={<FiSearch />}
          title="No doctors match your search"
          text="Try a different condition, doctor name or clear the selected filters."
        />
      ) : (
        <div className="doc-grid">
          {filteredDoctors.map((d) => (
            <DoctorCard
              key={d.id}
              d={d}
              onFavorite={toggleFavorite}
              onView={openProfile}
              onBook={book}
            />
          ))}
        </div>
      )}

      {/* Doctor Profile Modal */}
      <Modal
        open={!!profileDoctor}
        onClose={() => setProfileDoctor(null)}
        title="Doctor Profile"
        size="md"
        footer={
          profileDoctor && (
            <>
              <Button variant="soft" onClick={() => setProfileDoctor(null)}>
                Close
              </Button>
              <Button onClick={() => book(profileDoctor)}>Book Consultation</Button>
            </>
          )
        }
      >
        {profileDoctor && (
          <div className="profile stack" style={{ gap: 20 }}>
            <div className="row" style={{ gap: 16, alignItems: 'center' }}>
              <Avatar name={profileDoctor.name} src={profileDoctor.photoUrl} size={84} />
              <div>
                <h3 style={{ fontSize: 'var(--fs-xl)' }}>{profileDoctor.name}</h3>
                <p className="muted">{profileDoctor.specialty}</p>
                <Rating value={profileDoctor.rating} count={profileDoctor.reviews} />
              </div>
            </div>

            <div className="profile__facts">
              <span>
                <FiMapPin /> {profileDoctor.hospital}, {profileDoctor.city}
              </span>
              {profileDoctor.experienceYears && (
                <span>
                  <FiAward /> {profileDoctor.experienceYears}+ years experience
                </span>
              )}
              {profileDoctor.fee && (
                <span>
                  <FiDollarSign /> Consultation Fee: ₹{profileDoctor.fee}
                </span>
              )}
            </div>

            {profileDoctor.about && <p className="text-sm">{profileDoctor.about}</p>}

            {/* Patient Reviews Section */}
            <div className="stack" style={{ gap: 12, borderTop: '1px solid var(--border)', paddingTop: 16 }}>
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <h4 style={{ margin: 0, fontSize: 16 }}>Patient Reviews & Ratings</h4>
                <Tag tone="green">
                  {doctorReviews.length} {doctorReviews.length === 1 ? 'Review' : 'Reviews'}
                </Tag>
              </div>

              {loadingProfile ? (
                <Skeleton h={60} />
              ) : doctorReviews.length === 0 ? (
                <p className="muted text-sm">No reviews submitted yet for this doctor.</p>
              ) : (
                <div className="stack" style={{ gap: 10, maxHeight: 180, overflowY: 'auto' }}>
                  {doctorReviews.map((r, i) => (
                    <div
                      key={r.id || i}
                      style={{
                        padding: '10px 12px',
                        background: 'var(--surface-muted, #f8faf8)',
                        borderRadius: 10,
                      }}
                    >
                      <div className="row" style={{ justifyContent: 'space-between' }}>
                        <span className="text-sm font-semibold">{r.patientName || 'Patient'}</span>
                        <Rating value={r.rating || 5} />
                      </div>
                      {r.reviewText && (
                        <p className="text-xs muted" style={{ marginTop: 4 }}>
                          {r.reviewText}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Leave a quick review form */}
              <form onSubmit={handleReviewSubmit} className="stack" style={{ gap: 8, marginTop: 8 }}>
                <span className="text-xs font-semibold">Leave feedback for this doctor:</span>
                <div className="row" style={{ gap: 10, alignItems: 'center' }}>
                  <select
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="input"
                    style={{ width: 'auto', padding: '6px 10px', fontSize: 13 }}
                  >
                    <option value={5}>5 Stars - Excellent</option>
                    <option value={4}>4 Stars - Very Good</option>
                    <option value={3}>3 Stars - Good</option>
                    <option value={2}>2 Stars - Fair</option>
                    <option value={1}>1 Star - Poor</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Write a brief comment (optional)..."
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    className="input grow"
                    style={{ padding: '6px 12px', fontSize: 13 }}
                  />
                  <Button size="sm" type="submit" loading={submittingReview}>
                    Submit
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
