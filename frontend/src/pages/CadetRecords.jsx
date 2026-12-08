// Purpose: View and edit a cadet's fitness, event/service, award, and promotion records.
import { useEffect, useState } from "react";
import { useAuth } from "../AuthContext";
import AppSidebar from "../components/AppSidebar";
import PageHeader from "../components/PageHeader";
import PageNotice from "../components/PageNotice";
import "./CadetRecords.css";

const emptyFitness = { sitUps: "", pushUps: "", mileTime: "", assessmentDate: "" };

export default function CadetRecords() {
  // Determine access from the signed-in role and initialize cadet/record form state.
  const { user } = useAuth();
  const canEdit = ["Instructor", "Cadet Leader"].includes(user?.role);
  const canView = canEdit || user?.role === "Cadet";

  const [cadets, setCadets] = useState([]);
  const [cadetsLoading, setCadetsLoading] = useState(true);
  const [cadetsError, setCadetsError] = useState("");
  const [selectedID, setSelectedID] = useState(null);
  const [records, setRecords] = useState(null);
  const fitnessHistory = records?.fitnessHistory || [];
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [recordsError, setRecordsError] = useState("");
  const [mode, setMode] = useState("view");
  const [formData, setFormData] = useState({
    fitness: emptyFitness,
    eventsText: "",
    promotionsText: "",
    awardsText: "",
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  // Load profiles visible to the current role and choose an initial cadet.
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
          setSelectedID(result[0]?.cadetID ?? null);
        }
      } catch (err) {
        if (active) setCadetsError(err.message || "Unable to load cadets.");
      } finally {
        if (active) setCadetsLoading(false);
      }
    }

    if (canView) fetchCadets();
    else setCadetsLoading(false);

    return () => {
      active = false;
    };
  }, [canView]);

  // Fetch the selected cadet's full record history whenever the selection changes.
  useEffect(() => {
    if (!selectedID) {
      setRecords(null);
      return undefined;
    }

    let active = true;
    setRecordsLoading(true);
    setRecordsError("");

    async function fetchRecords() {
      try {
        const response = await fetch(`/api/records/${selectedID}`, {
          credentials: "include",
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result.error || `Unable to load records (${response.status})`);
        }
        if (active) setRecords(result);
      } catch (err) {
        if (active) setRecordsError(err.message || "Unable to load cadet records.");
      } finally {
        if (active) setRecordsLoading(false);
      }
    }

    fetchRecords();
    return () => {
      active = false;
    };
  }, [selectedID]);

  // Resolve the selected profile and provide empty collections while records are loading.
  const selectedCadet = cadets.find((cadet) => cadet.cadetID === selectedID);
  const currentRecords = records || {
    fitness: emptyFitness,
    events: [],
    promotions: [],
    awards: [],
  };
  const isEditing = mode === "edit";

  // Change selected cadet and exit edit mode so data from one profile cannot carry over.
  function selectCadet(id) {
    setSelectedID(Number(id));
    setMode("view");
    setMessage("");
  }

  // Populate text-based edit fields from existing record collections.
  function handleUpdate() {
    if (!records) return;
    setFormData({
      eventsText: records.events
        .map((event) => `${event.event} | ${event.hours} | ${event.date || ""}`).join("\n"),
      promotionsText: records.promotions
        .map((promotion) => `${promotion.rank} | ${promotion.date || ""}`).join("\n"),
      awardsText: records.awards
        .map((award) => `${award.name} | ${award.description || ""} | ${award.date || ""}`)
        .join("\n"),
      fitness: {
        ...records.fitness,
        assessmentDate: records.fitnessHistory?.[0]?.date || new Date().toISOString().slice(0, 10),
        fitnessScoreID: records.fitnessHistory?.[0]?.FitnessScoreID,
      },
    });
    setMode("edit");
    setMessage("");
  }

  function lines(value) {
    return value.split("\n").map((line) => line.trim()).filter(Boolean);
  }

  // Convert the edited text fields into API data, save them, and refresh the view.
  async function handleSave() {
    setSaving(true);
    setRecordsError("");
    setMessage("");

    const events = lines(formData.eventsText).map((line) => {
      const [event, hours, date] = line.split("|");
      return { event: event?.trim() || "", hours: hours?.trim() || "", date: date?.trim() || undefined };
    });
    const promotions = lines(formData.promotionsText).map((line) => {
      const [rank, date] = line.split("|");
      return { rank: rank?.trim() || "", date: date?.trim() || undefined };
    });
    const awards = lines(formData.awardsText).map((line) => {
      const parts = line.split("|");
      const name = parts.shift();
      const lastPart = parts[parts.length - 1]?.trim();
      const date = /^\d{4}-\d{2}-\d{2}$/.test(lastPart || "") ? parts.pop() : undefined;
      return {
        name: name.trim(),
        description: parts.join("|").trim(),
        date: date?.trim() || undefined,
      };
    });

    try {
      const response = await fetch(`/api/records/${selectedID}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fitness: formData.fitness,
          events,
          promotions,
          awards,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || `Unable to save records (${response.status})`);
      }
      setRecords(result);
      setMode("view");
      setMessage("Records saved to the database.");
    } catch (err) {
      setRecordsError(err.message || "Unable to save cadet records.");
    } finally {
      setSaving(false);
    }
  }

  // Discard pending edits and return to the saved record view.
  function cancelEdit() {
    setMode("view");
    setRecordsError("");
  }

  if (!canView) {
    return <PageNotice title="ACCESS DENIED" message="You do not have permission to view cadet records." />;
  }

  // Render cadet selection/actions and the four categories of tracked records.
  return (
    <div className="cadet-records-page">
      <AppSidebar />

      <main className="records-main">
        <PageHeader
          title="CADET RECORD & TRACKING"
          image="/images/cadet-records.png"
        />

        {cadetsError && <p className="error" role="alert">{cadetsError}</p>}
        {recordsError && <p className="error" role="alert">{recordsError}</p>}
        {message && <p className="records-message" role="status">{message}</p>}

        {/* Keep identity controls beside the fitness, service, and achievement panels. */}
        <div className="records-content">
          <section className="records-cadet-section">
            <div className="records-avatar">
              <img src="/images/cadet-avatar.png" alt="Cadet profile" />
            </div>
            {selectedCadet && (
              <h3>{selectedCadet.last_name}, {selectedCadet.first_name}</h3>
            )}

            {canEdit && (
              <select
                aria-label="Select cadet"
                value={selectedID ?? ""}
                onChange={(e) => selectCadet(e.target.value)}
                disabled={cadetsLoading || cadets.length === 0 || isEditing}
              >
                {cadets.length === 0 ? (
                  <option value="">No cadets found</option>
                ) : cadets.map((cadet) => (
                  <option key={cadet.cadetID} value={cadet.cadetID}>
                    {cadet.last_name}, {cadet.first_name}
                  </option>
                ))}
              </select>
            )}

            {canEdit && (
              <div className="records-actions">
                {mode === "view" ? (
                  <button
                    onClick={handleUpdate}
                    disabled={!records || recordsLoading}
                  >
                    Update Info
                  </button>
                ) : (
                  <>
                    <button
                      className="records-save-button"
                      onClick={handleSave}
                      disabled={saving}
                    >
                      {saving ? "SAVING..." : "SAVE"}
                    </button>
                    <button
                      className="records-cancel-button"
                      onClick={cancelEdit}
                      disabled={saving}
                    >
                      CANCEL
                    </button>
                  </>
                )}
              </div>
            )}
          </section>

          {cadetsLoading || recordsLoading ? (
            <div className="records-empty">Loading cadet records...</div>
          ) : !selectedCadet || !records ? (
            <div className="records-empty">No cadet records available.</div>
          ) : (
            <>
              <section className="records-card fitness-card">
                {/* Show the selected cadet's latest fitness scores and dated assessments. */}
                <h2>FITNESS SCORES</h2>
                <div className="records-table">
                  <div className="records-row">
                    <span>Assessment date</span>
                    {isEditing ? (
                      <input
                        type="date"
                        aria-label="Fitness assessment date"
                        value={formData.fitness.assessmentDate || ""}
                        onChange={(e) => setFormData((previous) => ({
                          ...previous,
                          fitness: { ...previous.fitness, assessmentDate: e.target.value },
                        }))}
                      />
                    ) : (
                      <span>{fitnessHistory[0]?.date || "—"}</span>
                    )}
                  </div>
                  {[
                    ["Sit-Ups", "sitUps"],
                    ["Push-Ups", "pushUps"],
                    ["Mile Time", "mileTime"],
                  ].map(([label, name]) => (
                    <div className="records-row" key={name}>
                      <span>{label}</span>
                      {isEditing ? (
                        <input
                          type={name === "mileTime" ? "text" : "number"}
                          min={name === "mileTime" ? undefined : "0"}
                          name={name}
                          value={formData.fitness[name]}
                          onChange={(e) => setFormData((previous) => ({
                            ...previous,
                            fitness: { ...previous.fitness, [name]: e.target.value },
                          }))}
                          placeholder={name === "mileTime" ? "MM:SS" : ""}
                        />
                      ) : (
                        <span>{currentRecords.fitness[name] || "—"}</span>
                      )}
                    </div>
                  ))}
                </div>
                {!isEditing && fitnessHistory.length > 0 && (
                  <div className="records-history-list">
                    <h3>Assessment history</h3>
                    {fitnessHistory.map((score) => (
                      <div className="records-history-item" key={score.FitnessScoreID}>
                        <strong>{score.date || "Date not recorded"}</strong>
                        <span>
                          Sit-ups: {score.sitUps === "" ? "—" : score.sitUps ?? "—"} ·
                          {" "}Push-ups: {score.pushUps === "" ? "—" : score.pushUps ?? "—"} ·
                          {" "}Mile: {score.mileTime || "—"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="records-card events-card">
                {/* List service events and the hours recorded for each event. */}
                <h2>EVENTS &amp; SERVICE HOURS</h2>
                <div className="records-table events-table">
                  <div className="records-row records-header-row">
                    <span>Event</span>
                    <span>Hours</span>
                  </div>
                  {isEditing ? (
                    <textarea
                      name="eventsText"
                      value={formData.eventsText}
                      onChange={(e) => setFormData((previous) => ({
                        ...previous, eventsText: e.target.value,
                      }))}
                      placeholder={"Enter each event on a new line:\nEvent Name | Hours | YYYY-MM-DD"}
                    />
                  ) : currentRecords.events.length > 0 ? (
                    currentRecords.events.map((event) => (
                      <div className="records-row" key={event.servicehoursID}>
                        <span>{event.event}<small>{event.date || "Date not recorded"}</small></span>
                        <span>{event.hours}</span>
                      </div>
                    ))
                  ) : (
                    <p className="records-no-data">No events recorded.</p>
                  )}
                </div>
                {isEditing && <small>Format: Event Name | Hours | YYYY-MM-DD (one per line)</small>}
              </section>

              <section className="records-card awards-card">
                {/* Display promotion ranks and awards, with text editors when record editing is active. */}
                <h2>AWARDS &amp; PROMOTIONS</h2>
                <div className="records-award-section">
                  <h3>Promotions</h3>
                  {isEditing ? (
                    <textarea
                      name="promotionsText"
                      value={formData.promotionsText}
                      onChange={(e) => setFormData((previous) => ({
                        ...previous, promotionsText: e.target.value,
                      }))}
                      placeholder={"Enter each promotion on a new line:\nRank | YYYY-MM-DD"}
                    />
                  ) : currentRecords.promotions.length > 0 ? (
                    currentRecords.promotions.map((promotion) => (
                      <div className="records-award-item" key={promotion.promotionID}>
                        {promotion.rank}
                        {promotion.date && <small>{promotion.date}</small>}
                      </div>
                    ))
                  ) : (
                    <div className="records-award-item">No promotions recorded.</div>
                  )}
                </div>

                <div className="records-award-section">
                  <h3>Awards</h3>
                  {isEditing ? (
                    <textarea
                      name="awardsText"
                      value={formData.awardsText}
                      onChange={(e) => setFormData((previous) => ({
                        ...previous, awardsText: e.target.value,
                      }))}
                      placeholder={"Enter each award on a new line:\nName | Description | YYYY-MM-DD"}
                    />
                  ) : currentRecords.awards.length > 0 ? (
                    currentRecords.awards.map((award) => (
                      <div className="records-award-item" key={award.awardID}>
                        {award.name}{award.description ? ` — ${award.description}` : ""}
                        {award.date && <small>{award.date}</small>}
                      </div>
                    ))
                  ) : (
                    <div className="records-award-item">No awards recorded.</div>
                  )}
                </div>
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
