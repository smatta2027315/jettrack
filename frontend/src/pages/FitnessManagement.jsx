// Purpose: Display fitness results and let authorized staff maintain assessments and history.
import { useEffect, useState } from "react";
import { useAuth } from "../AuthContext";
import AppSidebar from "../components/AppSidebar";
import PageHeader from "../components/PageHeader";
import PageNotice from "../components/PageNotice";
import "./FitnessManagement.css";

const emptyFitness = { sitUps: "", pushUps: "", mileTime: "" };
const today = () => new Date().toISOString().slice(0, 10);

export default function FitnessManagement() {
  // Track role permissions, selected profile, current assessment, history, and edit state.
  const { user } = useAuth();
  const canEdit = ["Instructor", "Cadet Leader"].includes(user?.role);
  const canView = canEdit || user?.role === "Cadet";

  const [cadets, setCadets] = useState([]);
  const [selectedID, setSelectedID] = useState(null);
  const [fitness, setFitness] = useState(emptyFitness);
  const [fitnessHistory, setFitnessHistory] = useState([]);
  const [formData, setFormData] = useState(emptyFitness);
  const [assessmentDate, setAssessmentDate] = useState(today());
  const [editingScoreID, setEditingScoreID] = useState(null);
  const [historyDraft, setHistoryDraft] = useState(null);
  const [loadingCadets, setLoadingCadets] = useState(true);
  const [loadingFitness, setLoadingFitness] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingHistory, setSavingHistory] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Load cadets visible to the user and select the first profile for staff workflows.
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

  // Load current fitness data and assessment history for the selected cadet.
  useEffect(() => {
    if (!selectedID) {
      setFitness(emptyFitness);
      setFitnessHistory([]);
      return undefined;
    }

    let active = true;
    setLoadingFitness(true);
    setError("");

    async function fetchFitness() {
      try {
        const response = await fetch(`/api/records/${selectedID}`, {
          credentials: "include",
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result.error || `Unable to load fitness records (${response.status})`);
        }
        if (active) {
          setFitness(result.fitness || emptyFitness);
          setFitnessHistory(result.fitnessHistory || []);
          setFormData(result.fitness || emptyFitness);
          setAssessmentDate(result.fitnessHistory?.[0]?.date || today());
        }
      } catch (err) {
        if (active) setError(err.message || "Unable to load fitness records.");
      } finally {
        if (active) setLoadingFitness(false);
      }
    }

    fetchFitness();
    return () => {
      active = false;
    };
  }, [selectedID]);

  const selectedCadet = cadets.find((cadet) => cadet.cadetID === selectedID);

  function selectCadet(id) {
    setSelectedID(Number(id));
    setEditing(false);
    setEditingScoreID(null);
    setHistoryDraft(null);
    setAssessmentDate(today());
    setMessage("");
  }

  // Save a new or updated fitness assessment and refresh the displayed history.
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
          fitness: { ...formData, assessmentDate },
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || `Unable to save fitness scores (${response.status})`);
      }
      setFitness(result.fitness);
      setFitnessHistory(result.fitnessHistory || []);
      setFormData(result.fitness);
      setAssessmentDate(result.fitnessHistory?.[0]?.date || today());
      setEditing(false);
      setMessage("Fitness scores saved to the database.");
    } catch (err) {
      setError(err.message || "Unable to save fitness scores.");
    } finally {
      setSaving(false);
    }
  }

  // Copy one history row into its inline editor.
  function startEditingScore(score) {
    setEditing(false);
    setEditingScoreID(score.FitnessScoreID);
    setHistoryDraft({
      date: score.date || today(),
      sitUps: score.sitUps,
      pushUps: score.pushUps,
      mileTime: score.mileTime,
    });
    setError("");
    setMessage("");
  }

  // Persist changes to an existing assessment in the cadet's history.
  async function saveHistoryScore(scoreID) {
    setSavingHistory(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/records/${selectedID}/fitness/${scoreID}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fitness: historyDraft,
          date: historyDraft.date,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || `Unable to update fitness history (${response.status})`);
      }

      setFitness(result.fitness);
      setFitnessHistory(result.fitnessHistory || []);
      setFormData(result.fitness || emptyFitness);
      setAssessmentDate(result.fitnessHistory?.[0]?.date || today());
      setEditingScoreID(null);
      setHistoryDraft(null);
      setMessage("Fitness assessment history updated.");
    } catch (requestError) {
      setError(requestError.message || "Unable to update fitness history.");
    } finally {
      setSavingHistory(false);
    }
  }

  // Confirm and remove one assessment from the cadet's history.
  async function deleteHistoryScore(scoreID) {
    if (!window.confirm("Delete this fitness assessment from history?")) return;

    setSavingHistory(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/records/${selectedID}/fitness/${scoreID}`, {
        method: "DELETE",
        credentials: "include",
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || `Unable to delete fitness history (${response.status})`);
      }

      setFitness(result.fitness);
      setFitnessHistory(result.fitnessHistory || []);
      setFormData(result.fitness || emptyFitness);
      setAssessmentDate(result.fitnessHistory?.[0]?.date || today());
      setMessage("Fitness assessment removed from history.");
    } catch (requestError) {
      setError(requestError.message || "Unable to delete fitness history.");
    } finally {
      setSavingHistory(false);
    }
  }

  if (!canView) {
    return <PageNotice title="ACCESS DENIED" message="You do not have permission to view fitness records." />;
  }

  // Render the current assessment form and the table of historical scores.
  return (
    <div className="fitness-page">
      <AppSidebar />

      <main className="fitness-main">
        <PageHeader
          title="FITNESS SCORES TRACKING"
          image="/images/fitness-management.png"
          imageClassName="page-header-image-lowered"
        />

        <section className="fitness-controls">
          {canEdit ? (
            <select
              aria-label="Select cadet"
              value={selectedID ?? ""}
              onChange={(e) => selectCadet(e.target.value)}
              disabled={loadingCadets || cadets.length === 0 || editing || editingScoreID !== null}
            >
              {cadets.length === 0 ? (
                <option value="">No cadets found</option>
              ) : cadets.map((cadet) => (
                <option key={cadet.cadetID} value={cadet.cadetID}>
                  {cadet.last_name}, {cadet.first_name}
                </option>
              ))}
            </select>
          ) : selectedCadet ? (
            <p>{selectedCadet.last_name}, {selectedCadet.first_name}</p>
          ) : null}
        </section>

        {error && <p className="fitness-message" role="alert">{error}</p>}
        {message && <p className="fitness-message" role="status">{message}</p>}

        <section className="fitness-content">
          {/* Review current scores or enter a new fitness assessment for the selected cadet. */}
          {loadingCadets || loadingFitness ? (
            <p>Loading fitness scores...</p>
          ) : !selectedCadet ? (
            <p>No cadet profile is available.</p>
          ) : (
            <>
              <div className="fitness-inputs">
                {[
                  ["SIT-UPS:", "sitUps", "number"],
                  ["PUSH-UPS:", "pushUps", "number"],
                  ["MILE TIME:", "mileTime", "text"],
                ].map(([label, name, type]) => (
                  <div className={`fitness-field ${name}-field`} key={name}>
                    <label htmlFor={`fitness-${name}`}>{label}</label>
                    <input
                      id={`fitness-${name}`}
                      type={type}
                      min={type === "number" ? "0" : undefined}
                      placeholder={name === "mileTime" ? "MM:SS" : ""}
                      value={(editing ? formData : fitness)[name]}
                      onChange={(e) => setFormData((previous) => ({
                        ...previous,
                        [name]: e.target.value,
                      }))}
                      readOnly={!editing}
                    />
                  </div>
                ))}
                <div className="fitness-field fitness-date-field">
                  <label htmlFor="fitness-assessment-date">ASSESSMENT DATE:</label>
                  <input
                    id="fitness-assessment-date"
                    type="date"
                    required={editing}
                    value={assessmentDate}
                    onChange={(e) => setAssessmentDate(e.target.value)}
                    readOnly={!editing}
                  />
                </div>
              </div>

              {canEdit && (
                <div className="fitness-actions">
                  {editing ? (
                    <>
                      <button className="save-btn" onClick={handleSave} disabled={saving || savingHistory}>
                        {saving ? "SAVING..." : "SAVE ASSESSMENT"}
                      </button>
                      <button
                        className="update-btn"
                        onClick={() => {
                          setFormData(fitness);
                          setEditing(false);
                          setError("");
                        }}
                        disabled={saving || savingHistory}
                      >
                        CANCEL
                      </button>
                    </>
                  ) : (
                    <button
                      className="update-btn"
                      disabled={editingScoreID !== null || savingHistory}
                      onClick={() => {
                        setFormData(fitness);
                        setAssessmentDate(today());
                        setEditing(true);
                        setEditingScoreID(null);
                      }}
                    >
                      Record Fitness Assessment
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </section>

        {/* Keep prior assessments available for review and individual edits/deletions. */}
        <section className="fitness-history" aria-labelledby="fitness-history-title">
          {/* Review and maintain dated historical assessments independently of the current form. */}
          <h2 id="fitness-history-title">FITNESS SCORE HISTORY</h2>
          {fitnessHistory.length === 0 ? (
            <p>No fitness assessments recorded.</p>
          ) : (
            <div className="fitness-history-scroll">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Assessment date</th>
                    <th scope="col">Sit-ups</th>
                    <th scope="col">Push-ups</th>
                    <th scope="col">Mile time</th>
                    {canEdit && <th scope="col">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {fitnessHistory.map((score) => (
                    <tr key={score.FitnessScoreID}>
                      {editingScoreID === score.FitnessScoreID ? (
                        <>
                          <td>
                            <input
                              aria-label="Assessment date"
                              type="date"
                              value={historyDraft.date}
                              onChange={(e) => setHistoryDraft((previous) => ({
                                ...previous, date: e.target.value,
                              }))}
                            />
                          </td>
                          <td>
                            <input
                              aria-label="Sit-ups"
                              type="number"
                              min="0"
                              value={historyDraft.sitUps}
                              onChange={(e) => setHistoryDraft((previous) => ({
                                ...previous, sitUps: e.target.value,
                              }))}
                            />
                          </td>
                          <td>
                            <input
                              aria-label="Push-ups"
                              type="number"
                              min="0"
                              value={historyDraft.pushUps}
                              onChange={(e) => setHistoryDraft((previous) => ({
                                ...previous, pushUps: e.target.value,
                              }))}
                            />
                          </td>
                          <td>
                            <input
                              aria-label="Mile time"
                              type="text"
                              placeholder="MM:SS"
                              value={historyDraft.mileTime}
                              onChange={(e) => setHistoryDraft((previous) => ({
                                ...previous, mileTime: e.target.value,
                              }))}
                            />
                          </td>
                          <td className="fitness-history-actions">
                            <button
                              type="button"
                              onClick={() => saveHistoryScore(score.FitnessScoreID)}
                              disabled={savingHistory || editing}
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingScoreID(null);
                                setHistoryDraft(null);
                              }}
                              disabled={savingHistory || editing}
                            >
                              Cancel
                            </button>
                          </td>
                        </>
                      ) : (
                        <>
                          <td>{score.date || "Date not recorded"}</td>
                          <td>{score.sitUps === "" ? "—" : score.sitUps ?? "—"}</td>
                          <td>{score.pushUps === "" ? "—" : score.pushUps ?? "—"}</td>
                          <td>{score.mileTime || "—"}</td>
                          {canEdit && (
                            <td className="fitness-history-actions">
                              <button
                                type="button"
                                onClick={() => startEditingScore(score)}
                                disabled={savingHistory}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteHistoryScore(score.FitnessScoreID)}
                                disabled={savingHistory}
                              >
                                Delete
                              </button>
                            </td>
                          )}
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
