import { SCHOOL_PROFILE } from '@ssms/shared';
import { Children } from 'react';
import { NavLink } from 'react-router';

import { useAuth } from '../app/auth-context.jsx';
import { adminSections } from '../routes/admin-config.js';

function Item({ to, end = false, children }) {
  return (
    <NavLink to={to} end={end}>
      {children}
    </NavLink>
  );
}

function Group({ title, children }) {
  const items = Children.toArray(children).filter(Boolean);
  if (items.length === 0) return null;
  return (
    <div className="sidebar__group">
      <p className="sidebar__section">{title}</p>
      {items}
    </div>
  );
}

export function Sidebar() {
  const { user } = useAuth();
  const can = (capability) => user?.capabilities?.includes(capability);

  return (
    <aside className="sidebar" aria-label="Main navigation">
      <div className="sidebar__brand">
        <img className="sidebar__crest" src="/images/crest.png" alt="" aria-hidden="true" />
        <div>
          <div className="sidebar__name">{SCHOOL_PROFILE.shortName}</div>
          <p className="sidebar__tagline">{SCHOOL_PROFILE.motto}</p>
        </div>
      </div>
      <nav>
        <Group title="Overview">
          <Item to="/" end>
            Dashboard
          </Item>
          <Item to="/our-school">Our School &amp; Old Boys</Item>
        </Group>
        <Group title="People">
          {can('user:read') ? <Item to="/users">Users</Item> : null}
          {can('student:create') ? <Item to="/admissions">Admissions</Item> : null}
          {can('student:read') ? <Item to="/students">Students</Item> : null}
        </Group>
        <Group title="Attendance">
          {can('attendance:record') ? (
            <Item to="/attendance/register">Attendance Register</Item>
          ) : null}
          {can('attendance:read') ? <Item to="/attendance/summary">Attendance Summary</Item> : null}
          {can('attendance:correct') ? (
            <Item to="/attendance/corrections">Attendance Corrections</Item>
          ) : null}
        </Group>
        <Group title="Finance">
          {can('finance:reports') ? <Item to="/finance/dashboard">Finance Dashboard</Item> : null}
          {can('fee:create') ? <Item to="/finance/fee-structures">Fee Structures</Item> : null}
          {can('finance:reports') ? <Item to="/finance/accounts">Fee Accounts</Item> : null}
          {can('payment:create') ? <Item to="/finance/payments">Payments</Item> : null}
        </Group>
        <Group title="Academics">
          {can('assessment:define') ? (
            <Item to="/academics/assessment-definitions">Assessment Definitions</Item>
          ) : null}
          {can('marks:enter') ? <Item to="/academics/marks-entry">Marks Entry</Item> : null}
          {can('assessment:read') ? <Item to="/academics/marks-review">Marks Review</Item> : null}
          {can('marks:correct') ? (
            <Item to="/academics/marks-corrections">Marks Corrections</Item>
          ) : null}
          {can('result:submit') ? <Item to="/academics/results">Results Workflow</Item> : null}
          {can('reportcard:view') ? <Item to="/academics/report-cards">Report Cards</Item> : null}
          {can('promotion:execute') ? (
            <Item to="/academics/progression">Academic Progression</Item>
          ) : null}
          {can('reportcard:view') ? (
            <Item to="/academics/analytics">Academic Analytics</Item>
          ) : null}
        </Group>
        <Group title="Operations">
          {can('dashboard:view') ? (
            <Item to="/operations/dashboard">Executive Dashboard</Item>
          ) : null}
          {can('report:read') ? <Item to="/operations/reports">Reporting Center</Item> : null}
          {can('platform:admin') ? (
            <Item to="/operations/platform">Platform Operations</Item>
          ) : null}
        </Group>
        <Group title="Setup">
          {adminSections
            .filter((section) => can(section.capability))
            .map((section) => (
              <Item key={section.path} to={section.path}>
                {section.label}
              </Item>
            ))}
        </Group>
      </nav>
    </aside>
  );
}
