import { useCallback, useEffect, useState } from 'react';
import api, { parseError } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import PipelineBar from '../components/PipelineBar.jsx';
import ApplicationTable from '../components/ApplicationTable.jsx';
import ApplicationForm from '../components/ApplicationForm.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState(null);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formState, setFormState] = useState(null); // null | { application?: app }
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Wait 300ms after typing stops before querying the API.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setError('');
    try {
      const [list, st] = await Promise.all([
        api.get('/applications', { params: { status: status || undefined, q: debouncedSearch || undefined } }),
        api.get('/applications/stats'),
      ]);
      setApplications(list.data.applications);
      setStats(st.data.stats);
    } catch (err) {
      setError(parseError(err).message);
    } finally {
      setLoading(false);
    }
  }, [status, debouncedSearch]);

  useEffect(() => { load(); }, [load]);

  const changeStatus = async (app, newStatus) => {
    try {
      await api.put(`/applications/${app._id}`, { status: newStatus });
      await load();
    } catch (err) {
      setError(parseError(err).message);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/applications/${toDelete._id}`);
      setToDelete(null);
      await load();
    } catch (err) {
      setError(parseError(err).message);
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const filtering = Boolean(status || debouncedSearch);
  const hasAny = stats?.total > 0;

  return (
    <>
      <header className="topbar">
        <span className="brand">Pipeline</span>
        <div className="topbar-right">
          <span className="who">{user.name}</span>
          <button className="btn ghost" onClick={logout}>Log out</button>
        </div>
      </header>

      <main className="container">
        <PipelineBar stats={stats} active={status} onSelect={setStatus} />

        <div className="toolbar">
          <div className="search">
            <label htmlFor="search" className="sr-only">Search by company or role</label>
            <input id="search" type="search" placeholder="Search company or role" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button className="btn primary" onClick={() => setFormState({})}>Add application</button>
        </div>

        {error && (
          <p className="banner error" role="alert">
            {error} <button className="btn link" onClick={load}>Try again</button>
          </p>
        )}

        {loading ? (
          <p className="page-status">Loading your applications…</p>
        ) : applications.length > 0 ? (
          <ApplicationTable applications={applications} onEdit={(a) => setFormState({ application: a })} onDelete={setToDelete} onStatusChange={changeStatus} />
        ) : (
          <div className="empty">
            {filtering && hasAny ? (
              <>
                <h2>No matches</h2>
                <p>Nothing fits the current stage or search.</p>
                <button className="btn ghost" onClick={() => { setStatus(''); setSearch(''); }}>Clear filters</button>
              </>
            ) : (
              <>
                <h2>No applications yet</h2>
                <p>Add the first role you applied for and move it along the pipeline as things progress.</p>
                <button className="btn primary" onClick={() => setFormState({})}>Add your first application</button>
              </>
            )}
          </div>
        )}
      </main>

      {formState && (
        <ApplicationForm
          application={formState.application}
          onClose={() => setFormState(null)}
          onSaved={() => { setFormState(null); load(); }}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          title="Delete this application?"
          message={`${toDelete.role} at ${toDelete.company} will be removed permanently.`}
          confirmLabel="Delete application"
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  );
}
