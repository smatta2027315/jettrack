// Purpose: Manage unit events, award service hours, and review or maintain service-hour history.
import { useEffect, useState } from "react";
import { useAuth } from "../AuthContext";
import AppSidebar from "../components/AppSidebar";
import PageHeader from "../components/PageHeader";
import PageNotice from "../components/PageNotice";
import "./EventsService.css";

const emptyEvent = {
  event_name: "",
  event_date: "",
  location: "",
  description: "",
};

// Sort newest events first and use their names to make equal-date ordering predictable.
function sortEvents(eventList) {
  return [...eventList].sort((left, right) => (
    String(right.event_date).localeCompare(String(left.event_date)) ||
    left.event_name.localeCompare(right.event_name)
  ));
}

export default function EventsService() {
  // Track role permissions, selected cadets/events, forms, and API request feedback.
  const { user } = useAuth();
  const isInstructor = user?.role === "Instructor";
  const canAwardHours = isInstructor || user?.role === "Cadet Leader";
  const canView = canAwardHours || user?.role === "Cadet";

  const [cadets, setCadets] = useState([]);
  const [selectedCadetIDs, setSelectedCadetIDs] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedEventID, setSelectedEventID] = useState("");
  const [records, setRecords] = useState([]);
  const [eventID, setEventID] = useState("");
  const [hours, setHours] = useState("");
  const [serviceDate, setServiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [editingServiceID, setEditingServiceID] = useState(null);
  const [serviceDraft, setServiceDraft] = useState(null);
  const [eventForm, setEventForm] = useState(emptyEvent);
  const [eventEditForm, setEventEditForm] = useState(emptyEvent);
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [savingEvent, setSavingEvent] = useState(false);
  const [savingEventChanges, setSavingEventChanges] = useState(false);
  const [savingHours, setSavingHours] = useState(false);
  const [savingServiceChanges, setSavingServiceChanges] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Load the unit's cadets and events when the page is opened.
  useEffect(() => {
    let active = true;

    async function loadPageData() {
      try {
        const requests = [
          fetch("/api/cadets", { credentials: "include" }),
          fetch("/api/records/events", { credentials: "include" }),
        ];
        const responses = await Promise.all(requests);
        const results = await Promise.all(responses.map((response) =>
          response.json().catch(() => ({}))
        ));
        const failedResponse = responses.find((response) => !response.ok);
        if (failedResponse) {
          const failedIndex = responses.indexOf(failedResponse);
          throw new Error(results[failedIndex].error || `Unable to load events data (${failedResponse.status})`);
        }
        if (!Array.isArray(results[0]) || !Array.isArray(results[1])) {
          throw new Error("The server returned invalid events data.");
        }

        if (active) {
          setCadets(results[0]);
          setSelectedCadetIDs(results[0].length > 0 ? [results[0][0].cadetID] : []);
          setEvents(results[1]);
          setSelectedEventID(results[1][0] ? String(results[1][0].eventID) : "");
          if (canAwardHours) {
            setEventID(results[1][0] ? String(results[1][0].eventID) : "");
          }
        }
      } catch (err) {
        if (active) setError(err.message || "Unable to load events and cadets.");
      } finally {
        if (active) setLoading(false);
      }
    }

    if (canView) loadPageData();
    else setLoading(false);

    return () => {
      active = false;
    };
  }, [canAwardHours, canView]);

  // Use a stable key to reload record history when the selected cadet set changes.
  const selectedIDsKey = selectedCadetIDs.join(",");
  useEffect(() => {
    if (!selectedIDsKey) {
      setRecords([]);
      return undefined;
    }

    let active = true;
    setLoadingRecords(true);
    setError("");

    async function loadSelectedRecords() {
      try {
        const selectedIDs = selectedIDsKey.split(",").map(Number);
        const results = await Promise.all(selectedIDs.map(async (cadetID) => {
          const response = await fetch(`/api/records/${cadetID}`, {
            credentials: "include",
          });
          const result = await response.json().catch(() => ({}));
          if (!response.ok) {
            throw new Error(result.error || `Unable to load service hours (${response.status})`);
          }
          return { cadetID, events: result.events };
        }));
        if (active) setRecords(results);
      } catch (err) {
        if (active) setError(err.message || "Unable to load service hours.");
      } finally {
        if (active) setLoadingRecords(false);
      }
    }

    loadSelectedRecords();
    return () => {
      active = false;
    };
  }, [selectedIDsKey]);

  const selectedCadet = cadets.find((cadet) => cadet.cadetID === selectedCadetIDs[0]);
  const selectedEvent = events.find((event) => String(event.eventID) === selectedEventID);
  const hasServiceHistory = records.some((record) => record.events.length > 0);

  // Create a unit event and select it for future service-hour entries.
  async function handleCreateEvent(e) {
    e.preventDefault();
    setSavingEvent(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/records/events", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(eventForm),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || `Unable to create event (${response.status})`);
      }

      setEvents((previous) => sortEvents([result, ...previous]));
      setEventID(String(result.eventID));
      setSelectedEventID(String(result.eventID));
      setEventForm(emptyEvent);
      setShowEventForm(false);
      setMessage("Event created. You can now award service hours for it.");
    } catch (err) {
      setError(err.message || "Unable to create event.");
    } finally {
      setSavingEvent(false);
    }
  }

  // Copy the chosen event into the edit form.
  function startEditingEvent(event) {
    setSelectedEventID(String(event.eventID));
    setEventEditForm({
      event_name: event.event_name,
      event_date: String(event.event_date).slice(0, 10),
      location: event.location,
      description: event.description,
    });
    setEditingEvent(true);
    setError("");
    setMessage("");
  }

  // Save the selected event's revised details and refresh its list entry.
  async function handleUpdateEvent(e) {
    e.preventDefault();
    if (!selectedEvent) return;

    setSavingEventChanges(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/records/events/${selectedEvent.eventID}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(eventEditForm),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || `Unable to update event (${response.status})`);
      }

      setEvents((previous) => sortEvents(previous.map((event) => (
        event.eventID === result.eventID ? result : event
      ))));
      setEditingEvent(false);
      setMessage("Event details updated.");
    } catch (err) {
      setError(err.message || "Unable to update event.");
    } finally {
      setSavingEventChanges(false);
    }
  }

  // Discard event-detail edits and leave event edit mode.
  function cancelEventEdit() {
    setEditingEvent(false);
    setEventEditForm(emptyEvent);
  }

  // Record service hours for the selected cadets and reload their histories.
  async function handleAwardHours(e) {
    e.preventDefault();
    setSavingHours(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/records/service-hours", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cadetIDs: selectedCadetIDs,
          eventID: Number(eventID),
          hours: Number(hours),
          service_date: serviceDate,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || `Unable to award service hours (${response.status})`);
      }

      setMessage(`Service hours awarded to ${selectedCadetIDs.length} cadet${selectedCadetIDs.length === 1 ? "" : "s"}.`);
      setHours("");

      const refresh = await Promise.all(selectedCadetIDs.map(async (cadetID) => {
        const recordResponse = await fetch(`/api/records/${cadetID}`, {
          credentials: "include",
        });
        const record = await recordResponse.json().catch(() => ({}));
        if (!recordResponse.ok) {
          throw new Error(record.error || `Unable to refresh records (${recordResponse.status})`);
        }
        return { cadetID, events: record.events };
      }));
      setRecords(refresh);
    } catch (err) {
      setError(err.message || "Unable to award service hours.");
    } finally {
      setSavingHours(false);
    }
  }

  // Copy a service-hour entry into the inline editor.
  function startEditingService(record) {
    setEditingServiceID(record.servicehoursID);
    setServiceDraft({
      eventID: String(record.eventID),
      hours: String(record.hours),
      service_date: String(record.date).slice(0, 10),
    });
    setError("");
    setMessage("");
  }

  // Update one service-hour entry and replace its cadet's displayed history.
  async function saveServiceChanges(record) {
    setSavingServiceChanges(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/records/service-hours/${record.servicehoursID}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventID: Number(serviceDraft.eventID),
          hours: Number(serviceDraft.hours),
          service_date: serviceDraft.service_date,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || `Unable to update service hours (${response.status})`);
      }

      setRecords((previous) => previous.map((entry) => (
        entry.cadetID === result.cadetID ? { ...entry, events: result.events } : entry
      )));
      setEditingServiceID(null);
      setServiceDraft(null);
      setMessage("Service hour history updated.");
    } catch (requestError) {
      setError(requestError.message || "Unable to update service hours.");
    } finally {
      setSavingServiceChanges(false);
    }
  }

  // Confirm and delete one service-hour entry, then refresh its cadet's history.
  async function deleteServiceRecord(record) {
    if (!window.confirm("Delete this service hour record from history?")) return;

    setSavingServiceChanges(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/records/service-hours/${record.servicehoursID}`, {
        method: "DELETE",
        credentials: "include",
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || `Unable to delete service hours (${response.status})`);
      }

      setRecords((previous) => previous.map((entry) => (
        entry.cadetID === result.cadetID ? { ...entry, events: result.events } : entry
      )));
      setMessage("Service hour record removed from history.");
    } catch (requestError) {
      setError(requestError.message || "Unable to delete service hours.");
    } finally {
      setSavingServiceChanges(false);
    }
  }

  if (!canView) {
    return <PageNotice title="ACCESS DENIED" message="You do not have permission to view service hours." />;
  }

  // Render the service-hour form, instructor event tools, unit event list, and history.
  return (
    <div className="events-service-page">
      <AppSidebar />

      <main className="events-main">
        <PageHeader
          title="EVENTS & SERVICE HOURS"
          image="/images/events-service.png"
        />

        {error && <p className="events-message error" role="alert">{error}</p>}
        {message && <p className="events-message" role="status">{message}</p>}

        {loading ? (
          <p>Loading events and cadets...</p>
        ) : (
          <>
            {/* Let staff award hours, while cadets see their own service-hour identity. */}
            <section className="events-panel">
              <h2>Award Service Hours</h2>
              {canAwardHours ? (
                <form className="service-award-form" onSubmit={handleAwardHours}>
                  <label htmlFor="service-cadets">
                    Select cadets <span>(Ctrl+click to select multiple)</span>
                  </label>
                  <select
                    id="service-cadets"
                    multiple
                    required
                    value={selectedCadetIDs.map(String)}
                    disabled={editingServiceID !== null}
                    onChange={(e) => {
                      setEditingServiceID(null);
                      setServiceDraft(null);
                      setSelectedCadetIDs(Array.from(
                        e.target.selectedOptions,
                        (option) => Number(option.value)
                      ));
                    }}
                  >
                    {cadets.map((cadet) => (
                      <option key={cadet.cadetID} value={cadet.cadetID}>
                        {cadet.last_name}, {cadet.first_name}
                      </option>
                    ))}
                  </select>

                  <label htmlFor="service-event">Event</label>
                  <div className="events-select-row">
                    <select
                      id="service-event"
                      required
                      value={eventID}
                      onChange={(e) => setEventID(e.target.value)}
                    >
                      <option value="">Select event</option>
                      {events.map((event) => (
                        <option key={event.eventID} value={event.eventID}>
                          {event.event_name} ({event.event_date})
                        </option>
                      ))}
                    </select>
                    {isInstructor && (
                      <button
                        type="button"
                        onClick={() => setShowEventForm((show) => !show)}
                      >
                        {showEventForm ? "Cancel" : "Create Event"}
                      </button>
                    )}
                  </div>

                  <label htmlFor="service-hours">Hours awarded</label>
                  <input
                    id="service-hours"
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                  />

                  <label htmlFor="service-date">Service date</label>
                  <input
                    id="service-date"
                    type="date"
                    required
                    value={serviceDate}
                    onChange={(e) => setServiceDate(e.target.value)}
                  />

                  <button
                    className="events-primary-button"
                    type="submit"
                    disabled={savingHours || editingServiceID !== null || selectedCadetIDs.length === 0 || !eventID}
                  >
                    {savingHours ? "Saving..." : "Award Hours"}
                  </button>
                </form>
              ) : (
                <div className="cadet-events-profile">
                  <h3>{selectedCadet ? `${selectedCadet.last_name}, ${selectedCadet.first_name}` : "My Service Hours"}</h3>
                </div>
              )}
            </section>

            {/* Event creation is instructor-only and appears only when requested. */}
            {isInstructor && showEventForm && (
              <section className="events-panel">
                <h2>Create Event</h2>
                <form className="create-event-form" onSubmit={handleCreateEvent}>
                  <label htmlFor="event-name">Event name</label>
                  <input
                    id="event-name"
                    required
                    maxLength={50}
                    value={eventForm.event_name}
                    onChange={(e) => setEventForm({ ...eventForm, event_name: e.target.value })}
                  />
                  <label htmlFor="event-date">Event date</label>
                  <input
                    id="event-date"
                    type="date"
                    required
                    value={eventForm.event_date}
                    onChange={(e) => setEventForm({ ...eventForm, event_date: e.target.value })}
                  />
                  <label htmlFor="event-location">Location</label>
                  <input
                    id="event-location"
                    required
                    maxLength={100}
                    value={eventForm.location}
                    onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                  />
                  <label htmlFor="event-description">Description</label>
                  <textarea
                    id="event-description"
                    required
                    maxLength={500}
                    value={eventForm.description}
                    onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                  />
                  <button className="events-primary-button" type="submit" disabled={savingEvent}>
                    {savingEvent ? "Creating..." : "Save Event"}
                  </button>
                </form>
              </section>
            )}

            {/* Browse unit events and show detail or edit controls for the selected event. */}
            <section className="events-panel unit-events-panel">
              {/* Browse all unit events and inspect or edit details for the selected event. */}
              <h2>Unit Events</h2>
              {events.length === 0 ? (
                <p>No unit events have been added yet.</p>
              ) : (
                <div className="unit-events-layout">
                  <div className="unit-event-list" role="group" aria-label="Unit events">
                    {events.map((event) => (
                      <button
                        className={`unit-event-item${selectedEventID === String(event.eventID) ? " selected" : ""}`}
                        key={event.eventID}
                        type="button"
                        aria-pressed={selectedEventID === String(event.eventID)}
                        onClick={() => {
                          setSelectedEventID(String(event.eventID));
                          setEditingEvent(false);
                        }}
                      >
                        <span>{event.event_name}</span>
                        <time dateTime={String(event.event_date).slice(0, 10)}>
                          {String(event.event_date).slice(0, 10)}
                        </time>
                      </button>
                    ))}
                  </div>

                  {selectedEvent && (
                    <section className="unit-event-details" aria-live="polite">
                      {editingEvent ? (
                        <>
                          <h3>Edit Event Details</h3>
                          <form className="event-edit-form" onSubmit={handleUpdateEvent}>
                            <label htmlFor="edit-event-name">Event name</label>
                            <input
                              id="edit-event-name"
                              required
                              maxLength={50}
                              value={eventEditForm.event_name}
                              onChange={(e) => setEventEditForm({ ...eventEditForm, event_name: e.target.value })}
                            />
                            <label htmlFor="edit-event-date">Event date</label>
                            <input
                              id="edit-event-date"
                              type="date"
                              required
                              value={eventEditForm.event_date}
                              onChange={(e) => setEventEditForm({ ...eventEditForm, event_date: e.target.value })}
                            />
                            <label htmlFor="edit-event-location">Location</label>
                            <input
                              id="edit-event-location"
                              required
                              maxLength={100}
                              value={eventEditForm.location}
                              onChange={(e) => setEventEditForm({ ...eventEditForm, location: e.target.value })}
                            />
                            <label htmlFor="edit-event-description">Description</label>
                            <textarea
                              id="edit-event-description"
                              required
                              maxLength={500}
                              value={eventEditForm.description}
                              onChange={(e) => setEventEditForm({ ...eventEditForm, description: e.target.value })}
                            />
                            <div className="event-edit-actions">
                              <button className="events-primary-button" type="submit" disabled={savingEventChanges}>
                                {savingEventChanges ? "Saving..." : "Save Changes"}
                              </button>
                              <button type="button" onClick={cancelEventEdit} disabled={savingEventChanges}>
                                Cancel
                              </button>
                            </div>
                          </form>
                        </>
                      ) : (
                        <>
                          <div className="unit-event-details-heading">
                            <h3>{selectedEvent.event_name}</h3>
                            {isInstructor && (
                              <button type="button" onClick={() => startEditingEvent(selectedEvent)}>
                                Edit Details
                              </button>
                            )}
                          </div>
                          <dl>
                            <div>
                              <dt>Date</dt>
                              <dd>{String(selectedEvent.event_date).slice(0, 10)}</dd>
                            </div>
                            <div>
                              <dt>Location</dt>
                              <dd>{selectedEvent.location}</dd>
                            </div>
                            <div>
                              <dt>Description</dt>
                              <dd>{selectedEvent.description}</dd>
                            </div>
                          </dl>
                        </>
                      )}
                    </section>
                  )}
                </div>
              )}
            </section>

            <section className="events-panel service-history-panel">
              <h2>Service Hour History</h2>
              {loadingRecords ? (
                <p>Loading service history...</p>
              ) : !hasServiceHistory ? (
                <p>No service hours recorded for the selected cadets.</p>
              ) : (
                <div className="events-table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        {canAwardHours && <th scope="col">Cadet</th>}
                        <th scope="col">Event</th>
                        <th scope="col">Hours</th>
                        <th scope="col">Date</th>
                        {canAwardHours && <th scope="col">Actions</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {records.flatMap((record) => {
                        const cadet = cadets.find((item) => item.cadetID === record.cadetID);
                        return record.events.map((serviceRecord) => (
                          <tr key={serviceRecord.servicehoursID}>
                            {canAwardHours && (
                              <td>{cadet ? `${cadet.last_name}, ${cadet.first_name}` : "Cadet"}</td>
                            )}
                            <td>
                              {editingServiceID === serviceRecord.servicehoursID ? (
                                <select
                                  aria-label="Service event"
                                  value={serviceDraft.eventID}
                                  onChange={(e) => setServiceDraft((previous) => ({
                                    ...previous, eventID: e.target.value,
                                  }))}
                                >
                                  {events.map((event) => (
                                    <option key={event.eventID} value={event.eventID}>
                                      {event.event_name}
                                    </option>
                                  ))}
                                </select>
                              ) : serviceRecord.event}
                            </td>
                            <td>
                              {editingServiceID === serviceRecord.servicehoursID ? (
                                <input
                                  aria-label="Service hours"
                                  type="number"
                                  min="1"
                                  step="1"
                                  value={serviceDraft.hours}
                                  onChange={(e) => setServiceDraft((previous) => ({
                                    ...previous, hours: e.target.value,
                                  }))}
                                />
                              ) : serviceRecord.hours}
                            </td>
                            <td>
                              {editingServiceID === serviceRecord.servicehoursID ? (
                                <input
                                  aria-label="Service date"
                                  type="date"
                                  value={serviceDraft.service_date}
                                  onChange={(e) => setServiceDraft((previous) => ({
                                    ...previous, service_date: e.target.value,
                                  }))}
                                />
                              ) : serviceRecord.date}
                            </td>
                            {canAwardHours && (
                              <td className="service-history-actions">
                                {editingServiceID === serviceRecord.servicehoursID ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => saveServiceChanges(serviceRecord)}
                                      disabled={savingServiceChanges}
                                    >
                                      Save
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingServiceID(null);
                                        setServiceDraft(null);
                                      }}
                                      disabled={savingServiceChanges}
                                    >
                                      Cancel
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => startEditingService(serviceRecord)}
                                      disabled={savingServiceChanges || editingServiceID !== null}
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => deleteServiceRecord(serviceRecord)}
                                      disabled={savingServiceChanges || editingServiceID !== null}
                                    >
                                      Delete
                                    </button>
                                  </>
                                )}
                              </td>
                            )}
                          </tr>
                        ));
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
