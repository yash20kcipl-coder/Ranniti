export interface BreadcrumbItem {
  label: string;
  href?: string;
}

const MASTER_KEY_LABELS: Record<string, string> = {
  districts: 'Districts',
  talukas: 'Talukas (Tehsils)',
  villages: 'Villages',
  pcs: 'Parliamentary (PC)',
  acs: 'Assembly (AC)',
  wards: 'Wards (Prabhags)',
  booths: 'Polling Booths',
  religions: 'Religions',
  castes: 'Castes & Subcastes',
  parties: 'Political Parties',
  elections: 'Elections',
  'bulk-test': 'Bulk Upload Test',
};

export function resolveBreadcrumbs(pathname: string): { title: string; breadcrumbs: BreadcrumbItem[] } {
  // Normalize path without trailing slash
  const path = pathname.replace(/\/+$/, '') || '/dashboard';

  // ── 1. Dashboard Root ───────────────────────────────────────────────────────
  if (path === '/dashboard') {
    return {
      title: 'Platform Overview',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Overview' },
      ],
    };
  }

  // ── 2. Voter Management ─────────────────────────────────────────────────────
  if (path === '/dashboard/voters') {
    return {
      title: 'Voter Directory',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Voters', href: '/dashboard/voters' },
        { label: 'Directory' },
      ],
    };
  }
  if (path === '/dashboard/voters/new' || path === '/dashboard/super-admin/voters/new') {
    return {
      title: 'Register Voter',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Voters', href: '/dashboard/voters' },
        { label: 'New Voter' },
      ],
    };
  }
  if (path.match(/\/dashboard\/(super-admin\/)?voters\/[^/]+\/edit/)) {
    return {
      title: 'Edit Voter Profile',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Voters', href: '/dashboard/voters' },
        { label: 'Edit' },
      ],
    };
  }
  if (path.match(/\/dashboard\/(super-admin\/)?voters\/[^/]+/)) {
    return {
      title: 'Voter Profile',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Voters', href: '/dashboard/voters' },
        { label: 'Details' },
      ],
    };
  }

  // ── 3. Volunteers (Campaign Team) ──────────────────────────────────────────
  if (path.startsWith('/dashboard/volunteers')) {
    return {
      title: 'Volunteers Directory',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Campaign Team', href: '/dashboard/volunteers' },
        { label: 'Volunteers' },
      ],
    };
  }

  // ── 3a. Volunteer Survey Scores ───────────────────────────────────────────
  if (path.startsWith('/dashboard/reports/surveys') || path.startsWith('/dashboard/surveys')) {
    return {
      title: 'Voter Surveys & Feedback',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Reports', href: '/dashboard/reports/volunteer-outreach' },
        { label: 'Surveys & Feedback' },
      ],
    };
  }

  // ── 3b. Web Users (Tenant Web Portal Users) ──────────────────────────────────
  if (path === '/dashboard/users') {
    return {
      title: 'Team & Staff Directory',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Team & Administration', href: '/dashboard/users' },
        { label: 'Team & Staff' },
      ],
    };
  }

  // ── 3c. Campaign Reports ──────────────────────────────────────────────────
  if (path === '/dashboard/reports/volunteer-outreach') {
    return {
      title: 'Volunteer Outreach & Performance',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Reports', href: '/dashboard/reports/volunteer-outreach' },
        { label: 'Volunteer Outreach' },
      ],
    };
  }
  if (path === '/dashboard/reports/voter-sync') {
    return {
      title: 'Voter Sync to Volunteer',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Reports', href: '/dashboard/reports/volunteer-outreach' },
        { label: 'Voter Sync' },
      ],
    };
  }
  if (path === '/dashboard/reports/voting') {
    return {
      title: 'Voting Report by Election',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Reports', href: '/dashboard/reports/volunteer-outreach' },
        { label: 'Voting Report' },
      ],
    };
  }
  if (path === '/dashboard/reports/voter-tags') {
    return {
      title: 'Voter Tags Report',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Reports', href: '/dashboard/reports/volunteer-outreach' },
        { label: 'Voter Tags' },
      ],
    };
  }
  if (path === '/dashboard/reports/influencers') {
    return {
      title: 'Influencer Report',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Reports', href: '/dashboard/reports/volunteer-outreach' },
        { label: 'Influencers' },
      ],
    };
  }
  if (path === '/dashboard/reports/migrated-voters') {
    return {
      title: 'Migrated Voters Report',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Reports', href: '/dashboard/reports/volunteer-outreach' },
        { label: 'Migrated Voters' },
      ],
    };
  }
  if (path === '/dashboard/reports') {
    return {
      title: 'Campaign Reports',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Overview & Insights', href: '/dashboard/reports' },
        { label: 'Reports' },
      ],
    };
  }

  // ── 4. Multi-Tenant Accounts ────────────────────────────────────────────────
  if (path === '/dashboard/tenants') {
    return {
      title: 'Tenant Accounts',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Multi-Tenant', href: '/dashboard/tenants' },
        { label: 'All Accounts' },
      ],
    };
  }
  if (path === '/dashboard/tenants/new') {
    return {
      title: 'Provision Tenant',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Multi-Tenant', href: '/dashboard/tenants' },
        { label: 'Provision New' },
      ],
    };
  }
  if (path.match(/\/dashboard\/tenants\/[^/]+/)) {
    return {
      title: 'Tenant Account Details',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Multi-Tenant', href: '/dashboard/tenants' },
        { label: 'Account Overview' },
      ],
    };
  }

  // ── 5. Roles & Access Control ───────────────────────────────────────────────
  if (path === '/dashboard/roles/new' || path === '/dashboard/settings/roles/new') {
    return {
      title: 'Create Role',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Roles & Permissions', href: '/dashboard/settings?tab=tenant-roles' },
        { label: 'Create Role' },
      ],
    };
  }
  if (path.match(/\/dashboard\/(settings\/)?roles\/[^/]+\/edit/)) {
    return {
      title: 'Edit Role',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Roles & Permissions', href: '/dashboard/settings?tab=tenant-roles' },
        { label: 'Edit Role' },
      ],
    };
  }
  if (path.startsWith('/dashboard/roles')) {
    return {
      title: 'Role Packages',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Access Control', href: '/dashboard/settings?tab=tenant-roles' },
        { label: 'Roles' },
      ],
    };
  }

  // ── 6. Master Data (Super Admin) ───────────────────────────────────────────
  if (path.startsWith('/dashboard/master')) {
    const segments = path.split('/');
    const tabKey = segments[3] || 'religions';
    const tabLabel = MASTER_KEY_LABELS[tabKey] || tabKey.charAt(0).toUpperCase() + tabKey.slice(1);
    const categoryLabel =
      ['districts', 'talukas', 'villages', 'pcs', 'acs', 'wards', 'booths'].includes(tabKey)
        ? 'Geography & Divisions'
        : ['religions', 'castes'].includes(tabKey)
          ? 'Demographics'
          : tabKey === 'parties'
            ? 'Political Entities'
            : 'Testing & Tools';

    return {
      title: tabLabel,
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: categoryLabel, href: `/dashboard/master/${tabKey}` },
        { label: tabLabel },
      ],
    };
  }

  // ── 7a. Election Polling War Room ──────────────────────────────────────────
  if (path.match(/\/(dashboard\/)?(tenant-master\/)?elections\/[^/]+\/turnout/)) {
    return {
      title: 'Live Election Polling War Room',
      breadcrumbs: [
        { label: 'Campaign', href: '/dashboard' },
        { label: 'Elections', href: '/dashboard/tenant-master/elections' },
        { label: 'Live Polling War Room' },
      ],
    };
  }

  // ── 7. Tenant Master Data ──────────────────────────────────────────────────
  if (path.startsWith('/dashboard/tenant-master')) {
    const segments = path.split('/');
    const tabKey = segments[3] || 'acs';
    const tabLabel = MASTER_KEY_LABELS[tabKey] || tabKey.charAt(0).toUpperCase() + tabKey.slice(1);

    return {
      title: tabLabel,
      breadcrumbs: [
        { label: 'Campaign', href: '/dashboard' },
        { label: 'Geography & Divisions', href: `/dashboard/tenant-master/${tabKey}` },
        { label: tabLabel },
      ],
    };
  }

  // ── 8. Settings ─────────────────────────────────────────────────────────────
  if (path.startsWith('/dashboard/super-admin/settings')) {
    return {
      title: 'Platform System Settings',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Administration', href: '/dashboard/super-admin/settings' },
        { label: 'System Settings' },
      ],
    };
  }
  if (path.startsWith('/dashboard/settings')) {
    return {
      title: 'Account Settings',
      breadcrumbs: [
        { label: 'Platform', href: '/dashboard' },
        { label: 'Preferences', href: '/dashboard/settings' },
        { label: 'Settings' },
      ],
    };
  }

  // Default fallback
  const lastSegment = path.split('/').pop() || 'Dashboard';
  const formattedTitle = lastSegment.charAt(0).toUpperCase() + lastSegment.slice(1).replace(/-/g, ' ');

  return {
    title: formattedTitle,
    breadcrumbs: [
      { label: 'Platform', href: '/dashboard' },
      { label: formattedTitle },
    ],
  };
}
