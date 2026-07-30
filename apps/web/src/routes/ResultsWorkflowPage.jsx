import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { apiRequest } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { FormField } from '../components/FormField.jsx';

export function ResultsWorkflowPage() {
  const [form, setForm] = useState({
    academicYearId: '',
    termId: '',
    classLevelId: '',
    streamId: '',
    comment: '',
  });
  const [message, setMessage] = useState('');
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['results'],
    queryFn: () => apiRequest('/results'),
  });
  const processMutation = useMutation({
    mutationFn: () =>
      apiRequest('/results/process', {
        method: 'POST',
        body: {
          academicYearId: form.academicYearId,
          termId: form.termId,
          classLevelId: form.classLevelId,
          streamId: form.streamId,
          gpaEnabled: true,
        },
      }),
    onSuccess: (payload) => {
      setMessage(`Processed ${payload.data.results.length} result records.`);
      queryClient.invalidateQueries({ queryKey: ['results'] });
    },
  });
  const transitionMutation = useMutation({
    mutationFn: ({ id, action }) =>
      apiRequest(`/results/${id}/${action}`, {
        method: 'POST',
        body: { comment: form.comment || undefined },
      }),
    onSuccess: (payload) => {
      setMessage(`Result moved to ${payload.data.result.status}.`);
      queryClient.invalidateQueries({ queryKey: ['results'] });
    },
  });
  const results = query.data?.data?.results ?? [];
  const update = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  return (
    <section className="panel">
      <p className="eyebrow">Academic workflow</p>
      <h2>Results workflow</h2>
      {message ? <p role="status">{message}</p> : null}
      {query.isLoading ? <p aria-live="polite">Loading results...</p> : null}
      {query.isError || processMutation.isError || transitionMutation.isError ? (
        <p role="alert">Result workflow action could not be completed.</p>
      ) : null}
      <div className="stack-form">
        {['academicYearId', 'termId', 'classLevelId', 'streamId', 'comment'].map((field) => (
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
          onClick={() => processMutation.mutate()}
          disabled={processMutation.isPending}
        >
          Process results
        </Button>
      </div>
      <div className="responsive-records" aria-label="Results workflow">
        {results.map((result) => (
          <article className="record-card" key={result.id}>
            <h3>{result.studentId?.firstName ?? result.studentId}</h3>
            <dl className="compact-list">
              <div>
                <dt>Status</dt>
                <dd>{result.status}</dd>
              </div>
              <div>
                <dt>Average</dt>
                <dd>{result.average}</dd>
              </div>
              <div>
                <dt>Position</dt>
                <dd>{result.position ?? 'Pending'}</dd>
              </div>
              <div>
                <dt>Promotion</dt>
                <dd>{result.promotionEligibility}</dd>
              </div>
            </dl>
            <div className="button-row">
              {['submit', 'review', 'approve', 'release'].map((action) => (
                <Button
                  key={action}
                  type="button"
                  onClick={() => transitionMutation.mutate({ id: result.id, action })}
                  disabled={transitionMutation.isPending}
                >
                  {action}
                </Button>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
