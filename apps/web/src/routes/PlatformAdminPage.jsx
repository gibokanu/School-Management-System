import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { apiRequest } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { FormField } from '../components/FormField.jsx';

export function PlatformAdminPage() {
  const [form, setForm] = useState({
    maintenanceMessage: 'Scheduled maintenance',
    backupRetentionDays: '30',
    fromAcademicYearId: '',
    toAcademicYearId: '',
  });
  const [message, setMessage] = useState('');
  const queryClient = useQueryClient();
  const configQuery = useQuery({
    queryKey: ['platform-config'],
    queryFn: () => apiRequest('/platform/config'),
  });
  const healthQuery = useQuery({
    queryKey: ['platform-health'],
    queryFn: () => apiRequest('/platform/health'),
  });
  const backupsQuery = useQuery({
    queryKey: ['platform-backups'],
    queryFn: () => apiRequest('/platform/backups'),
  });
  const updateConfig = useMutation({
    mutationFn: () =>
      apiRequest('/platform/config', {
        method: 'PATCH',
        body: {
          featureFlags: { reportingExports: true },
          maintenanceMode: { enabled: false, message: form.maintenanceMessage },
          platformSettings: { backupRetentionDays: Number(form.backupRetentionDays) },
        },
      }),
    onSuccess: () => {
      setMessage('Platform configuration saved.');
      queryClient.invalidateQueries({ queryKey: ['platform-config'] });
    },
  });
  const backup = useMutation({
    mutationFn: () => apiRequest('/platform/backups', { method: 'POST' }),
    onSuccess: () => {
      setMessage('Backup request queued.');
      queryClient.invalidateQueries({ queryKey: ['platform-backups'] });
    },
  });
  const validation = useMutation({
    mutationFn: () => apiRequest('/platform/validation'),
    onSuccess: (payload) =>
      setMessage(`Validation ran ${payload.data.validation.checks.length} checks.`),
  });
  const rollover = useMutation({
    mutationFn: () =>
      apiRequest('/platform/rollover/preview', {
        method: 'POST',
        body: {
          fromAcademicYearId: form.fromAcademicYearId,
          toAcademicYearId: form.toAcademicYearId || undefined,
        },
      }),
    onSuccess: (payload) =>
      setMessage(`Rollover preview for ${payload.data.rollover.fromAcademicYear}.`),
  });
  const update = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));
  const config = configQuery.data?.data?.config;
  const health = healthQuery.data?.data?.health;
  const backups = backupsQuery.data?.data?.backups ?? [];

  return (
    <section className="panel">
      <p className="eyebrow">Administration</p>
      <h2>Platform operations</h2>
      {message ? <p role="status">{message}</p> : null}
      {configQuery.isError || healthQuery.isError || backupsQuery.isError ? (
        <p role="alert">Platform operations could not be loaded.</p>
      ) : null}
      {health ? (
        <dl className="summary-list">
          <div>
            <dt>System status</dt>
            <dd>{health.status}</dd>
          </div>
          <div>
            <dt>Database</dt>
            <dd>{health.database}</dd>
          </div>
        </dl>
      ) : null}
      <div className="stack-form">
        <FormField
          id="maintenanceMessage"
          label="maintenanceMessage"
          value={form.maintenanceMessage}
          onChange={update('maintenanceMessage')}
        />
        <FormField
          id="backupRetentionDays"
          label="backupRetentionDays"
          value={form.backupRetentionDays}
          onChange={update('backupRetentionDays')}
        />
        <FormField
          id="fromAcademicYearId"
          label="fromAcademicYearId"
          value={form.fromAcademicYearId}
          onChange={update('fromAcademicYearId')}
        />
        <FormField
          id="toAcademicYearId"
          label="toAcademicYearId"
          value={form.toAcademicYearId}
          onChange={update('toAcademicYearId')}
        />
        <div className="button-row">
          <Button type="button" onClick={() => updateConfig.mutate()}>
            Save platform configuration
          </Button>
          <Button type="button" onClick={() => backup.mutate()}>
            Initiate backup
          </Button>
          <Button type="button" onClick={() => validation.mutate()}>
            Run validation
          </Button>
          <Button type="button" onClick={() => rollover.mutate()}>
            Preview rollover
          </Button>
        </div>
      </div>
      {config ? <p>Exports enabled: {String(config.featureFlags?.reportingExports)}</p> : null}
      <div className="responsive-records" aria-label="Backup history">
        {backups.map((record) => (
          <article className="record-card" key={record.id}>
            <h3>{record.status}</h3>
            <p>{record.type}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
