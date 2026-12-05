const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const statuses = ['Available', 'In use', 'Defective', 'Maintenance'];
const reportStatuses = ['Pending', 'In progress', 'Resolved'];
const categories = ['Hardware', 'Software', 'Network'];
const state = { user: null, role: 'student', view: 'overview', campusId: '', labId: 1, pcId: null, reportId: null, reportPcId: '', maintenanceContacts: [], maintenanceDirectoryAvailable: true, filter: '', query: '', computerLab: '', page: 1, notice: '' };

const escape = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const pad = number => String(number).padStart(2, '0');
const reportNumber = id => `RPT-${String(id).padStart(3, '0')}`;
const color = status => ({ Available: 'mint', 'In use': 'lilac', Defective: 'pink', Maintenance: 'gold', Pending: 'gold', 'In progress': 'gold', Resolved: 'mint' })[status];
const safeSocialUrl = value => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
};
const formatDate = date => new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Manila',
}).format(new Date(date));
const button = (label, action, options = {}) => `<button type="button" class="btn ${options.primary ? 'primary' : 'quiet'} ${options.active ? 'active-item' : ''}" data-action="${escape(action)}"${options.value !== undefined ? ` data-value="${escape(options.value)}"` : ''}${options.active !== undefined ? ` aria-pressed="${options.active}"` : ''}${options.disabled ? ' disabled' : ''}>${escape(label)}</button>`;
const submit = label => `<button type="submit" class="btn primary">${escape(label)}</button>`;
const panel = (content, extra = '') => `<section class="glass panel ${extra}">${content}</section>`;
const field = (label, control) => `<label class="field"><span>${escape(label)}</span>${control}</label>`;
const input = (label, name, options = {}) => field(label,
  `<input name="${name}" value="${escape(options.value)}" placeholder="${escape(options.placeholder)}" type="${options.type ?? 'text'}" maxlength="${options.max ?? 90}" ${options.pattern ? `pattern="${escape(options.pattern)}"` : ''} ${options.inputmode ? `inputmode="${escape(options.inputmode)}"` : ''} ${options.optional ? '' : 'required'} autocomplete="${options.autocomplete ?? 'off'}">`);
const select = (label, name, options, value) => field(label,
  `<select name="${name}">${options.map(([id, title]) => `<option value="${escape(id)}" ${String(id) === String(value) ? 'selected' : ''}>${escape(title)}</option>`).join('')}</select>`);
const choices = items => items.map(item => [item, item]);
const textarea = (label, name, placeholder, value = '', required = false, max = 1500) => field(label,
  `<textarea name="${name}" placeholder="${escape(placeholder)}" maxlength="${max}" ${required ? 'required' : ''}>${escape(value)}</textarea>`);
const actions = content => `<div class="d-flex flex-wrap gap-3 actions">${content}</div>`;
const problem = '<p class="form-error pink" role="alert" hidden></p>';
const currentLab = () => state.laboratories.find(lab => lab.id === state.labId);
const currentComputer = () => state.computers.find(pc => pc.id === state.pcId);
const campusLabs = () => state.laboratories.filter(lab => !state.campusId || lab.campusId === Number(state.campusId));
const campusComputers = () => {
  const labIds = new Set(campusLabs().map(lab => lab.id));
  return state.computers.filter(pc => labIds.has(pc.labId));
};
const campusReports = () => state.reports.filter(report => !state.campusId || report.campusId === Number(state.campusId));
const labOptions = (labs = campusLabs()) => labs.map(lab => [lab.id, lab.name]);
const installedCount = computer => computer.applications.filter(application => application.installed).length;

async function api(path, method = 'GET', body) {
  const response = await fetch(`/api/${path}`, {
    method, ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  });
  const isJson = response.headers.get('Content-Type')?.includes('application/json');
  const result = isJson ? await response.json() : null;
  if (!response.ok) throw new Error(result?.message ?? `Request failed (HTTP ${response.status}).`);
  if (result === null) throw new Error('The server returned an unexpected response.');
  return result;
}

async function refresh() {
  const workspace = await api('workspace');
  state.maintenanceDirectoryAvailable = Array.isArray(workspace.maintenanceContacts);
  Object.assign(state, workspace, {
    maintenanceContacts: Array.isArray(workspace.maintenanceContacts) ? workspace.maintenanceContacts : [],
  });
}

function auth() {
  const staff = state.role === 'staff';
  const form = state.register
    ? `<p class="eyebrow mint">STUDENT REGISTRATION</p><h2>Create a student account</h2>
       <p class="muted">Enter your student details and choose a password.</p>
       <form data-form="register">
         ${input('Student ID', 'id', { placeholder: 'e.g. 25-0579', max: 7, pattern: '[0-9]{2}-[0-9]{4}', inputmode: 'numeric' })}
         ${input('Full name', 'name', { placeholder: 'Your name' })}
         ${input('Program', 'program', { placeholder: 'e.g. BS Computer Science' })}
         ${input('Password', 'password', { placeholder: 'At least 8 characters', type: 'password', autocomplete: 'new-password', max: 72 })}
         ${problem}${actions(submit('Create account') + button('Back to sign in', 'toggle-register'))}
       </form>`
    : `<p class="eyebrow mint">WELCOME BACK</p><h2>Sign in to KyuSeeLab</h2>
       <p class="muted">Use your assigned campus credentials.</p>
       ${actions(button('Student', 'role', { value: 'student', primary: !staff, active: !staff }) + button('Lab personnel', 'role', { value: 'staff', primary: staff, active: staff }))}
       <form data-form="login">
         ${input(staff ? 'Personnel ID' : 'Student ID', 'id', { value: state.loginId, placeholder: staff ? 'e.g. lab-admin' : 'e.g. 25-0579', max: staff ? 24 : 7, pattern: staff ? undefined : '[0-9]{2}-[0-9]{4}', inputmode: staff ? undefined : 'numeric', autocomplete: 'username' })}
         ${input('Password', 'password', { placeholder: 'Enter your password', type: 'password', autocomplete: 'current-password' })}
         <p class="small muted">Forgot password? Contact laboratory personnel.</p>
         ${problem}${submit('Sign in')}
       </form>
       <p class="small mint auth-footer">New to KyusiLab? <button type="button" class="text-button" data-action="toggle-register">Create a student account</button></p>`;
  return `<main class="auth-layout"><section class="auth-intro">
    <p class="brand">KyuSeeLab</p><p class="eyebrow mint">QCU COMPUTER LABORATORIES</p>
    <h1>Your next great idea<br>starts with a<br>working space.</h1>
    <p class="auth-copy muted">Find a computer. Check your software.<br>Make every laboratory session count.</p>
    ${panel('<h3>A clearer view of your campus</h3><p class="d-flex flex-wrap gap-4"><span class="mint">04 laboratories</span><span class="lilac">96 workstations</span></p><p class="small muted mb-0">One connected workspace for students and lab personnel.</p>')}
    </section><section class="glass panel auth-form">${notice()}${form}</section></main>`;
}

function sidebar() {
  const staff = state.user.role === 'staff';
  const links = staff ? [['overview', 'Overview'], ['computers', 'PC & applications'], ['reports', 'Issue reports'], ['campuses', 'Campus & labs'], ['maintenance', 'Maintenance contacts']] : [['overview', 'Overview'], ['map', 'Laboratory map'], ['reports', 'Problem reports'], ['maintenance', 'Maintenance contacts']];
  return `<aside class="glass sidebar"><p class="brand">KyuSeeLab</p><p class="eyebrow mint">CAMPUS, CONNECTED.</p>
    <p class="eyebrow muted">${staff ? 'LAB PERSONNEL' : 'STUDENT WORKSPACE'}</p>
    <nav aria-label="Workspace">${links.map(([view, label]) => button(label, 'navigate', { value: view, active: state.view === view || view === 'map' && state.view === 'details' })).join('')}</nav>
    <div class="profile"><p class="small muted">${escape(state.campuses.find(campus => campus.id === Number(state.campusId))?.name ?? 'All campuses')}</p><p>${escape(state.user.name)}</p>
    <p class="small muted">${escape(state.user.program)}</p>${button('Sign out', 'sign-out')}</div></aside>`;
}

const heading = (title, description) => `<header class="view-heading"><h1>${escape(title)}</h1><p class="muted mb-0">${escape(description)}</p></header>`;
const notice = () => state.notice ? `<p class="notice mint" role="status">${escape(state.notice)}</p>` : '';
const metric = (label, value, detail) => panel(`<p class="small muted">${escape(label)}</p><strong class="metric-value">${escape(value)}</strong><p class="small muted mb-0">${escape(detail)}</p>`);
const reportRow = (report, interactive = false) => {
  const content = `<span class="report-line"><span class="muted small">${reportNumber(report.id)}</span><strong>${escape(report.title)}</strong></span>
    <span class="report-line small"><span class="muted">${escape(report.campusName)} · ${escape(report.labName)} · ${escape(report.number)}</span>
    <span class="${color(report.status)}">${report.status}</span></span>`;
  return interactive
    ? `<button type="button" class="report-row" data-action="select-report" data-value="${report.id}" aria-pressed="${report.id === state.reportId}">${content}</button>`
    : `<div class="report-row">${content}${report.remarks ? `<p class="muted small mb-0">${escape(report.remarks)}</p>` : ''}</div>`;
};

function overview() {
  const staff = state.user.role === 'staff';
  const computers = campusComputers();
  const laboratories = campusLabs();
  const reports = campusReports();
  const available = computers.filter(pc => pc.status === 'Available').length;
  const defective = computers.filter(pc => pc.status === 'Defective').length;
  const pending = reports.filter(report => report.status === 'Pending').length;
  const progress = reports.filter(report => report.status === 'In progress').length;
  const complete = computers.filter(pc => pc.applications.length && installedCount(pc) === pc.applications.length).length;
  const labMetric = metric('Laboratories', pad(laboratories.length), `${laboratories.filter(lab => !lab.maintenance).length} open · ${laboratories.filter(lab => lab.maintenance).length} under maintenance`);
  const scope = state.campusId ? 'in selected campus' : 'across all campuses';
  const availableMetric = metric('Available computers', pad(available), staff && computers.length ? `${(100 * available / computers.length).toFixed(1)}% ${scope}` : 'Ready for your next session');
  const defectiveMetric = metric('Defective computers', pad(defective), staff ? 'Requires attention' : 'Reported to laboratory personnel');
  const reportList = (records, interactive) => records.length ? records.map(report => reportRow(report, interactive)).join('') : '<p class="muted mb-0">No reports yet. Your submitted issues will appear here.</p>';
  return staff ? `
    ${heading('Laboratory overview', 'Keep your workstations ready and your students moving.')}
    <div class="metric-grid">${labMetric}${metric('Total computers', pad(computers.length), scope)}${availableMetric}${defectiveMetric}</div>
    <div class="split overview-split">
      ${panel(`<h2>${pending + progress} reports need your attention</h2><p class="gold">${pending} pending · ${progress} in progress</p>${button('Review issue reports', 'navigate', { value: 'reports', primary: true })}`)}
      ${panel(`<h3>Application inventory</h3><strong class="metric-value mint">${complete} / ${computers.length}</strong><p class="small muted">PCs with complete required software</p><p class="small gold mb-0">${computers.length - complete} PCs need inventory review</p>`)}
    </div>
    ${panel(`<h3>Priority reports</h3><div class="report-list">${reportList(reports.filter(report => report.status !== 'Resolved').slice(0, 3), true)}</div>`)}`
    : `${heading(`Good morning, ${state.user.name.split(/\s+/)[0]}.`, 'A clear view of your labs, before you step inside.')}
    <div class="metric-grid">${labMetric}${availableMetric}${defectiveMetric}${metric('My open reports', pad(pending + progress), `${pending} pending · ${progress} in progress`)}</div>
    ${panel(`<div><h2>Find your space.</h2><p class="muted mb-0">Explore workstations and installed software in one place.</p></div>${button('Open laboratory map', 'navigate', { value: 'map', primary: true })}`, 'map-banner')}
    <div class="lab-grid">${laboratories.filter(lab => !lab.maintenance).map(lab => {
      const pcs = computers.filter(pc => pc.labId === lab.id);
      const campus = state.campuses.find(record => record.id === lab.campusId);
      return panel(`<p class="eyebrow mint">${escape(campus?.name ?? 'Campus')} · LAB ${pad(lab.id)}</p><h3>${escape(lab.name)}</h3><p class="small muted">${escape(lab.location)}</p><p class="mint">${pcs.filter(pc => pc.status === 'Available').length} available / ${pcs.length} computers</p>${button('Explore laboratory', 'open-lab', { value: lab.id })}`);
    }).join('')}</div>
    ${panel(`<h3>Your recent reports</h3><div class="report-list">${reportList(reports.slice(0, 3), false)}</div>`)}`;
}

function mapView() {
  const labs = campusLabs();
  const lab = labs.find(record => record.id === state.labId) ?? labs[0];
  if (!lab) return heading('Find a workstation', 'No laboratories have been configured yet.');
  state.labId = lab.id;
  const pcs = state.computers.filter(pc => pc.labId === lab.id).sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));
  const pc = pcs.find(pc => pc.id === state.pcId) ?? pcs.find(pc => lab.id === 1 && pc.number === 'PC-07') ?? pcs[0];
  state.pcId = pc?.id;
  const layout = `<h3>${escape(lab.name)}</h3>
    <div class="legend">${statuses.map(status => `<span class="${color(status)}">${pcs.filter(pc => pc.status === status).length} ${status}</span>`).join('')}</div>
    <p class="instructor small muted">FRONT OF ROOM · INSTRUCTOR STATION</p>
    <div class="pc-grid">${pcs.map(record => `<button type="button" class="pc ${color(record.status)}" aria-pressed="${record.id === pc?.id}" data-action="select-pc" data-value="${escape(record.id)}"><strong>${escape(record.number)}</strong><span>${record.status}</span></button>`).join('')}</div>
    <p class="small muted mb-0">${pcs.length ? 'Entrance at rear left · Select a numbered workstation' : 'No workstations in this laboratory.'}</p>`;
  const preview = pc ? panel(`<p class="eyebrow mint">SELECTED WORKSTATION</p><h2 class="view-title">${escape(pc.number)}</h2>
    <p class="${color(pc.status)}">${pc.status}</p><p>${escape(lab.name)}</p><p class="small muted">${pc.status === 'Available' ? 'Ready for student use.' : 'Check the workstation details for more information.'}</p>
    <p class="eyebrow muted">SOFTWARE PREVIEW</p><p>${escape(pc.applications.filter(application => application.installed).slice(0, 4).map(application => application.name).join(' · ') || 'No software listed.')}</p>
    ${button('View PC details', 'navigate', { value: 'details', primary: true })}<p class="small muted mt-3 mb-0">Last updated ${formatDate(pc.updatedAt)}</p>`) : '';
  return `${heading('Find a workstation', 'Choose a lab, then select a computer to explore its details.')}
    <div class="toolbar">${select('Laboratory', 'map-lab', labOptions(labs), lab.id)}<p class="muted mb-0">${escape(lab.location)}${lab.maintenance ? ' · Under maintenance' : ''}</p></div>
    <div class="split map-split">${panel(layout)}${preview}</div>`;
}

function details() {
  const pc = currentComputer();
  if (!pc) return mapView();
  const lab = state.laboratories.find(record => record.id === pc.labId);
  if (!lab || (state.campusId && lab.campusId !== Number(state.campusId))) return mapView();
  const installed = installedCount(pc);
  const pcReports = campusReports().filter(report => report.number === pc.number && (!report.labId || report.labId === pc.labId));
  return `${heading(pc.number, `Laboratory map / ${lab.name} / ${pc.number}`)}
    <div class="split overview-split">
      ${panel(`<p class="eyebrow mint">WORKSTATION OVERVIEW</p><h2>${pc.status === 'Available' ? 'Ready for your next session.' : 'Workstation status'}</h2>
        <p class="${color(pc.status)}">${pc.status} · ${escape(lab.name)}</p><p class="muted">${escape(lab.location)}</p>
        ${actions(button('Report an issue', 'report-issue', { primary: true }) + button('Back to map', 'navigate', { value: 'map' }))}`)}
      ${panel(`<h3>Specifications</h3><p class="preline">${escape(pc.specs)}</p><p class="small muted">Inventory updated</p><p class="mb-0">${formatDate(pc.updatedAt)}</p>`)}
    </div>
    ${panel(`<div class="inventory-heading"><h3>Application inventory</h3><span class="small muted">${installed} installed · ${pc.applications.length - installed} not installed</span></div>
      <div class="inventory-list">${pc.applications.map(application => `<div class="report-row report-line"><strong>${escape(application.name)}</strong><span class="small mint">${application.installed ? 'Installed' : 'Not installed'}</span></div>`).join('') || '<p class="muted">No applications listed.</p>'}</div>
      <p class="small muted mb-0 mt-3">Missing an application? Contact laboratory personnel before installing software.</p>`)}
    ${panel(`<div class="inventory-heading"><h3>Reported problems for ${escape(pc.number)}</h3><span class="small muted">${pcReports.filter(report => report.status === 'Pending').length} pending · ${pcReports.filter(report => report.status === 'Resolved').length} resolved</span></div>
      <div class="report-list mt-3">${pcReports.length ? pcReports.map(report => reportRow(report, false)).join('') : '<p class="muted mb-0">No problems have been reported for this workstation.</p>'}</div>
      ${pcReports.length ? button('Open problem reports', 'open-pc-reports', { value: pc.number, primary: true }) : ''}`)}`;
}

function computerResults() {
  const computers = campusComputers();
  const query = state.query.toLowerCase().trim();
  const matching = computers.filter(pc =>
    (!state.computerLab || pc.labId === Number(state.computerLab)) &&
    (!query || pc.number.toLowerCase().includes(query) || pc.applications.some(application => application.name.toLowerCase().includes(query))),
  ).sort((left, right) => left.labId - right.labId || left.number.localeCompare(right.number, undefined, { numeric: true }));
  const pages = Math.max(1, Math.ceil(matching.length / 6));
  state.page = Math.min(state.page, pages);
  const offset = (state.page - 1) * 6;
  return `<div class="inventory-heading"><h3>Computer records</h3><span class="small muted">${matching.length} computers</span></div>
    ${matching.length ? `<div class="table-responsive"><table class="records"><caption class="visually-hidden">Computer records and inventory</caption>
    <thead class="visually-hidden"><tr><th>Computer</th><th>Campus and laboratory</th><th>Status</th><th>Applications</th><th>Actions</th></tr></thead>
    <tbody>${matching.slice(offset, offset + 6).map(pc => {
      const lab = state.laboratories.find(record => record.id === pc.labId);
      const campus = state.campuses.find(record => record.id === lab?.campusId);
      return `<tr><th scope="row">${escape(pc.number)}</th><td class="muted">${escape(campus?.name)} · ${escape(lab?.name)}</td>
      <td class="${color(pc.status)}">${pc.status}</td><td class="muted">${installedCount(pc)} / ${pc.applications.length} installed</td>
      <td>${button('Edit inventory', 'edit-pc', { value: pc.id })}</td></tr>`;
    }).join('')}</tbody></table></div>` : '<p class="muted">No computers match your filters.</p>'}
    <div class="pagination-controls small muted"><span>Showing ${matching.length ? offset + 1 : 0}–${Math.min(offset + 6, matching.length)} of ${matching.length} computers</span>
      ${button('Previous', 'page', { value: state.page - 1, disabled: state.page === 1 })}<span>Page ${state.page} of ${pages}</span>
      ${button('Next', 'page', { value: state.page + 1, disabled: state.page === pages })}</div>`;
}

function computersView() {
  return `${heading('PC & applications', 'Maintain workstation records and application inventories.')}
    <div class="toolbar">${input('Search computers', 'search', { value: state.query, placeholder: 'Search PC number or application', optional: true })}
      ${select('Laboratory', 'filter-lab', [['', 'All laboratories'], ...labOptions()], state.computerLab)}
      ${button('Add computer', 'edit-pc', { primary: true, disabled: !campusLabs().length })}</div>
    ${panel(`<div id="computer-results">${computerResults()}</div>`)}`;
}

function studentReportsView() {
  const reports = campusReports();
  const pcOptions = [...new Set(reports.map(report => report.number).filter(Boolean))]
    .sort((left, right) => left.localeCompare(right, undefined, { numeric: true }));
  const statusRecords = reports.filter(report => !state.reportPcId || report.number === state.reportPcId);
  const records = statusRecords.filter(report => !state.filter || report.status === state.filter);
  const counts = {
    total: statusRecords.length,
    pending: statusRecords.filter(report => report.status === 'Pending').length,
    progress: statusRecords.filter(report => report.status === 'In progress').length,
    resolved: statusRecords.filter(report => report.status === 'Resolved').length,
  };
  const filters = ['', ...reportStatuses].map(status => {
    const label = status || 'All reports';
    const count = status === 'Pending' ? counts.pending : status === 'In progress' ? counts.progress : status === 'Resolved' ? counts.resolved : counts.total;
    return button(`${label} · ${count}`, 'report-filter', { value: status, primary: state.filter === status, active: state.filter === status });
  }).join('');
  return `${heading('Problem reports', 'View reported, pending, in-progress and resolved problems by workstation.')}
    <div class="toolbar">${select('Workstation', 'report-pc-filter', [['', 'All workstations'], ...pcOptions.map(number => [number, number])], state.reportPcId)}</div>
    ${actions(filters)}
    <div class="metric-grid student-report-metrics">
      ${metric('All reported', pad(counts.total), 'Problems submitted by students')}
      ${metric('Pending', pad(counts.pending), 'Waiting for laboratory review')}
      ${metric('In progress', pad(counts.progress), 'Being reviewed or repaired')}
      ${metric('Resolved', pad(counts.resolved), 'Problems with a resolution')}
    </div>
    ${panel(`<h3>${state.reportPcId ? `Reports for ${escape(state.reportPcId)}` : 'All workstation reports'}</h3>
      <div class="report-list">${records.length ? records.map(report => `<div class="report-row">
        ${reportRow(report, false)}
        <p class="small muted mb-0">${escape(report.category)} · ${formatDate(report.createdAt)}</p>
        ${report.description ? `<p class="preline mb-0">${escape(report.description)}</p>` : ''}
      </div>`).join('') : '<p class="muted mb-0">No problem reports match this view.</p>'}</div>`)}`;
}

function reportsView() {
  if (state.user.role === 'student') return studentReportsView();
  const reports = campusReports();
  const records = reports.filter(report => !state.filter || state.filter === report.status);
  const report = records.find(record => record.id === state.reportId) ?? records[0];
  state.reportId = report?.id;
  const filters = ['', ...reportStatuses].map(status => {
    const label = !status ? 'All reports' : status === 'Resolved' ? status : `${status} · ${reports.filter(report => report.status === status).length}`;
    return button(label, 'report-filter', { value: status, primary: state.filter === status, active: state.filter === status });
  }).join('');
  return `${heading('Issue reports', 'Turn student reports into clear next steps.')}${actions(filters)}
    <div class="split reports-split">${panel(`<h3>Report queue</h3><div class="report-list">${records.map(record => reportRow(record, true)).join('') || '<p class="muted mb-0">No reports match this filter.</p>'}</div>`)}
    ${report ? panel(`<p class="eyebrow mint">${reportNumber(report.id)}</p><h2>${escape(report.title)}</h2>
      <p>${escape(report.studentName)} · ${escape(report.studentId)}</p><p class="small muted">${escape(report.campusName)} · ${escape(report.labName)} · ${escape(report.number)}</p>
      <p class="small muted">${report.category} · ${formatDate(report.createdAt)}</p><p class="preline">${escape(report.description)}</p>
      <form data-form="update-report">${select('Report status', 'status', choices(reportStatuses), report.status)}
        ${textarea('Remarks / resolution notes', 'remarks', 'Add an update for the student', report.remarks)}
        ${problem}${submit('Save update')}</form>`) : ''}</div>`;
}

function campusManagementView() {
  const campuses = state.campuses.map(campus => {
    const labs = state.laboratories.filter(lab => lab.campusId === campus.id);
    return panel(`<div class="campus-card-heading"><div><p class="eyebrow mint mb-2">CAMPUS</p><h2>${escape(campus.name)}</h2></div>
      ${actions(button('Add laboratory', 'add-lab', { value: campus.id }) + button('Edit campus', 'edit-campus', { value: campus.id }) + button('Delete campus', 'confirm-delete-campus', { value: campus.id }))}</div>
      <div class="campus-labs">${labs.map(lab => `<div class="report-row campus-lab">
        <div><strong>${escape(lab.name)}</strong><p class="small muted mb-0">${escape(lab.location)}${lab.maintenance ? ' · Under maintenance' : ''}</p></div>
        ${button('Delete lab', 'confirm-delete-lab', { value: lab.id })}</div>`).join('') || '<p class="muted mb-0">No laboratories in this campus yet.</p>'}</div>`);
  }).join('');
  return `${heading('Campus & laboratory management', 'Add campuses and organize their laboratories. Campus filters apply to student and staff workspaces.')}
    <div class="campus-actions">${button('Add campus', 'add-campus', { primary: true })}</div>
    <div class="campus-management">${campuses || panel('<p class="muted mb-0">No campuses have been added.</p>')}</div>`;
}

function maintenanceContactsView() {
  const staff = state.user.role === 'staff';
  const contacts = state.maintenanceContacts;
  const socialLink = (label, value) => {
    const url = safeSocialUrl(value);
    return url ? `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${label}</a>` : '';
  };
  return `${heading(staff ? 'Maintenance contacts' : 'Contact maintenance', staff
      ? 'Manage maintenance personnel and the contact information shared with students.'
      : 'Contact available maintenance personnel for help with laboratory computers.')}
    ${state.maintenanceDirectoryAvailable ? '' : '<p class="notice gold" role="alert">The running server does not include maintenance-contact support. Restart it using the updated application, and apply the maintenance database migration if needed.</p>'}
    ${staff && state.maintenanceDirectoryAvailable ? `<div class="campus-actions">${button('Add maintenance contact', 'edit-maintenance-contact', { primary: true })}</div>` : ''}
    <div class="campus-management">${contacts.length ? contacts.map(contact => panel(`<div class="campus-card-heading">
      <div><p class="eyebrow ${contact.available ? 'mint' : 'muted'} mb-2">${contact.available ? 'AVAILABLE' : 'UNAVAILABLE'}</p><h2>${escape(contact.name)}</h2></div>
      ${staff && state.maintenanceDirectoryAvailable ? actions(button('Edit contact', 'edit-maintenance-contact', { value: contact.id }) + button('Remove contact', 'confirm-remove-maintenance-contact', { value: contact.id })) : ''}
    </div>
    <p class="mb-2"><strong>Phone:</strong> <a href="tel:${escape(contact.phone)}">${escape(contact.phone)}</a></p>
    <p class="small muted mb-0"><strong>Social:</strong> ${[
      socialLink('Facebook', contact.facebookUrl),
      socialLink('Instagram', contact.instagramUrl),
      socialLink('Other', contact.otherSocialUrl),
    ].filter(Boolean).join(' · ') || 'No social links provided'}</p>`)).join('') : panel('<p class="muted mb-0">No maintenance contacts have been added yet.</p>')}</div>`;
}

function render() {
  if (!state.user) {
    app.innerHTML = auth();
    return;
  }
  const view = { overview, map: mapView, details, computers: computersView, reports: reportsView, campuses: campusManagementView, maintenance: maintenanceContactsView }[state.view];
  app.innerHTML = `<div class="workspace">${sidebar()}<main id="workspace-content">
    <div class="workspace-context"><span class="small muted">Workspace / ${state.user.role === 'staff' ? 'Administration' : 'Student'}</span>
      ${select('Check campus', 'campus-filter', [['', 'All campuses'], ...state.campuses.map(campus => [campus.id, campus.name])], state.campusId)}</div>
    ${notice()}${view()}</main></div>`;
}

function openDialog(title, content) {
  dialog.innerHTML = `<h2 id="dialog-title">${escape(title)}</h2>${content}`;
  if (!dialog.open) dialog.showModal();
  else dialog.querySelector('input, select, button')?.focus();
}

function editApplication(application = {}) {
  return `<div class="application-edit">${input('Application name', 'application-name', { value: application.name, max: 100 })}
    <label class="form-check"><input class="form-check-input" type="checkbox" ${application.installed ? 'checked' : ''}> <span class="form-check-label">Installed</span></label>
    ${button('Remove', 'remove-app')}</div>`;
}

function editComputer(id) {
  const pc = state.computers.find(record => record.id === id);
  openDialog(pc ? `Edit ${pc.number}` : 'Add computer', `<form data-form="save-pc" data-id="${escape(pc?.id)}">
    ${input('Computer number', 'number', { value: pc?.number, placeholder: 'e.g. PC-25', max: 24 })}
    ${select('Assigned laboratory', 'labId', labOptions(), pc?.labId ?? state.computerLab)}
    ${select('Operational status', 'status', choices(statuses), pc?.status ?? 'Available')}
    ${textarea('Specifications', 'specs', 'Processor, memory, storage and operating system', pc?.specs, true, 300)}
    <p class="eyebrow mint">APPLICATIONS</p><div id="edit-applications">${pc?.applications.map(editApplication).join('') ?? ''}</div>
    ${button('Add application', 'add-app')}
    ${problem}<div class="mt-3">${actions(submit(pc ? 'Save changes' : 'Add computer') + button('Cancel', 'close-dialog') + (pc ? button('Remove computer', 'confirm-remove', { value: pc.id }) : ''))}</div></form>`);
}

function addCampus() {
  openDialog('Add campus', `<form data-form="add-campus">${input('Campus name', 'name', { placeholder: 'e.g. North Campus', max: 90 })}
    ${problem}${actions(submit('Add campus') + button('Cancel', 'close-dialog'))}</form>`);
}

function editCampus(campusId) {
  const campus = state.campuses.find(record => record.id === Number(campusId));
  openDialog('Edit campus', `<form data-form="edit-campus" data-id="${escape(campusId)}">
    ${input('Campus name', 'name', { value: campus.name, max: 90 })}
    ${problem}${actions(submit('Save campus') + button('Cancel', 'close-dialog'))}</form>`);
}

function addLaboratory(campusId) {
  const campus = state.campuses.find(record => record.id === Number(campusId));
  openDialog(`Add laboratory to ${campus?.name ?? 'campus'}`, `<form data-form="add-laboratory" data-campus-id="${escape(campusId)}">
    ${input('Laboratory name', 'name', { placeholder: 'e.g. Computer Laboratory 5', max: 90 })}
    ${input('Location', 'location', { placeholder: 'Building and floor', max: 100 })}
    ${select('Availability', 'maintenance', [['false', 'Open'], ['true', 'Under maintenance']], 'false')}
    ${problem}${actions(submit('Add laboratory') + button('Cancel', 'close-dialog'))}</form>`);
}

function editMaintenanceContact(contactId) {
  const contact = state.maintenanceContacts.find(record => record.id === Number(contactId));
  openDialog(contact ? 'Edit maintenance contact' : 'Add maintenance contact', `<form data-form="save-maintenance-contact"${contact ? ` data-id="${escape(contact.id)}"` : ''}>
    ${input('Full name', 'name', { value: contact?.name, placeholder: 'Maintenance personnel name', max: 90 })}
    ${input('Phone number', 'phone', { value: contact?.phone, placeholder: 'e.g. +63 912 345 6789', type: 'tel', max: 24 })}
    ${input('Facebook link (optional)', 'facebookUrl', { value: contact?.facebookUrl, placeholder: 'https://facebook.com/username', type: 'url', max: 255, optional: true })}
    ${input('Instagram link (optional)', 'instagramUrl', { value: contact?.instagramUrl, placeholder: 'https://instagram.com/username', type: 'url', max: 255, optional: true })}
    ${input('Other social link (optional)', 'otherSocialUrl', { value: contact?.otherSocialUrl, placeholder: 'https://example.com/profile', type: 'url', max: 255, optional: true })}
    ${select('Availability', 'available', [['true', 'Available'], ['false', 'Unavailable']], String(contact?.available ?? true))}
    ${problem}${actions(submit(contact ? 'Save changes' : 'Add contact') + button('Cancel', 'close-dialog'))}</form>`);
}

function reportIssue() {
  const pc = currentComputer();
  openDialog(`Help us keep ${pc.number} ready.`, `<p class="mint">${escape(currentLab().name)} / ${escape(pc.number)}</p>
    <form data-form="submit-report">${select('Issue category', 'category', choices(categories), categories[0])}
    ${textarea('Description', 'description', 'Describe what happened and what you tried.', '', true)}
    ${problem}${actions(submit('Submit report') + button('Cancel', 'close-dialog'))}</form>`);
}

function navigate(view) {
  state.view = view;
  state.notice = '';
  render();
  window.scrollTo(0, 0);
  const title = app.querySelector('main h1');
  title?.setAttribute('tabindex', '-1');
  title?.focus({ preventScroll: true });
}

document.addEventListener('click', async event => {
  const trigger = event.target.closest('[data-action]');
  if (!trigger) return;
  const { action, value } = trigger.dataset;
  try {
    switch (action) {
      case 'navigate': navigate(value); break;
      case 'role':
        state.role = value;
        state.loginId = '';
        render();
        app.querySelector(`[data-action="role"][data-value="${value}"]`)?.focus();
        break;
      case 'toggle-register': state.register = !state.register; state.notice = ''; render(); app.querySelector('form input')?.focus(); break;
      case 'sign-out':
        await api('session', 'DELETE');
        Object.assign(state, { user: null, view: 'overview', notice: '', loginId: '', register: false, role: 'student', campusId: '', labId: 1, pcId: null, reportId: null, reportPcId: '', filter: '', computerLab: '', query: '', page: 1 });
        render();
        break;
      case 'open-lab':
        state.labId = Number(value);
        state.pcId = null;
        navigate('map');
        break;
      case 'open-pc-reports':
        state.reportPcId = value;
        state.filter = '';
        navigate('reports');
        break;
      case 'select-pc':
        state.pcId = value;
        render();
        [...app.querySelectorAll('[data-action="select-pc"]')].find(control => control.dataset.value === value)?.focus();
        break;
      case 'report-issue': reportIssue(); break;
      case 'close-dialog': dialog.close(); break;
      case 'edit-pc': editComputer(value); break;
      case 'edit-maintenance-contact': editMaintenanceContact(value); break;
      case 'confirm-remove-maintenance-contact': {
        const contact = state.maintenanceContacts.find(record => record.id === Number(value));
        openDialog(`Remove ${contact.name}?`, `<p class="muted">This maintenance contact will no longer appear in the shared directory.</p>
          <form data-form="remove-maintenance-contact" data-id="${escape(value)}">${problem}${actions(button('Keep contact', 'close-dialog') + submit('Remove contact'))}</form>`);
        break;
      }
      case 'add-campus': addCampus(); break;
      case 'edit-campus': editCampus(value); break;
      case 'add-lab': addLaboratory(value); break;
      case 'confirm-delete-campus': {
        const campus = state.campuses.find(record => record.id === Number(value));
        openDialog(`Delete ${campus.name}?`, `<p class="muted">A campus must have no laboratories before it can be deleted. Reports remain saved with their original campus details.</p>
          <form data-form="delete-campus" data-id="${escape(value)}">${problem}${actions(button('Cancel', 'close-dialog') + submit('Delete campus'))}</form>`);
        break;
      }
      case 'confirm-delete-lab': {
        const lab = state.laboratories.find(record => record.id === Number(value));
        openDialog(`Delete ${lab.name}?`, `<p class="muted">This deletes the laboratory and its computer inventory. Existing issue reports are retained with the original campus and laboratory names.</p>
          <form data-form="delete-lab" data-id="${escape(value)}">${problem}${actions(button('Cancel', 'close-dialog') + submit('Delete laboratory'))}</form>`);
        break;
      }
      case 'add-app':
        dialog.querySelector('#edit-applications').insertAdjacentHTML('beforeend', editApplication());
        dialog.querySelector('.application-edit:last-child input').focus();
        break;
      case 'remove-app': {
        const row = trigger.closest('.application-edit');
        const next = row.nextElementSibling ?? row.previousElementSibling;
        row.remove();
        (next?.querySelector('input') ?? dialog.querySelector('[data-action="add-app"]'))?.focus();
        break;
      }
      case 'confirm-remove': {
        const computer = state.computers.find(pc => pc.id === value);
        openDialog(`Remove ${computer.number}?`, `<p class="muted">This removes the computer record from the laboratory inventory. Review the selected computer before continuing.</p>
          <form data-form="remove-pc" data-id="${escape(value)}">${problem}${actions(button('Keep computer', 'edit-pc', { value }) + submit('Remove record'))}</form>`);
        break;
      }
      case 'page':
        state.page = Number(value);
        render();
        (app.querySelector(`[data-action="page"][data-value="${state.page + (trigger.textContent === 'Next' ? 1 : -1)}"]:enabled`) ?? app.querySelector('[data-action="page"]:enabled'))?.focus();
        break;
      case 'select-report':
        state.reportId = Number(value);
        if (state.view === 'overview') { state.filter = ''; navigate('reports'); }
        else {
          render();
          app.querySelector(`[data-action="select-report"][data-value="${value}"]`)?.focus();
        }
        break;
      case 'report-filter':
        state.filter = value;
        state.notice = '';
        render();
        [...app.querySelectorAll('[data-action="report-filter"]')].find(control => control.dataset.value === value)?.focus();
        break;
    }
  } catch (error) {
    state.notice = error.message;
    render();
  }
});

app.addEventListener('input', event => {
  if (event.target.name === 'id' && (state.register || state.role === 'student')) {
    const digits = event.target.value.replace(/\D/g, '').slice(0, 6);
    event.target.value = digits.length > 2 ? `${digits.slice(0, 2)}-${digits.slice(2)}` : digits;
  }
  if (event.target.name !== 'search') return;
  state.query = event.target.value;
  state.page = 1;
  document.querySelector('#computer-results').innerHTML = computerResults();
});

app.addEventListener('change', event => {
  const { name, value } = event.target;
  if (name === 'campus-filter') {
    state.campusId = value;
    state.labId = campusLabs()[0]?.id;
    state.pcId = null;
    state.reportId = null;
    state.reportPcId = '';
    state.computerLab = '';
    if (['map', 'details'].includes(state.view)) state.view = 'map';
    render();
    app.querySelector('[name="campus-filter"]').focus();
  }
  if (name === 'map-lab') {
    state.labId = Number(value);
    state.pcId = null;
    render();
    app.querySelector('[name="map-lab"]').focus();
  }
  if (name === 'filter-lab') {
    state.computerLab = value;
    state.page = 1;
    document.querySelector('#computer-results').innerHTML = computerResults();
  }
  if (name === 'report-pc-filter') {
    state.reportPcId = value;
    state.notice = '';
    render();
    app.querySelector('[name="report-pc-filter"]').focus();
  }
});

document.addEventListener('submit', async event => {
  const form = event.target;
  if (!form.dataset.form) return;
  event.preventDefault();
  const control = form.querySelector('[type="submit"]');
  const error = form.querySelector('.form-error');
  const values = Object.fromEntries(new FormData(form));
  control.disabled = true;
  error.hidden = true;
  try {
    switch (form.dataset.form) {
      case 'login': {
        const result = await api('session', 'POST', { role: state.role, id: values.id.trim(), password: values.password });
        await refresh();
        state.user = result.user;
        navigate('overview');
        return;
      }
      case 'register': {
        const result = await api('accounts', 'POST', values);
        Object.assign(state, { role: 'student', register: false, loginId: result.id, notice: 'Student account created. Sign in with your new password.' });
        render();
        app.querySelector('[name="password"]').focus();
        return;
      }
      case 'submit-report': {
        const result = await api('reports', 'POST', { ...values, computerId: state.pcId });
        await refresh();
        state.reportPcId = currentComputer()?.number ?? '';
        state.view = state.user.role === 'student' ? 'reports' : 'overview';
        state.notice = `Report ${reportNumber(result.id)} submitted. Your report is now Pending and appears on your dashboard.`;
        break;
      }
      case 'update-report':
        await api(`reports/${state.reportId}`, 'PUT', values);
        await refresh();
        state.notice = 'Report update saved.';
        break;
      case 'save-pc': {
        const id = form.dataset.id;
        const applications = [...form.querySelectorAll('.application-edit')].map(row => ({
          name: row.querySelector('[name="application-name"]').value,
          installed: row.querySelector('[type="checkbox"]').checked,
        }));
        await api(id ? `computers/${id}` : 'computers', id ? 'PUT' : 'POST', {
          number: values.number, labId: Number(values.labId), status: values.status, specs: values.specs, applications,
        });
        await refresh();
        state.notice = id ? 'Computer inventory updated.' : 'Computer added.';
        break;
      }
      case 'remove-pc':
        await api(`computers/${form.dataset.id}`, 'DELETE');
        await refresh();
        state.notice = 'Computer record removed.';
        break;
      case 'add-campus': {
        const result = await api('campuses', 'POST', values);
        await refresh();
        state.campusId = String(result.id);
        state.view = 'campuses';
        state.notice = 'Campus added.';
        break;
      }
      case 'delete-campus':
        await api(`campuses/${form.dataset.id}`, 'DELETE');
        await refresh();
        if (state.campusId === form.dataset.id) state.campusId = '';
        state.notice = 'Campus deleted.';
        break;
      case 'edit-campus':
        await api(`campuses/${form.dataset.id}`, 'PUT', values);
        await refresh();
        state.notice = 'Campus updated.';
        break;
      case 'add-laboratory':
        await api('laboratories', 'POST', {
          campusId: Number(form.dataset.campusId), name: values.name, location: values.location,
          maintenance: values.maintenance === 'true',
        });
        await refresh();
        state.campusId = form.dataset.campusId;
        state.notice = 'Laboratory added.';
        break;
      case 'delete-lab':
        await api(`laboratories/${form.dataset.id}`, 'DELETE');
        await refresh();
        state.notice = 'Laboratory and its computer inventory deleted. Issue history was retained.';
        break;
      case 'save-maintenance-contact': {
        const id = form.dataset.id;
        await api(id ? `maintenance-contacts/${id}` : 'maintenance-contacts', id ? 'PUT' : 'POST', {
          name: values.name, phone: values.phone, facebookUrl: values.facebookUrl,
          instagramUrl: values.instagramUrl, otherSocialUrl: values.otherSocialUrl,
          available: values.available === 'true',
        });
        await refresh();
        state.view = 'maintenance';
        state.notice = id ? 'Maintenance contact updated.' : 'Maintenance contact added.';
        break;
      }
      case 'remove-maintenance-contact':
        await api(`maintenance-contacts/${form.dataset.id}`, 'DELETE');
        await refresh();
        state.notice = 'Maintenance contact removed.';
        break;
    }
    if (dialog.open) dialog.close();
    render();
    const status = app.querySelector('[role="status"]');
    status?.setAttribute('tabindex', '-1');
    status?.focus();
  } catch (failure) {
    error.textContent = failure.message;
    error.hidden = false;
  } finally {
    control.disabled = false;
  }
});

try {
  const { user } = await api('session');
  state.user = user;
  if (user) await refresh();
  render();
} catch {
  app.innerHTML = '<main class="loading" role="alert">KyuSeeLab could not load. Check that the local server is running, then refresh.</main>';
}
