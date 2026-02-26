document.addEventListener('DOMContentLoaded', () => {
  const { byId, qsa, formatIsoDate, formatTimeFromHHMM, readJson, writeJson } = window.SampurnaCommon;
  const form = byId('enrollForm');
  if (!form) return;

  const fields = {
    name: { input: byId('name'), error: byId('name-error'), event: 'input', test: (v) => /^[A-Za-z][A-Za-z\s.'-]{1,49}$/.test(v), message: 'Enter a valid full name.' },
    email: { input: byId('email'), error: byId('email-error'), event: 'input', test: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), message: 'Enter a valid email address.' },
    phone: {
      input: byId('phone'),
      error: byId('phone-error'),
      event: 'input',
      sanitize: (input) => { input.value = input.value.replace(/\D/g, '').slice(0, 10); },
      test: (v) => /^\d{10}$/.test(v),
      message: 'Enter exactly 10 digits.'
    },
    service: { input: byId('service'), error: byId('service-error'), event: 'change', test: (v) => Boolean(v), message: 'Please select a service.' },
    issues: { input: byId('issues'), error: byId('issues-error'), event: 'input', test: (v) => v.length >= 5, message: 'Please briefly describe your ongoing issues.' }
  };

  const dateInput = byId('contact-date');
  const hiddenDateTime = byId('contact-time');
  const slotButtons = qsa('.slot-btn');
  const appointmentBox = byId('appointment-box');
  const timeSlotPicker = byId('time-slot-picker');
  const summaryBox = byId('summary-box');
  const dateTimeError = byId('datetime-error');
  const submitButton = byId('submit-btn');
  const resultModal = new bootstrap.Modal(byId('resultModal'));
  const resultModalTitle = byId('resultModalTitle');
  const resultModalBody = byId('resultModalBody');

  const ENROLLMENTS_KEY = 'sampurna_enrollments_v1';
  const CLIENT_SEQ_KEY = 'sampurna_client_seq_v1';
  let selectedTime = '';

  const setFieldState = (field, isValid) => {
    field.input.classList.toggle('is-invalid', !isValid);
    field.error.textContent = isValid ? '' : field.message;
    return isValid;
  };

  const validateField = (key) => {
    const field = fields[key];
    return setFieldState(field, field.test(field.input.value.trim()));
  };

  const prettyDate = (value) => formatIsoDate(value, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const prettyTime = (value) => formatTimeFromHHMM(value);

  const updateSummary = () => {
    if (!dateInput.value || !selectedTime) {
      hiddenDateTime.value = '';
      summaryBox.textContent = dateInput.value ? 'Select a morning or evening time slot.' : 'Select a date to view available time slots.';
      summaryBox.style.color = '#4e6652';
      return;
    }
    hiddenDateTime.value = `${dateInput.value}T${selectedTime}`;
    summaryBox.textContent = `Selected: ${prettyDate(dateInput.value)} at ${prettyTime(selectedTime)}`;
    summaryBox.style.color = '#4e6652';
  };

  const validateDateTime = (showMessage = false) => {
    const valid = Boolean(dateInput.value && selectedTime && hiddenDateTime.value);
    appointmentBox.classList.toggle('is-invalid', showMessage && !valid);
    dateTimeError.textContent = showMessage && !valid ? 'Please select both date and time.' : '';
    if (!valid && showMessage) summaryBox.style.color = '#b42318';
    if (valid) summaryBox.style.color = '#4e6652';
    return valid;
  };

  const resetSlotSelection = () => {
    selectedTime = '';
    slotButtons.forEach((btn) => {
      btn.disabled = !dateInput.value;
      btn.classList.remove('active');
    });
    timeSlotPicker.classList.toggle('d-none', !dateInput.value);
    updateSummary();
    validateDateTime(false);
  };

  const showResultModal = (title, body) => {
    resultModalTitle.textContent = title;
    resultModalBody.textContent = body;
    resultModal.show();
  };

  const nextSequence = () => {
    const current = Number(localStorage.getItem(CLIENT_SEQ_KEY) || '0') + 1;
    localStorage.setItem(CLIENT_SEQ_KEY, String(current));
    return current;
  };

  const generateClientId = () => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `CL-${yyyy}${mm}${dd}-${String(nextSequence()).padStart(4, '0')}`;
  };

  const saveEnrollmentRecord = (record) => {
    const current = readJson(ENROLLMENTS_KEY, []);
    current.unshift(record);
    writeJson(ENROLLMENTS_KEY, current.slice(0, 500));
  };

  const populateNextSevenDays = () => {
    const base = new Date();
    for (let offset = 1; offset <= 7; offset += 1) {
      const next = new Date(base);
      next.setDate(base.getDate() + offset);
      const yyyy = next.getFullYear();
      const mm = String(next.getMonth() + 1).padStart(2, '0');
      const dd = String(next.getDate()).padStart(2, '0');
      const value = `${yyyy}-${mm}-${dd}`;
      const option = document.createElement('option');
      option.value = value;
      option.textContent = prettyDate(value);
      dateInput.appendChild(option);
    }
  };

  Object.entries(fields).forEach(([key, field]) => {
    field.input.addEventListener(field.event || 'input', () => {
      if (typeof field.sanitize === 'function') field.sanitize(field.input);
      validateField(key);
    });
  });
  dateInput.addEventListener('change', resetSlotSelection);

  timeSlotPicker.addEventListener('click', (event) => {
    const btn = event.target.closest('.slot-btn');
    if (!btn || !timeSlotPicker.contains(btn) || btn.disabled) return;
    slotButtons.forEach((node) => node.classList.toggle('active', node === btn));
    selectedTime = btn.dataset.time;
    updateSummary();
    validateDateTime(false);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const validFields = Object.keys(fields).every(validateField);
    const validDateTime = validateDateTime(true);
    if (!(validFields && validDateTime)) {
      const firstInvalid = Object.values(fields).find((field) => field.input.classList.contains('is-invalid'));
      (firstInvalid?.input || dateInput).focus();
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = 'Submitting...';

    const selectedServiceLabel = fields.service.input.options[fields.service.input.selectedIndex]?.text || fields.service.input.value;
    const record = {
      id: `ENR-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      clientId: generateClientId(),
      name: fields.name.input.value.trim(),
      email: fields.email.input.value.trim(),
      phone: `+91${fields.phone.input.value.trim()}`,
      service: selectedServiceLabel,
      problem: fields.issues.input.value.trim(),
      dateTimeLabel: `${prettyDate(dateInput.value)} at ${prettyTime(selectedTime)}`,
      appointmentDateTime: hiddenDateTime.value,
      amountCollected: 0,
      lastFollowup: '',
      nextFollowup: dateInput.value,
      appointmentHistory: dateInput.value ? [dateInput.value] : [],
      notes: '',
      status: 'Scheduled',
      createdAt: new Date().toISOString()
    };
    saveEnrollmentRecord(record);

    form.reset();
    resetSlotSelection();
    showResultModal('Enrollment Saved', 'Your details were validated successfully on this demo site.');

    submitButton.disabled = false;
    submitButton.textContent = 'Submit Enrollment';
  });

  populateNextSevenDays();
  resetSlotSelection();
});
