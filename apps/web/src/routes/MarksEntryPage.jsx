import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';

import { apiRequest } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { FormField } from '../components/FormField.jsx';
import { clearDraft, loadDraft, saveDraft } from '../utils/draft-storage.js';

const draftKey = 'ssms.marks-entry.draft.v1';

function draftStatus({ isError, hasSuccess, hasUnsavedDraft, restored }) {
  if (isError) return 'Save failed. Marks draft is preserved; retry when connected.';
  if (hasSuccess) return 'Marks synced. Local draft cleared.';
  if (restored) return 'Recovered unsaved marks draft.';
  if (hasUnsavedDraft) return 'Marks draft saved on this device.';
  return 'No unsaved marks draft.';
}

export function MarksEntryPage() {
  const initialDraft = useMemo(
    () =>
      loadDraft(draftKey, {
        assessmentDefinitionId: '',
        studentId: '',
        coursework: '',
        exam: '',
        entryStatus: 'draft',
      }),
    [],
  );
  const [assessmentDefinitionId, setAssessmentDefinitionId] = useState(
    initialDraft.assessmentDefinitionId,
  );
  const [studentId, setStudentId] = useState(initialDraft.studentId);
  const [coursework, setCoursework] = useState(initialDraft.coursework);
  const [exam, setExam] = useState(initialDraft.exam);
  const [entryStatus, setEntryStatus] = useState(initialDraft.entryStatus);
  const [message, setMessage] = useState('');
  const definitions = useQuery({
    queryKey: ['marks-definitions'],
    queryFn: () => apiRequest('/assessment-definitions'),
  });
  const marks = useQuery({
    queryKey: ['marks-list', assessmentDefinitionId],
    queryFn: () => apiRequest(`/marks?assessmentDefinitionId=${assessmentDefinitionId}`),
    enabled: Boolean(assessmentDefinitionId),
  });
  const mutation = useMutation({
    mutationFn: () =>
      apiRequest('/marks/bulk', {
        method: 'POST',
        body: {
          assessmentDefinitionId,
          status: entryStatus,
          marks: [
            {
              studentId,
              components: [
                { code: 'CW', rawScore: Number(coursework) },
                { code: 'EXAM', rawScore: Number(exam) },
              ],
            },
          ],
        },
      }),
    onSuccess: (payload) => {
      setMessage(`Saved ${payload.data.marks.length} mark record.`);
      clearDraft(draftKey);
      marks.refetch();
    },
    onError: () => {
      saveDraft(draftKey, { assessmentDefinitionId, studentId, coursework, exam, entryStatus });
    },
  });

  useEffect(() => {
    saveDraft(draftKey, { assessmentDefinitionId, studentId, coursework, exam, entryStatus });
  }, [assessmentDefinitionId, studentId, coursework, exam, entryStatus]);
  const hasUnsavedDraft = Boolean(
    assessmentDefinitionId || studentId || coursework || exam || entryStatus !== 'draft',
  );
  const syncStatus = draftStatus({
    isError: mutation.isError,
    hasSuccess: Boolean(message),
    hasUnsavedDraft,
    restored: initialDraft.restored,
  });

  return (
    <section className="panel">
      <p className="eyebrow">Academics</p>
      <h2>Marks entry</h2>
      {message ? <p role="status">{message}</p> : null}
      <p aria-live="polite">{syncStatus}</p>
      {mutation.isError ? (
        <p role="alert">Marks could not be saved. Your draft is still available.</p>
      ) : null}
      <div className="stack-form">
        <FormField
          id="assessmentDefinitionId"
          label="Assessment definition ID"
          value={assessmentDefinitionId}
          onChange={(event) => setAssessmentDefinitionId(event.target.value)}
        />
        <p className="form-help">
          {(definitions.data?.data?.assessmentDefinitions ?? [])
            .map((item) => `${item.name}: ${item.id}`)
            .join(' | ') || 'No definitions available yet.'}
        </p>
        <FormField
          id="studentId"
          label="Student ID"
          value={studentId}
          onChange={(event) => setStudentId(event.target.value)}
        />
        <FormField
          id="coursework"
          label="Coursework raw score"
          value={coursework}
          onChange={(event) => setCoursework(event.target.value)}
        />
        <FormField
          id="exam"
          label="Exam raw score"
          value={exam}
          onChange={(event) => setExam(event.target.value)}
        />
        <FormField
          id="entryStatus"
          label="Entry status"
          value={entryStatus}
          onChange={(event) => setEntryStatus(event.target.value)}
        />
        <Button type="button" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
          Save marks
        </Button>
      </div>
      <div className="responsive-records" aria-label="Mark records">
        {(marks.data?.data?.marks ?? []).map((mark) => (
          <article className="record-card" key={mark.id}>
            <h3>{mark.studentId?.firstName ?? mark.studentId}</h3>
            <p>
              {mark.calculation.total} - {mark.calculation.grade}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
