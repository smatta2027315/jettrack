// Purpose: Allow instructors to review accounts and assign or change user roles.
import { useEffect, useState } from 'react';
import AppSidebar from '../components/AppSidebar';
import PageHeader from '../components/PageHeader';
import './Users.css';

const SUPER_INSTRUCTOR_EMAIL = 'matta@gmail.com';

export default function Users() {
  // Keep account data, unsaved role choices, and request feedback in page state.
  const [users, setUsers] = useState([]);
  const [roleDrafts, setRoleDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshError, setRefreshError] = useState('');
  const [assignmentError, setAssignmentError] = useState('');
  const [assignmentMessage, setAssignmentMessage] = useState('');
  const [savingUserID, setSavingUserID] = useState(null);

  // Load the user list and periodically refresh status changes after users sign in.
  useEffect(() => {
    let active = true;

    async function fetchUsers(isInitialLoad = false) {
      try {
        const response = await fetch('/api/users', { credentials: 'include' });
        if (!response.ok) {
          const result = await response.json().catch(() => ({}));
          throw new Error(result.error || `Unable to load users (${response.status})`);
        }

        const result = await response.json();
        if (!Array.isArray(result)) {
          throw new Error('The server returned an invalid users response.');
        }

        if (!active) return;
        setUsers(result);
        setError('');
        setRefreshError('');
      } catch (err) {
        if (!active) return;
        const message = err.message || 'Unable to load users.';
        if (isInitialLoad) setError(message);
        else setRefreshError(message);
      } finally {
        if (active && isInitialLoad) setLoading(false);
      }
    }

    fetchUsers(true);
    const refreshInterval = window.setInterval(() => {
      if (document.visibilityState === 'visible') fetchUsers();
    }, 15000);

    return () => {
      active = false;
      window.clearInterval(refreshInterval);
    };
  }, []);

  // Save a role assignment and update the matching row without reloading the page.
  async function assignRole(userID, role) {
    setAssignmentError('');
    setAssignmentMessage('');
    setSavingUserID(userID);

    try {
      const response = await fetch(`/api/users/${userID}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ role })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || `Unable to assign role (${response.status})`);
      }

      setUsers((currentUsers) => currentUsers.map((user) => (
        user.userID === result.user.userID ? result.user : user
      )));
      setRoleDrafts((currentDrafts) => {
        const nextDrafts = { ...currentDrafts };
        delete nextDrafts[userID];
        return nextDrafts;
      });
      setAssignmentMessage('Role updated. The account will remain pending until the user signs in.');
    } catch (err) {
      setAssignmentError(err.message || 'Unable to assign role.');
    } finally {
      setSavingUserID(null);
    }
  }

  // Render account status and the role selector for each unlocked user.
  return (
    <div className="users-screen">
      <AppSidebar />
      <main className="users-main">
        <PageHeader title="Users" />

        <p className="users-intro">
          Assign roles to new accounts or update a user's role as their responsibilities change.
        </p>

        {loading ? (
          <p className="users-message">Loading users...</p>
        ) : error ? (
          <p className="users-alert" role="alert">{error}</p>
        ) : (
          <section className="users-panel" aria-label="User accounts">
            {/* List account identity and status beside each editable role assignment. */}
            {assignmentError && <p className="users-alert" role="alert">{assignmentError}</p>}
            {assignmentMessage && <p className="users-success" role="status">{assignmentMessage}</p>}
            {refreshError && <p className="users-alert" role="alert">{refreshError}</p>}
            {users.length === 0 ? (
              <p>No users found.</p>
            ) : (
              <div className="users-table-wrapper">
                <table className="users-table">
                  <thead>
                    <tr>
                      <th scope="col">Name</th>
                      <th scope="col">Email</th>
                      <th scope="col">Role</th>
                      <th scope="col">Status</th>
                      <th scope="col">Manage role</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => {
                      const name = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.email;
                      const selectedRole = roleDrafts[user.userID] ?? user.role ?? '';
                      const roleLocked = user.email?.trim().toLowerCase() === SUPER_INSTRUCTOR_EMAIL;

                      return (
                        <tr key={user.userID ?? user.userid ?? user.email}>
                          <td>{name}</td>
                          <td>{user.email}</td>
                          <td>{user.role || 'Unassigned'}</td>
                          <td>
                            {user.accountStatus
                              ? `${user.accountStatus[0].toUpperCase()}${user.accountStatus.slice(1)}`
                              : '—'}
                          </td>
                          <td>
                            {roleLocked ? (
                              <span className="user-role-locked">Super Instructor - role locked</span>
                            ) : (
                              <div className="user-role-actions">
                                <select
                                  aria-label={`Role for ${name}`}
                                  value={selectedRole}
                                  disabled={savingUserID !== null}
                                  onChange={(event) => setRoleDrafts((currentDrafts) => ({
                                    ...currentDrafts,
                                    [user.userID]: event.target.value,
                                  }))}
                                >
                                  <option value="" disabled>Select role</option>
                                  {['Cadet', 'Cadet Leader', 'Instructor'].map((role) => (
                                    <option key={role} value={role}>{role}</option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  disabled={savingUserID !== null || !selectedRole || selectedRole === user.role}
                                  onClick={() => assignRole(user.userID, selectedRole)}
                                >
                                  {savingUserID === user.userID
                                    ? 'Saving...'
                                    : user.role ? 'Update' : 'Assign'}
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
