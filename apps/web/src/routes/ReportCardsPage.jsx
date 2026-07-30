import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { apiRequest } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { FormField } from '../components/FormField.jsx';

export function ReportCardsPage() {
  const [form, setForm] = useState({ resultId: '', teacherComment: '', headteacherComment: '' });
  const [reportCard, setReportCard] = useState(null);
  const query = useQuery({
    queryKey: ['released-results'],
    queryFn: () => apiRequest('/results?status=released'),
  });
  const mutation = useMutation({
    mutationFn: () =>
      apiRequest(`/report-cards/${form.resultId}/generate`, {
        method: 'POST',
        body: {
          teacherComment: form.teacherComment || undefined,
          headteacherComment: form.headteacherComment || undefined,
        },
      }),
    onSuccess: (payload) => setReportCard(payload.data.reportCard),
  });
  const results = query.data?.data?.results ?? [];
  const snapshot = reportCard?.snapshot;
  const update = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  return (
    <section className="panel">
      <p className="eyebrow">Academic records</p>
      <h2>Report cards</h2>
      {mutation.isSuccess ? <p role="status">Report card generated.</p> : null}
      {query.isError || mutation.isError ? (
        <p role="alert">Report card could not be generated.</p>
      ) : null}
      <div className="stack-form">
        <FormField
          id="resultId"
          label="resultId"
          value={form.resultId}
          onChange={update('resultId')}
        />
        <FormField
          id="teacherComment"
          label="teacherComment"
          value={form.teacherComment}
          onChange={update('teacherComment')}
        />
        <FormField
          id="headteacherComment"
          label="headteacherComment"
          value={form.headteacherComment}
          onChange={update('headteacherComment')}
        />
        <Button type="button" onClick={() => mutation.mutate()} disabled={mutation.isPending}>
          Generate report card
        </Button>
      </div>
      <div className="responsive-records" aria-label="Released results">
        {results.map((result) => (
          <article className="record-card" key={result.id}>
            <h3>{result.studentId?.firstName ?? result.studentId}</h3>
            <p>{result.status}</p>
            <p>{result.average}</p>
          </article>
        ))}
      </div>
      {snapshot ? (
        <article className="report-print-view" aria-label="Printable report card">
          <h3>{snapshot.school?.name}</h3>
          <p>
            {snapshot.student?.firstName} {snapshot.student?.lastName}
          </p>
          <dl className="summary-list">
            <div>
              <dt>Total</dt>
              <dd>{snapshot.total}</dd>
            </div>
            <div>
              <dt>Average</dt>
              <dd>{snapshot.average}</dd>
            </div>
            <div>
              <dt>Pass status</dt>
              <dd>{snapshot.passStatus}</dd>
            </div>
            <div>
              <dt>Attendance</dt>
              <dd>{snapshot.attendance?.percentage}%</dd>
            </div>
          </dl>
          <div className="responsive-records">
            {(snapshot.subjects ?? []).map((subject) => (
              <article className="record-card" key={subject.markRecordId}>
                <h4>{subject.subjectName}</h4>
                <p>{subject.finalMark}</p>
                <p>{subject.grade}</p>
                <p>{subject.remark}</p>
              </article>
            ))}
          </div>
        </article>
      ) : null}
    </section>
  );
}
