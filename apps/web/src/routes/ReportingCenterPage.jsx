import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { apiRequest } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { FormField } from '../components/FormField.jsx';

const reportTypes = [
  'student-enrollment',
  'attendance',
  'finance',
  'academic-performance',
  'promotion',
  'audit',
];

export function ReportingCenterPage() {
  const [filters, setFilters] = useState({
    type: 'student-enrollment',
    academicYearId: '',
    termId: '',
    classLevelId: '',
    streamId: '',
    status: '',
  });
  const [message, setMessage] = useState('');
  const queryString = new URLSearchParams(
    Object.fromEntries(Object.entries(filters).filter(([key, value]) => key !== 'type' && value)),
  ).toString();
  const query = useQuery({
    queryKey: ['platform-report', filters],
    queryFn: () =>
      apiRequest(`/platform/reports/${filters.type}${queryString ? `?${queryString}` : ''}`),
  });
  const report = query.data?.data?.report;
  const update = (key) => (event) =>
    setFilters((current) => ({ ...current, [key]: event.target.value }));
  const exportUrl = (format) =>
    `/platform/reports/${filters.type}/export?format=${format}${queryString ? `&${queryString}` : ''}`;

  async function exportReport(format) {
    await apiRequest(exportUrl(format));
    setMessage(`${format.toUpperCase()} export prepared.`);
  }

  return (
    <section className="panel">
      <p className="eyebrow">Reporting</p>
      <h2>Reporting center</h2>
      {message ? <p role="status">{message}</p> : null}
      {query.isLoading ? <p aria-live="polite">Loading report...</p> : null}
      {query.isError ? <p role="alert">Report could not be loaded.</p> : null}
      <div className="stack-form">
        <label htmlFor="type">type</label>
        <select id="type" value={filters.type} onChange={update('type')}>
          {reportTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
        {['academicYearId', 'termId', 'classLevelId', 'streamId', 'status'].map((field) => (
          <FormField
            key={field}
            id={field}
            label={field}
            value={filters[field]}
            onChange={update(field)}
          />
        ))}
        <div className="button-row">
          <Button type="button" onClick={() => exportReport('csv')}>
            Export CSV
          </Button>
          <Button type="button" onClick={() => exportReport('excel')}>
            Export Excel
          </Button>
        </div>
      </div>
      <div className="responsive-records" aria-label="Report rows">
        {(report?.rows ?? []).map((row) => (
          <article className="record-card" key={row.id}>
            <h3>{row.admissionNumber ?? row.action ?? row.type ?? row.status ?? row.id}</h3>
            <dl className="compact-list">
              {(report?.columns ?? []).slice(0, 4).map((column) => (
                <div key={column}>
                  <dt>{column}</dt>
                  <dd>{row[column] ?? ''}</dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
      </div>
    </section>
  );
}
