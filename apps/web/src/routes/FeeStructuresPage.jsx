import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { apiRequest } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { FormField } from '../components/FormField.jsx';

export function FeeStructuresPage() {
  const [form, setForm] = useState({
    name: 'Senior 1 Term Fees',
    academicYearId: '',
    termId: '',
    classLevelId: '',
    effectiveFrom: new Date().toISOString().slice(0, 10),
    itemName: 'Tuition',
    category: 'tuition',
    amount: '',
  });
  const [message, setMessage] = useState('');
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['fee-structures'],
    queryFn: () => apiRequest('/finance/fee-structures'),
  });
  const mutation = useMutation({
    mutationFn: () =>
      apiRequest('/finance/fee-structures', {
        method: 'POST',
        body: {
          name: form.name,
          academicYearId: form.academicYearId,
          termId: form.termId || undefined,
          classLevelId: form.classLevelId,
          effectiveFrom: form.effectiveFrom,
          status: 'active',
          items: [
            {
              name: form.itemName,
              category: form.category,
              amount: Number(form.amount),
              optional: false,
              chargeType: 'one_time',
            },
          ],
        },
      }),
    onSuccess: () => {
      setMessage('Fee structure saved.');
      queryClient.invalidateQueries({ queryKey: ['fee-structures'] });
    },
  });
  const records = query.data?.data?.feeStructures ?? [];
  const update = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  return (
    <section className="panel">
      <p className="eyebrow">Finance</p>
      <h2>Fee structures</h2>
      {message ? <p role="status">{message}</p> : null}
      {mutation.isError ? <p role="alert">Fee structure could not be saved.</p> : null}
      <div className="stack-form">
        {[
          'name',
          'academicYearId',
          'termId',
          'classLevelId',
          'effectiveFrom',
          'itemName',
          'category',
          'amount',
        ].map((field) => (
          <FormField
            key={field}
            id={field}
            label={field}
            value={form[field]}
            onChange={update(field)}
          />
        ))}
        <Button type="button" onClick={() => mutation.mutate()} disabled={mutation.isPending}>
          Save fee structure
        </Button>
      </div>
      <div className="responsive-records" aria-label="Fee structures">
        {records.map((record) => (
          <article className="record-card" key={record.id}>
            <h3>{record.name}</h3>
            <p>{record.status}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
