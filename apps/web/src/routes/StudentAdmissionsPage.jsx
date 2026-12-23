import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { SCHOOL_HOUSE_NAMES, SCHOOL_HOUSES } from '@ssms/shared';

import { apiRequest } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { FormField } from '../components/FormField.jsx';

const admissionSchema = z.object({
  admissionNumber: z.string().min(1, 'Admission number is required.'),
  firstName: z.string().min(1, 'First name is required.'),
  middleName: z.string().optional(),
  lastName: z.string().min(1, 'Last name is required.'),
  gender: z.enum(['female', 'male']),
  dateOfBirth: z.string().min(1, 'Date of birth is required.'),
  classLevelId: z.string().min(1, 'Class level is required.'),
  streamId: z.string().min(1, 'Stream is required.'),
  house: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.enum(SCHOOL_HOUSE_NAMES, { message: 'Choose a valid school house.' }).optional(),
  ),
  guardianFirstName: z.string().min(1, 'Guardian first name is required.'),
  guardianLastName: z.string().min(1, 'Guardian last name is required.'),
  guardianRelationship: z.string().min(1, 'Guardian relationship is required.'),
  guardianPhone: z.string().min(7, 'Guardian phone is required.'),
});

function useSetupLookups() {
  const classLevels = useQuery({
    queryKey: ['admission-class-levels'],
    queryFn: () => apiRequest('/class-levels'),
  });
  const streams = useQuery({
    queryKey: ['admission-streams'],
    queryFn: () => apiRequest('/streams'),
  });
  return { classLevels, streams };
}

function optionHelp(items, labelKey = 'name') {
  if (!items?.length) return 'No setup records available yet.';
  return items.map((item) => `${item[labelKey]}: ${item.id}`).join(' | ');
}

export function StudentAdmissionsPage() {
  const [message, setMessage] = useState('');
  const queryClient = useQueryClient();
  const { classLevels, streams } = useSetupLookups();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(admissionSchema),
    defaultValues: { gender: 'male', guardianRelationship: 'guardian', house: '' },
  });

  const mutation = useMutation({
    mutationFn: (values) =>
      apiRequest('/students/admissions', {
        method: 'POST',
        body: {
          admissionNumber: values.admissionNumber,
          firstName: values.firstName,
          middleName: values.middleName,
          lastName: values.lastName,
          gender: values.gender,
          dateOfBirth: values.dateOfBirth,
          classLevelId: values.classLevelId,
          streamId: values.streamId,
          house: values.house || undefined,
          guardians: [
            {
              firstName: values.guardianFirstName,
              lastName: values.guardianLastName,
              relationship: values.guardianRelationship,
              phone: values.guardianPhone,
            },
          ],
        },
      }),
    onSuccess: (payload) => {
      setMessage(`Admitted ${payload.data.student.admissionNumber}.`);
      queryClient.invalidateQueries({ queryKey: ['student-records'] });
      reset({ gender: 'male', guardianRelationship: 'guardian', house: '' });
    },
  });

  const classLevelItems = classLevels.data?.data?.classLevels ?? [];
  const streamItems = streams.data?.data?.streams ?? [];

  return (
    <section className="panel">
      <p className="eyebrow">People</p>
      <h2>Student admissions</h2>
      <p>Record a boy and at least one guardian before fees or attendance begin.</p>
      {classLevels.isLoading || streams.isLoading ? (
        <p aria-live="polite">Loading admission setup...</p>
      ) : null}
      {message ? <p role="status">{message}</p> : null}
      {mutation.isError ? (
        <p role="alert">Admission could not be saved. Check the student and guardian details.</p>
      ) : null}

      <form className="stack-form" onSubmit={handleSubmit((values) => mutation.mutate(values))}>
        <FormField
          id="admissionNumber"
          label="Admission number"
          error={errors.admissionNumber?.message}
          {...register('admissionNumber')}
        />
        <FormField
          id="firstName"
          label="First name"
          error={errors.firstName?.message}
          {...register('firstName')}
        />
        <FormField
          id="middleName"
          label="Middle name"
          error={errors.middleName?.message}
          {...register('middleName')}
        />
        <FormField
          id="lastName"
          label="Last name"
          error={errors.lastName?.message}
          {...register('lastName')}
        />
        <FormField
          id="gender"
          label="Gender"
          error={errors.gender?.message}
          {...register('gender')}
        />
        <FormField
          id="dateOfBirth"
          label="Date of birth"
          type="date"
          error={errors.dateOfBirth?.message}
          {...register('dateOfBirth')}
        />
        <FormField
          id="classLevelId"
          label="Class level ID"
          error={errors.classLevelId?.message}
          {...register('classLevelId')}
        />
        <p className="form-help">{optionHelp(classLevelItems)}</p>
        <FormField
          id="streamId"
          label="Stream ID"
          error={errors.streamId?.message}
          {...register('streamId')}
        />
        <p className="form-help">{optionHelp(streamItems)}</p>
        <div className="form-field">
          <label htmlFor="house">House</label>
          <select id="house" aria-invalid={Boolean(errors.house)} {...register('house')}>
            <option value="">Select house (optional)</option>
            {SCHOOL_HOUSES.map((house) => (
              <option key={house.name} value={house.name}>
                {house.name} House ({house.color}) &mdash; {house.motto}
              </option>
            ))}
          </select>
          {errors.house ? (
            <p className="form-field__error" id="house-error">
              {errors.house.message}
            </p>
          ) : null}
        </div>
        <FormField
          id="guardianFirstName"
          label="Guardian first name"
          error={errors.guardianFirstName?.message}
          {...register('guardianFirstName')}
        />
        <FormField
          id="guardianLastName"
          label="Guardian last name"
          error={errors.guardianLastName?.message}
          {...register('guardianLastName')}
        />
        <FormField
          id="guardianRelationship"
          label="Guardian relationship"
          error={errors.guardianRelationship?.message}
          {...register('guardianRelationship')}
        />
        <FormField
          id="guardianPhone"
          label="Guardian phone"
          error={errors.guardianPhone?.message}
          {...register('guardianPhone')}
        />
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Saving admission' : 'Admit student'}
        </Button>
      </form>
    </section>
  );
}
