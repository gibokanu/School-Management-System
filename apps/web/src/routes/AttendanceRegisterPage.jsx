import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { apiRequest } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { FormField } from '../components/FormField.jsx';

const statuses = ['present', 'absent', 'late', 'excused', 'sick'];

function today() {
  return new Date().toISOString().slice(0, 10);
}

export function AttendanceRegisterPage() {
  const [date, setDate] = useState(today());
  const [classLevelId, setClassLevelId] = useState('');
  const [streamId, setStreamId] = useState('');
  const [marks, setMarks] = useState({});
  const [message, setMessage] = useState('');

  const students = useQuery({
    queryKey: ['attendance-students', classLevelId, streamId],
    queryFn: () => apiRequest(`/students?classLevelId=${classLevelId}&streamId=${streamId}`),
    enabled: Boolean(classLevelId && streamId),
  });
  const classLevels = useQuery({
    queryKey: ['attendance-class-levels'],
    queryFn: () => apiRequest('/class-levels'),
  });
  const streams = useQuery({
    queryKey: ['attendance-streams'],
    queryFn: () => apiRequest('/streams'),
  });

  const studentRows = students.data?.data?.students ?? [];
  const records = studentRows.map((student) => ({
    studentId: student.id,
    status: marks[student.id] ?? 'present',
  }));

  const mutation = useMutation({
    mutationFn: () =>
      apiRequest('/attendance/bulk', {
        method: 'POST',
        body: { attendanceDate: date, classLevelId, streamId, records },
      }),
    onSuccess: (payload) => {
      setMessage(`Saved ${payload.data.attendanceRecords.length} attendance records.`);
    },
  });

  return (
    <section className="panel">
      <p className="eyebrow">Attendance</p>
      <h2>Daily attendance register</h2>
      {message ? <p role="status">{message}</p> : null}
      {mutation.isError ? <p role="alert">Attendance could not be saved.</p> : null}

      <div className="stack-form">
        <FormField
          id="attendanceDate"
          label="Attendance date"
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
        <FormField
          id="classLevelId"
          label="Class level ID"
          value={classLevelId}
          onChange={(event) => setClassLevelId(event.target.value)}
        />
        <p className="form-help">
          {(classLevels.data?.data?.classLevels ?? [])
            .map((item) => `${item.name}: ${item.id}`)
            .join(' | ') || 'No class levels available yet.'}
        </p>
        <FormField
          id="streamId"
          label="Stream ID"
          value={streamId}
          onChange={(event) => setStreamId(event.target.value)}
        />
        <p className="form-help">
          {(streams.data?.data?.streams ?? [])
            .map((item) => `${item.name}: ${item.id}`)
            .join(' | ') || 'No streams available yet.'}
        </p>
      </div>

      {students.isLoading ? <p aria-live="polite">Loading class register...</p> : null}
      <div className="responsive-records" aria-label="Attendance register">
        {!students.isLoading && classLevelId && streamId && studentRows.length === 0 ? (
          <p>No active students found for this class and stream.</p>
        ) : null}
        {studentRows.map((student) => (
          <article className="record-card" key={student.id}>
            <h3>
              {student.firstName} {student.lastName}
            </h3>
            <p>{student.admissionNumber}</p>
            <div className="status-grid">
              {statuses.map((status) => (
                <label key={status}>
                  <input
                    type="radio"
                    name={`status-${student.id}`}
                    value={status}
                    checked={(marks[student.id] ?? 'present') === status}
                    onChange={() => setMarks((current) => ({ ...current, [student.id]: status }))}
                  />
                  {status}
                </label>
              ))}
            </div>
          </article>
        ))}
      </div>
      <Button
        type="button"
        disabled={!records.length || mutation.isPending}
        onClick={() => mutation.mutate()}
      >
        {mutation.isPending ? 'Saving register' : 'Save register'}
      </Button>
    </section>
  );
}
