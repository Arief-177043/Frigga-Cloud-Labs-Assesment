import { STATUSES, formatDate } from './constants.js';

export default function ApplicationTable({ applications, onEdit, onDelete, onStatusChange }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col">Company and role</th>
            <th scope="col">Stage</th>
            <th scope="col">Applied</th>
            <th scope="col">Location</th>
            <th scope="col"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {applications.map((app) => (
            <tr key={app._id}>
              <td>
                <div className="company">{app.company}</div>
                <div className="role">
                  {app.jobLink ? <a href={app.jobLink} target="_blank" rel="noopener noreferrer">{app.role}</a> : app.role}
                </div>
              </td>
              <td>
                <select
                  className={`status-select s-${app.status}`}
                  value={app.status}
                  aria-label={`Stage for ${app.company}`}
                  onChange={(e) => onStatusChange(app, e.target.value)}
                >
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </td>
              <td className="muted">{formatDate(app.appliedDate)}</td>
              <td className="muted">{app.location || '—'}</td>
              <td className="row-actions">
                <button className="btn link" onClick={() => onEdit(app)}>Edit</button>
                <button className="btn link danger-text" onClick={() => onDelete(app)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
