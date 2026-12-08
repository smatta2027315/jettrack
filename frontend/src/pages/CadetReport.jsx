// Purpose: Build a printable cadet history report from profile and record API data.
import { useEffect, useState } from "react";
import { useAuth } from "../AuthContext";
import AppSidebar from "../components/AppSidebar";
import PageHeader from "../components/PageHeader";
import PageNotice from "../components/PageNotice";
import "./CadetReport.css";

const readableRoles = ["Instructor", "Cadet Leader", "Cadet"];

// Format an ISO date for the report while preserving unparseable source values.
function displayDate(value) {
  if (!value) return "Date not recorded";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

// Render a reusable report table or its empty-state message.
function ReportTable({ headers, rows, emptyMessage }) {
  return rows.length === 0 ? (
    <p className="report-empty">{emptyMessage}</p>
  ) : (
    <div className="report-table-scroll">
      <table className="report-table">
        <thead>
          <tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.id ?? index}>
              {row.cells.map((cell, cellIndex) => (
                <td key={cellIndex}>
                  {cell === "" || cell === null || cell === undefined ? "—" : cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function CadetReport() {
  // Track role access, selected cadet, loaded record history, and request status.
  const { user } = useAuth();
  const canView = readableRoles.includes(user?.role);
  const canSelectCadet = ["Instructor", "Cadet Leader"].includes(user?.role);
  const loggedInUserID = user?.userID ?? user?.userid;
  const [cadets, setCadets] = useState([]);
  const [selectedID, setSelectedID] = useState(null);
  const [records, setRecords] = useState(null);
  const [loadingCadets, setLoadingCadets] = useState(true);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [error, setError] = useState("");

  // Load accessible cadets and prefer the signed-in user's own profile when available.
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
          const ownProfile = result.find((cadet) => cadet.userID === loggedInUserID);
          setSelectedID(ownProfile?.cadetID ?? result[0]?.cadetID ?? null);
        }
      } catch (requestError) {
        if (active) setError(requestError.message || "Unable to load cadets.");
      } finally {
        if (active) setLoadingCadets(false);
      }
    }

    if (canView) fetchCadets();
    else setLoadingCadets(false);

    return () => {
      active = false;
    };
  }, [canView, loggedInUserID]);

  // Load report records for the currently selected cadet.
  useEffect(() => {
    if (!selectedID) {
      setRecords(null);
      setLoadingRecords(false);
      return undefined;
    }

    let active = true;
    setRecords(null);
    setLoadingRecords(true);
    setError("");

    async function fetchRecords() {
      try {
        const response = await fetch(`/api/records/${selectedID}`, {
          credentials: "include",
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result.error || `Unable to load report (${response.status})`);
        }
        if (active) setRecords(result);
      } catch (requestError) {
        if (active) setError(requestError.message || "Unable to load cadet report.");
      } finally {
        if (active) setLoadingRecords(false);
      }
    }

    fetchRecords();
    return () => {
      active = false;
    };
  }, [selectedID]);

  const selectedCadet = cadets.find((cadet) => cadet.cadetID === selectedID);
  const fitnessHistory = records?.fitnessHistory || [];
  const events = records?.events || [];
  const promotions = records?.promotions || [];
  const awards = records?.awards || [];

  // Temporarily set the browser tab title to identify the cadet in the report.
  useEffect(() => {
    const previousTitle = document.title;
    if (selectedCadet) {
      document.title = `Cadet Report - ${selectedCadet.first_name} ${selectedCadet.last_name}`;
    }
    return () => {
      document.title = previousTitle;
    };
  }, [selectedCadet]);

  if (!canView) {
    return <PageNotice title="ACCESS DENIED" message="You do not have permission to generate cadet reports." />;
  }

  // Render cadet controls and the profile/history sections used for printing or PDF output.
  return (
    <div className="cadet-report-page">
      <AppSidebar />
      <main className="report-main">
        <PageHeader title="GENERATE CADET REPORT" />

        <div className="report-controls">
          {canSelectCadet && (
            <label>
              Select cadet
              <select
                value={selectedID ?? ""}
                onChange={(event) => setSelectedID(Number(event.target.value))}
                disabled={loadingCadets || cadets.length === 0}
              >
                {cadets.length === 0 ? (
                  <option value="">No cadets found</option>
                ) : cadets.map((cadet) => (
                  <option key={cadet.cadetID} value={cadet.cadetID}>
                    {cadet.last_name}, {cadet.first_name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            type="button"
            className="report-download-button"
            onClick={() => window.print()}
            disabled={!records || loadingRecords}
          >
            Download / Print PDF
          </button>
          <span className="report-hint">Choose “Save as PDF” in the print dialog to download a PDF.</span>
        </div>

        {error && <p className="report-error" role="alert">{error}</p>}

        {loadingCadets || loadingRecords ? (
          <p className="report-state">Preparing cadet report...</p>
        ) : !selectedCadet || !records ? (
          <p className="report-state">No cadet report is available.</p>
        ) : (
          <article className="report-document">
            <header className="report-document-header">
              <p className="report-kicker">JET TRACK · CADET PROGRAM</p>
              <h2>Cadet History Report</h2>
              <p>Generated {new Date().toLocaleDateString()}</p>
            </header>

            <section className="report-section">
              {/* Summarize the selected cadet's profile and current placement. */}
              <h3>Cadet Profile</h3>
              <dl className="report-profile-grid">
                <div><dt>Name</dt><dd>{selectedCadet.first_name} {selectedCadet.last_name}</dd></div>
                <div><dt>Current rank</dt><dd>{selectedCadet.rank || records.currentRank || "Not assigned"}</dd></div>
                <div><dt>Position</dt><dd>{selectedCadet.position || "Not assigned"}</dd></div>
                <div><dt>Flight</dt><dd>{selectedCadet.flight || "Not assigned"}</dd></div>
                <div><dt>Grade</dt><dd>{selectedCadet.grade_level || "Not recorded"}</dd></div>
                <div><dt>Cadet ID</dt><dd>{selectedCadet.cadetID}</dd></div>
              </dl>
            </section>

            <section className="report-section">
              {/* Include each dated fitness assessment in the printable report. */}
              <h3>Fitness Assessment History</h3>
              <ReportTable
                headers={["Assessment date", "Sit-ups", "Push-ups", "Mile time"]}
                rows={fitnessHistory.map((score) => ({
                  id: score.FitnessScoreID,
                  cells: [displayDate(score.date), score.sitUps, score.pushUps, score.mileTime],
                }))}
                emptyMessage="No fitness assessments recorded."
              />
            </section>

            <section className="report-section">
              {/* Show promotion history, falling back to the current rank when no history exists. */}
              <h3>Rank and Promotion History</h3>
              <ReportTable
                headers={["Date", "Rank"]}
                rows={promotions.map((promotion) => ({
                  id: promotion.promotionID,
                  cells: [displayDate(promotion.date), promotion.rank],
                }))}
                emptyMessage={`No promotions recorded. Current rank: ${records.currentRank || "Not assigned"}.`}
              />
            </section>

            <section className="report-section">
              {/* List awards with the date and description recorded for each item. */}
              <h3>Awards</h3>
              <ReportTable
                headers={["Date awarded", "Award", "Description"]}
                rows={awards.map((award) => ({
                  id: award.awardID,
                  cells: [displayDate(award.date), award.name, award.description],
                }))}
                emptyMessage="No awards recorded."
              />
            </section>

            <section className="report-section">
              {/* Summarize event participation and the service hours earned. */}
              <h3>Events and Service Hours</h3>
              <ReportTable
                headers={["Date", "Event", "Hours"]}
                rows={events.map((event) => ({
                  id: event.servicehoursID,
                  cells: [displayDate(event.date), event.event, event.hours],
                }))}
                emptyMessage="No events or service hours recorded."
              />
            </section>
          </article>
        )}
      </main>
    </div>
  );
}
