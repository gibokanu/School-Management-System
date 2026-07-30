import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { apiRequest } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { FormField } from '../components/FormField.jsx';

export function AcademicProgressionPage() {
  const [form, setForm] = useState({
    studentResultIds: '',
    toAcademicYearId: '',
    toClassLevelId: '',
    reason: '',
  });
  const [message, setMessage] = useState('');
  const historyQuery = useQuery({
    queryKey: ['academic-history'],
    queryFn: () => apiRequest('/academic-history'),
  });
  const promotionMutation = useMutation({
    mutationFn: () =>
      apiRequest('/promotions/execute', {
        method: 'POST',
        body: {
          studentResultIds: form.studentResultIds
            .split(',')
            .map((value) => value.trim())
            .filter(Boolean),
          toAcademicYearId: form.toAcademicYearId || undefined,
          toClassLevelId: form.toClassLevelId || undefined,
          reason: form.reason || undefined,
        },
      }),
    onSuccess: (payload) =>
      setMessage(`Created ${payload.data.promotions.length} promotion records.`),
  });
  const history = historyQuery.data?.data?.history ?? [];
  const update = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  return (
    <section className="panel">
      <p className="eyebrow">Academic progression</p>
      <h2>Promotion workflow</h2>
      {message ? <p role="status">{message}</p> : null}
      {historyQuery.isError || promotionMutation.isError ? (
        <p role="alert">Promotion action could not be completed.</p>
      ) : null}
      <div className="stack-form">
        {['studentResultIds', 'toAcademicYearId', 'toClassLevelId', 'reason'].map((field) => (
          <FormField
            key={field}
            id={field}
            label={field}
            value={form[field]}
            onChange={update(field)}
          />
        ))}
        <Button
          type="button"
          onClick={() => promotionMutation.mutate()}
          disabled={promotionMutation.isPending}
        >
          Execute promotion
        </Button>
      </div>
      <div className="responsive-records" aria-label="Academic history">
        {history.map((record) => (
          <article className="record-card" key={record.id ?? record._id}>
            <h3>{record.snapshot?.student?.firstName ?? record.studentId}</h3>
            <p>{record.snapshot?.promotionDecision}</p>
            <p>{record.snapshot?.average}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
