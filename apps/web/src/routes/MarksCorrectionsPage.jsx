import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { apiRequest } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { FormField } from '../components/FormField.jsx';

export function MarksCorrectionsPage() {
  const [markId, setMarkId] = useState('');
  const [coursework, setCoursework] = useState('');
  const [exam, setExam] = useState('');
  const [reason, setReason] = useState('Verified script correction.');
  const [message, setMessage] = useState('');
  const marks = useQuery({ queryKey: ['marks-corrections'], queryFn: () => apiRequest('/marks') });
  const mutation = useMutation({
    mutationFn: () =>
      apiRequest(`/marks/${markId}/correct`, {
        method: 'POST',
        body: {
          reason,
          components: [
            { code: 'CW', rawScore: Number(coursework) },
            { code: 'EXAM', rawScore: Number(exam) },
          ],
        },
      }),
    onSuccess: () => setMessage('Marks correction saved.'),
  });

  return (
    <section className="panel">
      <p className="eyebrow">Academics</p>
      <h2>Marks corrections</h2>
      {message ? <p role="status">{message}</p> : null}
      {mutation.isError ? <p role="alert">Correction could not be saved.</p> : null}
      <div className="stack-form">
        <FormField
          id="markId"
          label="Mark ID"
          value={markId}
          onChange={(event) => setMarkId(event.target.value)}
        />
        <p className="form-help">
          {(marks.data?.data?.marks ?? [])
            .map((item) => `${item.id}: ${item.calculation.grade}`)
            .join(' | ') || 'No submitted marks available yet.'}
        </p>
        <FormField
          id="correctionCoursework"
          label="Coursework raw score"
          value={coursework}
          onChange={(event) => setCoursework(event.target.value)}
        />
        <FormField
          id="correctionExam"
          label="Exam raw score"
          value={exam}
          onChange={(event) => setExam(event.target.value)}
        />
        <FormField
          id="correctionReason"
          label="Reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
        <Button type="button" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
          Save correction
        </Button>
      </div>
    </section>
  );
}
