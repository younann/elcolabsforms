// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { JobView } from '../../shared/jobs';

const h = vi.hoisted(() => ({ jobs: [] as unknown[], created: [] as Record<string, unknown>[] }));

vi.mock('../../src/lib/auth', () => ({ useAuth: () => ({ user: { id: 'a', role: 'admin' } }) }));
vi.mock('../../src/lib/clients', () => ({
  listClients: async () => [{ id: 'c', name: 'מגדלי הים', contactPerson: null, active: true }],
  getClient: async () => ({ sites: [{ id: 's', name: 'בניין A', address: 'הרצל 12', active: true, formIds: ['gas'] }] }),
  saveClient: vi.fn(async () => ({ id: 'new-client' })),
  saveSite: vi.fn(async () => ({ id: 'new-site' })),
}));
vi.mock('../../src/lib/submissions', () => ({ listInspectors: async () => [{ id: 'i', displayName: 'דנה', username: 'dana' }] }));
vi.mock('../../src/lib/jobs', () => ({
  listJobs: async () => [...h.jobs],
  createJob: async (b: Record<string, unknown>) => {
    h.created.push(b);
    const job: JobView = {
      id: `j${h.created.length}`,
      client: { id: 'c', name: 'מגדלי הים', contactPerson: null, phone: null },
      site: { id: 's', name: 'בניין A', address: 'הרצל 12' },
      inspector: { id: 'i', displayName: 'דנה', phone: '0501234567' },
      plannedDate: '2026-12-01',
      note: null,
      cancelledAt: null,
      state: 'open',
      openedByInspector: false,
      canManage: true,
      forms: [],
    };
    h.jobs.unshift(job);
    return job;
  },
}));

import { JobNew } from '../../src/pages/admin/JobNew';

afterEach(cleanup);

test('save and add another keeps inspector and day, clears the site, then plain create opens the job', async () => {
  window.scrollTo = vi.fn() as never;
  render(
    <MemoryRouter initialEntries={['/admin/jobs/new?inspectorId=i&date=2026-12-01']}>
      <Routes>
        <Route path="/admin/jobs/new" element={<JobNew />} />
        <Route path="/jobs/:id" element={<p>job page</p>} />
      </Routes>
    </MemoryRouter>,
  );
  const fillSite = async () => {
    fireEvent.click(await screen.findByRole('button', { name: '+ לקוח חדש' }));
    fireEvent.change(screen.getByLabelText(/שם הלקוח/), { target: { value: 'לקוח' } });
    fireEvent.change(screen.getByLabelText(/שם האתר/), { target: { value: 'אתר' } });
    fireEvent.change(screen.getByLabelText(/כתובת/), { target: { value: 'הרצל 1' } });
    fireEvent.click(screen.getAllByRole('checkbox')[0]);
  };
  await fillSite();
  fireEvent.click(screen.getByRole('button', { name: /הוספת אתר נוסף/ }));
  await waitFor(() => expect(screen.getByTestId('day-jobs')).toHaveTextContent('(1)'));
  expect(await screen.findByTestId('whatsapp-day')).toBeInTheDocument();
  expect(screen.getByLabelText(/תאריך מתוכנן/)).toHaveValue('2026-12-01');
  expect(screen.queryByLabelText(/שם הלקוח/)).toBeNull();

  await fillSite();
  fireEvent.click(screen.getByRole('button', { name: /^יצירת עבודה/ }));
  expect(await screen.findByText('job page')).toBeInTheDocument();
  expect(h.created).toHaveLength(2);
  for (const b of h.created) expect(b).toMatchObject({ inspectorId: 'i', plannedDate: '2026-12-01', clientId: 'new-client', siteId: 'new-site' });
  expect((h.created[1].forms as string[]).length).toBe(1);
});
