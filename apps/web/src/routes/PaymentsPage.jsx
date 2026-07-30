import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { apiRequest } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { FormField } from '../components/FormField.jsx';

export function PaymentsPage() {
  const [form, setForm] = useState({ studentId: '', amount: '', method: 'cash', reference: '' });
  const [message, setMessage] = useState('');
  const receipts = useQuery({
    queryKey: ['finance-receipts'],
    queryFn: () => apiRequest('/finance/receipts'),
  });
  const mutation = useMutation({
    mutationFn: () =>
      apiRequest('/finance/payments', {
        method: 'POST',
        body: { ...form, amount: Number(form.amount) },
      }),
    onSuccess: (payload) => {
      setMessage(`Receipt ${payload.data.receipt.receiptNumber} issued.`);
      receipts.refetch();
    },
  });
  const update = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  return (
    <section className="panel">
      <p className="eyebrow">Finance</p>
      <h2>Payments and receipts</h2>
      {message ? <p role="status">{message}</p> : null}
      {mutation.isError ? <p role="alert">Payment could not be posted.</p> : null}
      <div className="stack-form">
        {['studentId', 'amount', 'method', 'reference'].map((field) => (
          <FormField
            key={field}
            id={field}
            label={field}
            value={form[field]}
            onChange={update(field)}
          />
        ))}
        <Button type="button" onClick={() => mutation.mutate()} disabled={mutation.isPending}>
          Post payment
        </Button>
      </div>
      <div className="responsive-records" aria-label="Receipts">
        {(receipts.data?.data?.receipts ?? []).map((receipt) => (
          <article className="record-card" key={receipt.id}>
            <h3>{receipt.receiptNumber}</h3>
            <p>{receipt.amount}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
