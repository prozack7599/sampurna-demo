document.addEventListener('DOMContentLoaded', () => {
  const {
    byId,
    readJson,
    writeJson,
    formatIsoDate,
    formatAppointmentDateTime,
    todayIsoDate
  } = window.SampurnaCommon;

  const authGate = byId('authGate');
  const dashboardShell = byId('dashboardShell');
  const loginForm = byId('dashboardLoginForm');
  const passwordInput = byId('dashboardPassword');
  const loginError = byId('loginError');
  const ENROLLMENTS_KEY = 'sampurna_enrollments_v1';
  const SEED_DATA_URL = './Assets/data/dashboard-seed.json';

  const statusClass = { Scheduled: 'scheduled', Completed: 'completed', 'Follow-up': 'follow-up', Cancelled: 'cancelled' };
  const formatINR = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(amount || 0));
  const getWhatsappNumber = (phone) => (phone || '').replace(/\D/g, '');
  const mapEnrollmentRecord = (record, index) => ({
    id: record.id || `enr-${index}`,
    clientId: record.clientId || `CL-ENR-${String(index + 1).padStart(4, '0')}`,
    name: record.name || `Client ${index + 1}`,
    service: record.service || 'Diet Consultation',
    dateTime: record.dateTimeLabel || record.dateTime || formatAppointmentDateTime(record.appointmentDateTime),
    phone: record.phone || '',
    email: record.email || '-',
    problem: record.problem || '-',
    amountCollected: Number(record.amountCollected || 0),
    lastFollowup: record.lastFollowup || '',
    nextFollowup: record.nextFollowup || '',
    appointmentHistory: Array.isArray(record.appointmentHistory) ? record.appointmentHistory : [],
    notes: record.notes || '',
    status: record.status || 'Scheduled'
  });

  let data = [];
  let activeClientId = null;
  const refs = {};
  const assign = (...ids) => ids.forEach((id) => { refs[id] = byId(id); });

  const getClientById = (id) => data.find((item) => String(item.id) === String(id));
  const loadStoredClients = () => {
    const raw = readJson(ENROLLMENTS_KEY, []);
    return Array.isArray(raw) ? raw.map(mapEnrollmentRecord) : [];
  };

  const loadSeedClients = async () => {
    try {
      const response = await fetch(SEED_DATA_URL, { cache: 'no-store' });
      if (!response.ok) return [];
      const raw = await response.json();
      return Array.isArray(raw) ? raw.map(mapEnrollmentRecord) : [];
    } catch (error) {
      return [];
    }
  };

  const persistClientUpdate = (client) => {
    if (!String(client.id).startsWith('ENR-')) return;
    const raw = readJson(ENROLLMENTS_KEY, []);
    if (!Array.isArray(raw)) return;
    const index = raw.findIndex((item) => String(item.id) === String(client.id));
    if (index < 0) return;
    raw[index] = {
      ...raw[index],
      amountCollected: client.amountCollected,
      lastFollowup: client.lastFollowup,
      nextFollowup: client.nextFollowup,
      appointmentHistory: client.appointmentHistory,
      notes: client.notes
    };
    writeJson(ENROLLMENTS_KEY, raw);
  };

  const updateKpis = (rows) => {
    refs['kpi-total'].textContent = rows.length;
    refs['kpi-scheduled'].textContent = rows.filter((item) => item.status === 'Scheduled').length;
    refs['kpi-completed'].textContent = rows.filter((item) => item.status === 'Completed').length;
    refs['kpi-followup'].textContent = rows.filter((item) => item.status === 'Follow-up').length;
  };

  const renderRows = (rows) => {
    if (!rows.length) {
      refs.queueBody.innerHTML = '<tr><td colspan="7" class="text-center py-4">No records found for selected filters.</td></tr>';
      return;
    }
    const actionIcon = (kind, phone, name) => {
      if (kind === 'call') {
        return `<a class="action-icon call-icon" href="tel:${phone}" aria-label="Call ${name}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#icon-phone"></use></svg></a>`;
      }
      return `<a class="action-icon whatsapp-icon" href="https://wa.me/${getWhatsappNumber(phone)}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp ${name}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#icon-whatsapp"></use></svg></a>`;
    };
    refs.queueBody.innerHTML = rows.map((item) => `
      <tr>
        <td><button type="button" class="client-link-btn" data-client-id="${item.id}">${item.name}</button></td>
        <td>${item.service}</td>
        <td>${item.dateTime}</td>
        <td><span class="badge-status ${statusClass[item.status] || ''}">${item.status}</span></td>
        <td>${actionIcon('call', item.phone, item.name)}</td>
        <td>${actionIcon('wa', item.phone, item.name)}</td>
      </tr>
    `).join('');
  };

  const applyFilters = () => {
    const statusValue = refs.statusFilter.value;
    const keyword = refs.searchInput.value.trim().toLowerCase();
    const filtered = data.filter((item) => (statusValue === 'all' || item.status === statusValue) && (!keyword || item.name.toLowerCase().includes(keyword)));
    renderRows(filtered);
    updateKpis(filtered);
  };

  const getHistoryDates = (client) => {
    const merged = [...(Array.isArray(client.appointmentHistory) ? client.appointmentHistory : []), client.lastFollowup, client.nextFollowup].filter(Boolean);
    return Array.from(new Set(merged)).sort((a, b) => new Date(b) - new Date(a));
  };

  const renderHistory = (client) => {
    refs.historyList.innerHTML = getHistoryDates(client).map((value) => `<li>${formatIsoDate(value)}</li>`).join('');
  };

  const closeClientDetails = () => {
    refs.clientOverlay.hidden = true;
    activeClientId = null;
    refs.amountEditWrap.classList.add('d-none');
    refs.followupEditWrap.classList.add('d-none');
    refs.historyWrap.classList.add('d-none');
    refs.notesStatus.textContent = '';
  };

  const openClientDetails = (clientId) => {
    const client = getClientById(clientId);
    if (!client) return;
    activeClientId = client.id;
    refs.detailName.textContent = client.name;
    refs.detailClientId.textContent = client.clientId || '-';
    refs.detailContact.textContent = `${client.phone} | ${client.email}`;
    refs.detailProblem.textContent = client.problem;
    refs.detailAmount.textContent = formatINR(client.amountCollected);
    refs.detailLastFollowup.textContent = `Last: ${formatIsoDate(client.lastFollowup)}`;
    refs.detailNextFollowup.textContent = `Next: ${formatIsoDate(client.nextFollowup)}`;
    refs.amountInput.value = client.amountCollected;
    refs.nextFollowupInput.value = client.nextFollowup || '';
    refs.clientNotes.value = client.notes || '';
    refs.notesStatus.textContent = '';
    refs.amountEditWrap.classList.add('d-none');
    refs.followupEditWrap.classList.add('d-none');
    refs.historyWrap.classList.add('d-none');
    renderHistory(client);
    refs.clientOverlay.hidden = false;
  };

  const initDashboard = async () => {
    assign(
      'queueBody', 'statusFilter', 'searchInput', 'kpi-total', 'kpi-scheduled', 'kpi-completed', 'kpi-followup',
      'clientOverlay', 'closeClientCard', 'detailName', 'detailClientId', 'detailContact', 'detailProblem',
      'detailAmount', 'detailLastFollowup', 'detailNextFollowup', 'editAmountBtn', 'amountEditWrap', 'amountInput',
      'saveAmountBtn', 'editFollowupBtn', 'historyBtn', 'historyWrap', 'historyList', 'followupEditWrap',
      'nextFollowupInput', 'saveFollowupBtn', 'clientNotes', 'saveNotesBtn', 'notesStatus'
    );

    const storedClients = loadStoredClients();
    const seedClients = storedClients.length ? [] : await loadSeedClients();
    data = [...storedClients, ...seedClients];
    refs.statusFilter.addEventListener('change', applyFilters);
    refs.searchInput.addEventListener('input', applyFilters);
    refs.queueBody.addEventListener('click', (event) => {
      const target = event.target.closest('.client-link-btn');
      if (target) openClientDetails(target.dataset.clientId);
    });
    refs.closeClientCard.addEventListener('click', closeClientDetails);
    refs.clientOverlay.addEventListener('click', (event) => { if (event.target === refs.clientOverlay) closeClientDetails(); });
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !refs.clientOverlay.hidden) closeClientDetails(); });

    refs.editAmountBtn.addEventListener('click', () => {
      refs.amountEditWrap.classList.toggle('d-none');
      refs.amountInput.focus();
    });

    refs.saveAmountBtn.addEventListener('click', () => {
      const client = getClientById(activeClientId);
      const value = Number(refs.amountInput.value);
      if (!client || Number.isNaN(value) || value < 0) return;
      client.amountCollected = value;
      refs.detailAmount.textContent = formatINR(value);
      persistClientUpdate(client);
      refs.amountEditWrap.classList.add('d-none');
    });

    refs.editFollowupBtn.addEventListener('click', () => {
      refs.followupEditWrap.classList.toggle('d-none');
      refs.nextFollowupInput.focus();
    });

    refs.historyBtn.addEventListener('click', () => {
      const client = getClientById(activeClientId);
      if (!client) return;
      renderHistory(client);
      refs.historyWrap.classList.toggle('d-none');
    });

    refs.saveFollowupBtn.addEventListener('click', () => {
      const client = getClientById(activeClientId);
      if (!client || !refs.nextFollowupInput.value) return;
      const today = todayIsoDate();
      client.lastFollowup = today;
      client.nextFollowup = refs.nextFollowupInput.value;
      if (!Array.isArray(client.appointmentHistory)) client.appointmentHistory = [];
      client.appointmentHistory.push(today, client.nextFollowup);
      refs.detailLastFollowup.textContent = `Last: ${formatIsoDate(client.lastFollowup)}`;
      refs.detailNextFollowup.textContent = `Next: ${formatIsoDate(client.nextFollowup)}`;
      renderHistory(client);
      persistClientUpdate(client);
      refs.followupEditWrap.classList.add('d-none');
    });

    refs.saveNotesBtn.addEventListener('click', () => {
      const client = getClientById(activeClientId);
      if (!client) return;
      client.notes = refs.clientNotes.value.trim();
      persistClientUpdate(client);
      refs.notesStatus.textContent = 'Notes saved.';
    });

    applyFilters();
  };

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (passwordInput.value.trim() === '9128') {
      loginError.textContent = '';
      authGate.hidden = true;
      dashboardShell.hidden = false;
      await initDashboard();
      return;
    }
    loginError.textContent = 'Incorrect password.';
    passwordInput.value = '';
    passwordInput.focus();
  });
});
