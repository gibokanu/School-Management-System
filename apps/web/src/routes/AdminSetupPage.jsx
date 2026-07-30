import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation } from 'react-router';
import { z } from 'zod';

import { apiRequest } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { FormField } from '../components/FormField.jsx';
import { adminSectionFor } from './admin-config.js';

const genericSchema = z.record(z.string().optional());

function payloadFor(section, values) {
  if (section.path.endsWith('/receipt-settings')) {
    return {
      receiptSettings: {
        receiptPrefix: values.receiptPrefix,
        receiptPattern: values.receiptPattern,
        sequencePadding: Number(values.sequencePadding || 6),
      },
    };
  }
  if (section.path.endsWith('/report-card-settings')) {
    return {
      reportCardSettings: {
        footerText: values.footerText,
        signatureLabels: values.signatureLabels
          ? values.signatureLabels.split(',').map((item) => item.trim())
          : [],
      },
    };
  }
  if (section.path.endsWith('/subjects')) {
    return {
      ...values,
      isCore: values.isCore === 'true' || values.isCore === true,
      applicableClassLevelIds:
        values.applicableClassLevelIds
          ?.split(',')
          .map((item) => item.trim())
          .filter(Boolean) ?? [],
    };
  }
  if (section.path.endsWith('/grading-scales')) {
    return {
      name: values.name,
      passMark: Number(values.passMark || 50),
      bands: [
        { min: 80, max: 100, grade: 'A', remark: 'Excellent' },
        { min: 50, max: 79, grade: 'P', remark: 'Pass' },
        { min: 0, max: 49, grade: 'F', remark: 'Improve' },
      ],
    };
  }
  if (section.path.endsWith('/assessment-configurations')) {
    return {
      name: values.name,
      components: [
        { name: 'Coursework', code: 'CW', weight: 40, maxScore: 40, order: 1 },
        { name: 'Examination', code: 'EXAM', weight: 60, maxScore: 60, order: 2 },
      ],
    };
  }
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      ['order', 'capacity'].includes(key) ? Number(value) : value,
    ]),
  );
}

function recordsFrom(payload, section) {
  if (section.collectionKey === 'school') return payload?.data?.school ? [payload.data.school] : [];
  return payload?.data?.[section.collectionKey] ?? [];
}

export function AdminSetupPage() {
  const location = useLocation();
  const section = useMemo(() => adminSectionFor(location.pathname), [location.pathname]);
  const [message, setMessage] = useState('');
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['admin-section', section.path],
    queryFn: () => apiRequest(section.endpoint),
  });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm({ resolver: zodResolver(genericSchema) });

  useEffect(() => {
    reset({});
  }, [section.path, reset]);

  useEffect(() => {
    const warn = (event) => {
      if (isDirty) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  const mutation = useMutation({
    mutationFn: (values) =>
      apiRequest(section.endpoint, {
        method: section.collectionKey === 'school' ? 'PATCH' : 'POST',
        body: payloadFor(section, values),
      }),
    onSuccess: () => {
      setMessage('Saved successfully.');
      queryClient.invalidateQueries({ queryKey: ['admin-section', section.path] });
      reset({});
    },
  });

  const records = recordsFrom(query.data, section);
  const receiptPreview = query.data?.data?.receiptPreview ?? 'SCHOOLCODE-2026-T1-000001';

  return (
    <section className="panel">
      <p className="eyebrow">Administration</p>
      <h2>{section.label}</h2>
      {query.isLoading ? <p aria-live="polite">Loading setup records...</p> : null}
      {query.isError ? (
        <div role="alert">
          <p>Setup records could not be loaded.</p>
          <Button type="button" onClick={() => query.refetch()}>
            Retry
          </Button>
        </div>
      ) : null}
      {message ? <p role="status">{message}</p> : null}
      {mutation.isError ? (
        <p role="alert">The record could not be saved. Check validation rules.</p>
      ) : null}

      <form className="stack-form" onSubmit={handleSubmit((values) => mutation.mutate(values))}>
        {section.fields.map((field) => (
          <FormField
            key={field}
            id={field}
            label={field.replace(/([A-Z])/g, ' $1')}
            error={errors[field]?.message}
            {...register(field)}
          />
        ))}
        {section.path.endsWith('/receipt-settings') ? <p>Preview: {receiptPreview}</p> : null}
        {section.path.endsWith('/report-card-settings') ? (
          <p>Final visual format pending pilot confirmation.</p>
        ) : null}
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Saving' : 'Save'}
        </Button>
      </form>

      <div className="responsive-records" aria-label={`${section.label} records`}>
        {!query.isLoading && records.length === 0 ? <p>No records yet.</p> : null}
        {records.map((record) => (
          <article
            className="record-card"
            key={record.id ?? record._id ?? record.code ?? record.name}
          >
            <h3>{record.name ?? record.code ?? section.label}</h3>
            <p>{record.status ?? record.currency ?? 'Configured'}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
