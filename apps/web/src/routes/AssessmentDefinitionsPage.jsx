import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { apiRequest } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { FormField } from '../components/FormField.jsx';

export function AssessmentDefinitionsPage() {
  const [form, setForm] = useState({
    name: 'Term Assessment',
    academicYearId: '',
    termId: '',
    classLevelId: '',
    streamId: '',
    subjectId: '',
    assessmentConfigurationId: '',
    gradingScaleId: '',
  });
  const [message, setMessage] = useState('');
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['assessment-definitions'],
    queryFn: () => apiRequest('/assessment-definitions'),
  });
  const mutation = useMutation({
    mutationFn: () =>
      apiRequest('/assessment-definitions', {
        method: 'POST',
        body: { ...form, status: 'active' },
      }),
    onSuccess: () => {
      setMessage('Assessment definition saved.');
      queryClient.invalidateQueries({ queryKey: ['assessment-definitions'] });
    },
  });
  const update = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));
  const definitions = query.data?.data?.assessmentDefinitions ?? [];

  return (
    <section className="panel">
      <p className="eyebrow">Academics</p>
      <h2>Assessment definitions</h2>
      {message ? <p role="status">{message}</p> : null}
      {mutation.isError ? <p role="alert">Assessment definition could not be saved.</p> : null}
      <div className="stack-form">
        {Object.keys(form).map((field) => (
          <FormField
            key={field}
            id={field}
            label={field}
            value={form[field]}
            onChange={update(field)}
          />
        ))}
        <Button type="button" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
          Save assessment definition
        </Button>
      </div>
      <div className="responsive-records" aria-label="Assessment definitions">
        {definitions.map((definition) => (
          <article className="record-card" key={definition.id}>
            <h3>{definition.name}</h3>
            <p>{definition.status}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
