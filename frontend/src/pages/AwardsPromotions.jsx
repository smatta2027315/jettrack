// Purpose: View and maintain cadet promotion history, current rank, and awards.
import { useEffect, useState } from "react";
import { useAuth } from "../AuthContext";
import { cadetRanks } from "../cadetOptions";
import AppSidebar from "../components/AppSidebar";
import PageHeader from "../components/PageHeader";
import PageNotice from "../components/PageNotice";
import "./AwardsPromotions.css";

const CUSTOM_AWARD = "__custom__";
const today = () => new Date().toISOString().slice(0, 10);
const ribbonOptions = [
  "Academic Ribbon",
  "Achievement Ribbon",
  "Activities Ribbon",
  "Attendance Ribbon",
  "Cadet Humanitarian Award",
  "Color Guard Ribbon",
  "Community Service with Excellence Award",
  "Distinguished Unit Award",
  "Drill Competition Ribbon",
  "Good Conduct Ribbon",
  "Health and Wellness Ribbon",
  "Leadership Ribbon",
  "Leadership School Ribbon",
  "Marksmanship Ribbon",
  "Outstanding Flight Award",
  "Outstanding Organization Award",
  "Parades Ribbon",
  "Recruiting Ribbon",
  "Service Ribbon",
  "Special Teams Ribbon",
  "Superior Performance Ribbon",
];

export default function AwardsPromotions() {
  // Track role permissions, selected cadet, persisted records, and editable drafts.
  const { user } = useAuth();
  const canEdit = ["Instructor", "Cadet Leader"].includes(user?.role);
  const canView = canEdit || user?.role === "Cadet";

  const [cadets, setCadets] = useState([]);
  const [selectedID, setSelectedID] = useState("");
  const [records, setRecords] = useState(null);
  const [draftPromotions, setDraftPromotions] = useState([]);
  const [draftAwards, setDraftAwards] = useState([]);
  const [selectedRank, setSelectedRank] = useState("");
  const [promotionDate, setPromotionDate] = useState(today());
  const [currentRankDraft, setCurrentRankDraft] = useState("");
  const [selectedRibbon, setSelectedRibbon] = useState("");
  const [customAwardName, setCustomAwardName] = useState("");
  const [awardDescription, setAwardDescription] = useState("");
  const [awardDate, setAwardDate] = useState(today());
  const [loadingCadets, setLoadingCadets] = useState(true);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Load available cadets and select an initial profile.
  useEffect(() => {
    let active = true;

    async function fetchCadets() {
      try {
        const response = await fetch("/api/cadets", { credentials: "include" });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result.error || `Unable to load cadets (${response.status})`);
        }
        if (!Array.isArray(result)) {
          throw new Error("The server returned an invalid cadets response.");
        }
        if (active) {
          setCadets(result);
          setSelectedID(result[0] ? String(result[0].cadetID) : "");
        }
      } catch (err) {
        if (active) setError(err.message || "Unable to load cadets.");
      } finally {
        if (active) setLoadingCadets(false);
      }
    }

    if (canView) fetchCadets();
    else setLoadingCadets(false);

    return () => {
      active = false;
    };
  }, [canView]);

  // Load promotions and awards whenever the selected cadet changes.
  useEffect(() => {
    if (!selectedID) {
      setRecords(null);
      return undefined;
    }

    let active = true;
    setLoadingRecords(true);
    setError("");

    async function fetchRecords() {
      try {
        const response = await fetch(`/api/records/${selectedID}`, {
          credentials: "include",
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result.error || `Unable to load awards and promotions (${response.status})`);
        }
        if (active) setRecords(result);
      } catch (err) {
        if (active) setError(err.message || "Unable to load awards and promotions.");
      } finally {
        if (active) setLoadingRecords(false);
      }
    }

    fetchRecords();
    return () => {
      active = false;
    };
  }, [selectedID]);

  const selectedCadet = cadets.find((cadet) => String(cadet.cadetID) === selectedID);

  function selectCadet(id) {
    setSelectedID(id);
    setRecords(null);
    setEditing(false);
    setMessage("");
  }

  // Reset form state and copy persisted award and promotion records into editable drafts.
  function beginEdit() {
    setDraftPromotions(records.promotions.map(({ promotionID, rank, date }) => ({
      promotionID,
      rank,
      date: date || today(),
    })));
    setDraftAwards(records.awards.map(({ awardID, name, description, date }) => ({
      awardID,
      name,
      description: description || "",
      date: date || today(),
    })));
    setSelectedRank("");
    setPromotionDate(today());
    setCurrentRankDraft(selectedCadet.rank || records.currentRank || "");
    setSelectedRibbon("");
    setCustomAwardName("");
    setAwardDescription("");
    setAwardDate(today());
    setEditing(true);
    setError("");
    setMessage("");
  }

  // Add a validated promotion to the draft history and update the draft current rank.
  function addPromotion() {
    if (!selectedRank) {
      setError("Select a promotion rank first.");
      return;
    }
    if (!promotionDate) {
      setError("Enter the date of the promotion.");
      return;
    }
    setDraftPromotions((previous) => [...previous, {
      rank: selectedRank,
      date: promotionDate,
    }]);
    setCurrentRankDraft(selectedRank);
    setSelectedRank("");
    setPromotionDate(today());
    setError("");
  }

  // Add a validated standard or custom award to the draft history.
  function addAward() {
    const name = selectedRibbon === CUSTOM_AWARD
      ? customAwardName.trim()
      : selectedRibbon;
    if (!name) {
      setError("Select a ribbon or enter a custom award.");
      return;
    }
    if (name.length > 45) {
      setError("Award names must be 45 characters or fewer to fit the current database.");
      return;
    }
    if (!awardDate) {
      setError("Enter the date the award was received.");
      return;
    }
    setDraftAwards((previous) => [
      ...previous,
      { name, description: awardDescription.trim(), date: awardDate },
    ]);
    setSelectedRibbon("");
    setCustomAwardName("");
    setAwardDescription("");
    setAwardDate(today());
    setError("");
  }

  // Save all promotion and award changes together and update the selected cadet's rank.
  async function handleSave() {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/records/${selectedID}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          promotions: draftPromotions,
          awards: draftAwards,
          currentRank: currentRankDraft,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || `Unable to save awards and promotions (${response.status})`);
      }
      setRecords(result);
      setCadets((previous) => previous.map((cadet) => (
        cadet.cadetID === result.cadetID
          ? { ...cadet, rank: result.currentRank }
          : cadet
      )));
      setEditing(false);
      setMessage("Awards and promotions saved. The cadet profile now reflects the latest promotion rank.");
    } catch (err) {
      setError(err.message || "Unable to save awards and promotions.");
    } finally {
      setSaving(false);
    }
  }

  // Exit edit mode and clear any current error.
  function cancelEdit() {
    setEditing(false);
    setError("");
  }

  if (!canView) {
    return <PageNotice title="ACCESS DENIED" message="You do not have permission to view awards and promotions." />;
  }

  // Render cadet selection, promotion history, award history, and editing controls.
  return (
    <div className="awards-page">
      <AppSidebar />

      <main className="awards-main">
        <PageHeader
          title="AWARDS & PROMOTION TRACKING"
          image="/images/awards-promotions.png"
          imageClassName="page-header-image-lowered"
        />

        {error && <p className="awards-message error" role="alert">{error}</p>}
        {message && <p className="awards-message" role="status">{message}</p>}

        <section className="awards-controls">
          <label htmlFor="awards-cadet">Select cadet</label>
          <select
            id="awards-cadet"
            value={selectedID}
            onChange={(e) => selectCadet(e.target.value)}
            disabled={loadingCadets || cadets.length === 0 || editing}
          >
            {cadets.length === 0 ? (
              <option value="">No cadets found</option>
            ) : cadets.map((cadet) => (
              <option key={cadet.cadetID} value={cadet.cadetID}>
                {cadet.last_name}, {cadet.first_name}
              </option>
            ))}
          </select>
          {selectedCadet && (
            <p>Current rank: <strong>{selectedCadet.rank || "Not assigned"}</strong></p>
          )}
        </section>

        {loadingCadets || loadingRecords ? (
          <p>Loading cadet records...</p>
        ) : !selectedCadet || !records ? (
          <p>No cadet records available.</p>
        ) : (
          <>
            {/* Present promotion and award history with editor controls when enabled. */}
            <section className="awards-content">
              {/* Record and review cadet rank changes, including the resulting current rank. */}
              <div className="awards-panel promotion-panel">
                <h2>Promotions</h2>
                {editing && (
                  <>
                    <label htmlFor="promotion-rank">Promote cadet to</label>
                    <select
                      id="promotion-rank"
                      value={selectedRank}
                      onChange={(e) => setSelectedRank(e.target.value)}
                    >
                      <option value="">Select rank</option>
                      <optgroup label="Enlisted">
                        {cadetRanks.enlisted.map((rank) => (
                          <option key={rank} value={rank}>{rank}</option>
                        ))}
                      </optgroup>
                      <optgroup label="Officer">
                        {cadetRanks.officer.map((rank) => (
                          <option key={rank} value={rank}>{rank}</option>
                        ))}
                      </optgroup>
                    </select>
                    <label htmlFor="promotion-date">Promotion date</label>
                    <input
                      id="promotion-date"
                      type="date"
                      required
                      value={promotionDate}
                      onChange={(e) => setPromotionDate(e.target.value)}
                    />
                    <button type="button" onClick={addPromotion}>Record Promotion</button>
                    <p className="current-rank-draft">
                      Current rank:
                      <input
                        aria-label="Current rank after saving"
                        maxLength={45}
                        required
                        value={currentRankDraft}
                        onChange={(e) => setCurrentRankDraft(e.target.value)}
                      />
                    </p>
                  </>
                )}
                <div className="awards-record-list">
                  {(editing ? draftPromotions : records.promotions).length > 0 ? (
                    (editing ? draftPromotions : records.promotions).map((promotion, index) => (
                      <div className="awards-record-item" key={promotion.promotionID ?? `draft-${index}`}>
                        {editing ? (
                          <div className="awards-history-edit-fields">
                            <input
                              aria-label={`Promotion rank ${index + 1}`}
                              maxLength={45}
                              value={promotion.rank}
                              onChange={(e) => setDraftPromotions((previous) => previous.map((item, itemIndex) => (
                                itemIndex === index ? { ...item, rank: e.target.value } : item
                              )))}
                            />
                            <input
                              aria-label={`Promotion date ${index + 1}`}
                              type="date"
                              required
                              value={promotion.date}
                              onChange={(e) => setDraftPromotions((previous) => previous.map((item, itemIndex) => (
                                itemIndex === index ? { ...item, date: e.target.value } : item
                              )))}
                            />
                          </div>
                        ) : (
                          <span>
                            {promotion.rank}
                            {promotion.date && (
                            <small className="awards-record-date">
                              {promotion.date}
                            </small>
                            )}
                          </span>
                        )}
                        {editing && (
                          <button
                            type="button"
                            onClick={() => setDraftPromotions((previous) => previous.filter((_, itemIndex) => itemIndex !== index))}
                            aria-label={`Remove ${promotion.rank} promotion`}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))
                  ) : <p>No promotions recorded.</p>}
                </div>
              </div>

              {/* Add, edit, or remove awards while preserving their descriptions and dates. */}
              <div className="awards-panel award-panel">
                <h2>Awards</h2>
                {editing && (
                  <>
                    <label htmlFor="award-ribbon">JROTC ribbon or custom award</label>
                    <select
                      id="award-ribbon"
                      value={selectedRibbon}
                      onChange={(e) => setSelectedRibbon(e.target.value)}
                    >
                      <option value="">Select award</option>
                      {ribbonOptions.map((ribbon) => (
                        <option key={ribbon} value={ribbon}>{ribbon}</option>
                      ))}
                      <option value={CUSTOM_AWARD}>Enter a custom award...</option>
                    </select>
                    {selectedRibbon === CUSTOM_AWARD && (
                      <input
                        aria-label="Custom award name"
                        value={customAwardName}
                        maxLength={45}
                        onChange={(e) => setCustomAwardName(e.target.value)}
                        placeholder="Award name (45 characters max)"
                      />
                    )}
                    <label htmlFor="award-description">Description (optional)</label>
                    <textarea
                      id="award-description"
                      value={awardDescription}
                      maxLength={500}
                      onChange={(e) => setAwardDescription(e.target.value)}
                      placeholder="Award details"
                    />
                    <label htmlFor="award-date">Award date</label>
                    <input
                      id="award-date"
                      type="date"
                      required
                      value={awardDate}
                      onChange={(e) => setAwardDate(e.target.value)}
                    />
                    <button type="button" onClick={addAward}>Add Award</button>
                  </>
                )}
                <div className="awards-record-list">
                  {(editing ? draftAwards : records.awards).length > 0 ? (
                    (editing ? draftAwards : records.awards).map((award, index) => (
                      <div className="awards-record-item" key={award.awardID ?? `draft-${index}`}>
                        {editing ? (
                          <div className="awards-history-edit-fields">
                            <input
                              aria-label={`Award name ${index + 1}`}
                              maxLength={45}
                              value={award.name}
                              onChange={(e) => setDraftAwards((previous) => previous.map((item, itemIndex) => (
                                itemIndex === index ? { ...item, name: e.target.value } : item
                              )))}
                            />
                            <textarea
                              aria-label={`Award description ${index + 1}`}
                              maxLength={500}
                              value={award.description}
                              onChange={(e) => setDraftAwards((previous) => previous.map((item, itemIndex) => (
                                itemIndex === index ? { ...item, description: e.target.value } : item
                              )))}
                            />
                            <input
                              aria-label={`Award date ${index + 1}`}
                              type="date"
                              required
                              value={award.date}
                              onChange={(e) => setDraftAwards((previous) => previous.map((item, itemIndex) => (
                                itemIndex === index ? { ...item, date: e.target.value } : item
                              )))}
                            />
                          </div>
                        ) : (
                          <span>
                            {award.name}{award.description ? ` — ${award.description}` : ""}
                            {award.date && (
                            <small className="awards-record-date">
                              Awarded {award.date}
                            </small>
                            )}
                          </span>
                        )}
                        {editing && (
                          <button
                            type="button"
                            onClick={() => setDraftAwards((previous) => previous.filter((_, itemIndex) => itemIndex !== index))}
                            aria-label={`Remove ${award.name}`}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))
                  ) : <p>No awards recorded.</p>}
                </div>
              </div>

              {canEdit && (
                <div className="awards-actions">
                  {editing ? (
                    <>
                      <button className="save-btn" onClick={handleSave} disabled={saving}>
                        {saving ? "SAVING..." : "SAVE CHANGES"}
                      </button>
                      <button
                        className="update-btn"
                        onClick={cancelEdit}
                        disabled={saving}
                      >
                        CANCEL
                      </button>
                    </>
                  ) : (
                    <button
                      className="update-btn"
                      onClick={beginEdit}
                      disabled={!records}
                    >
                      Update Info
                    </button>
                  )}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
