import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { apiRequest } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { FormField } from '../components/FormField.jsx';

function today() {
  return new Date().toISOString().slice(0, 10);
}

export function AttendanceCorrectionsPage() {
  const [date, setDate] = useState(today());
  const [reason, setReason] = useState('Correction approved by administration.');
  const [message, setMessage] = useState('');
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['attendance-corrections', date],
    queryFn: () => apiRequest(`/attendance?date=${date}`),
  });
  const mutation = useMutation({
    mutationFn: ({ id, status }) =>
      apiRequest(`/attendance/${id}/correct`, {
        method: 'POST',
        body: { status, reason },
      }),
    onSuccess: () => {
      setMessage('Attendance correction saved.');
      queryClient.invalidateQueries({ queryKey: ['attendance-corrections', date] });
    },
  });
  const records = query.data?.data?.attendanceRecords ?? [];

  return (
    <section className="panel">
      <p className="eyebrow">Attendance</p>
      <h2>Attendance corrections</h2>
      {message ? <p role="status">{message}</p> : null}
      {mutation.isError ? <p role="alert">Correction could not be saved.</p> : null}
      <div className="stack-form">
        <FormField
          id="correctionDate"
          label="Attendance date"
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
        <FormField
          id="correctionReason"
          label="Correction reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </div>
      {query.isLoading ? <p aria-live="polite">Loading attendance records...</p> : null}
      <div className="responsive-records" aria-label="Attendance corrections">
        {!query.isLoading && records.length === 0 ? (
          <p>No attendance records for this date.</p>
        ) : null}
        {records.map((record) => (
          <article className="record-card" key={record.id}>
            <h3>
              {record.studentId?.firstName} {record.studentId?.lastName}
            </h3>
            <p>{record.status}</p>
            <div className="status-grid">
              {['present', 'absent', 'late', 'excused', 'sick'].map((status) => (
                <Button
                  key={status}
                  type="button"
                  variant="secondary"
                  onClick={() => mutation.mutate({ id: record.id, status })}
                >
                  {status}
                </Button>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
