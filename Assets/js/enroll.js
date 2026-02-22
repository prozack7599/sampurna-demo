document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('enrollForm');
  const nameInput = document.getElementById('name');
  const emailInput = document.getElementById('email');
  const phoneInput = document.getElementById('phone');
  const serviceInput = document.getElementById('service');
  const issuesInput = document.getElementById('issues');
  const dateInput = document.getElementById('contact-date');
  const hiddenDateTime = document.getElementById('contact-time');
  const slotButtons = Array.from(document.querySelectorAll('.slot-btn'));
  const appointmentBox = document.getElementById('appointment-box');
  const timeSlotPicker = document.getElementById('time-slot-picker');
  const summaryBox = document.getElementById('summary-box');
  const submitButton = document.getElementById('submit-btn');
  const resultModalEl = document.getElementById('resultModal');
  const resultModalTitle = document.getElementById('resultModalTitle');
  const resultModalBody = document.getElementById('resultModalBody');
  const resultModal = new bootstrap.Modal(resultModalEl);

  const nameError = document.getElementById('name-error');
  const emailError = document.getElementById('email-error');
  const phoneError = document.getElementById('phone-error');
  const serviceError = document.getElementById('service-error');
  const issuesError = document.getElementById('issues-error');
  const dateTimeError = document.getElementById('datetime-error');

  let selectedTime = '';

  const pad = (n) => String(n).padStart(2, '0');

  const showError = (input, node, message) => {
    input.classList.add('is-invalid');
    node.textContent = message;
  };

  const clearError = (input, node) => {
    input.classList.remove('is-invalid');
    node.textContent = '';
  };

  const prettyDate = (value) => {
    const date = new Date(`${value}T00:00:00`);
    return date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  };

  const prettyTime = (value) => {
    const [h, m] = value.split(':').map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  };

  const populateNextSevenDays = () => {
    const base = new Date();
    for (let i = 1; i <= 7; i += 1) {
      const next = new Date(base);
      next.setDate(base.getDate() + i);
      const value = `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`;
      const label = next.toLocaleDateString(undefined, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
      const opt = document.createElement('option');
      opt.value = value;
      opt.textContent = label;
      dateInput.appendChild(opt);
    }
  };

  const validateName = () => {
    const value = nameInput.value.trim();
    const valid = /^[A-Za-z][A-Za-z\s.'-]{1,49}$/.test(value);
    if (!valid) {
      showError(nameInput, nameError, 'Enter a valid full name.');
      return false;
    }
    clearError(nameInput, nameError);
    return true;
  };

  const validateEmail = () => {
    const value = emailInput.value.trim();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
    if (!valid) {
      showError(emailInput, emailError, 'Enter a valid email address.');
      return false;
    }
    clearError(emailInput, emailError);
    return true;
  };

  const validatePhone = () => {
    const value = phoneInput.value.trim();
    const valid = /^\d{10}$/.test(value);
    if (!valid) {
      showError(phoneInput, phoneError, 'Enter exactly 10 digits.');
      return false;
    }
    clearError(phoneInput, phoneError);
    return true;
  };

  const validateService = () => {
    if (!serviceInput.value) {
      showError(serviceInput, serviceError, 'Please select a service.');
      return false;
    }
    clearError(serviceInput, serviceError);
    return true;
  };

  const validateIssues = () => {
    const value = issuesInput.value.trim();
    if (value.length < 5) {
      showError(issuesInput, issuesError, 'Please briefly describe your ongoing issues.');
      return false;
    }
    clearError(issuesInput, issuesError);
    return true;
  };

  const validateDateTime = (showMessage = false) => {
    if (!dateInput.value || !selectedTime || !hiddenDateTime.value) {
      if (showMessage) {
        appointmentBox.classList.add('is-invalid');
        dateTimeError.textContent = 'Please select both date and time.';
        summaryBox.style.color = '#b42318';
      } else {
        appointmentBox.classList.remove('is-invalid');
        dateTimeError.textContent = '';
        summaryBox.style.color = '#4e6652';
      }
      return false;
    }
    appointmentBox.classList.remove('is-invalid');
    dateTimeError.textContent = '';
    summaryBox.style.color = '#4e6652';
    return true;
  };

  const showResultModal = (title, body) => {
    resultModalTitle.textContent = title;
    resultModalBody.textContent = body;
    resultModal.show();
  };

  const updateSummary = () => {
    if (!dateInput.value || !selectedTime) {
      hiddenDateTime.value = '';
      summaryBox.textContent = dateInput.value
        ? 'Select a morning or evening time slot.'
        : 'Select a date to view available time slots.';
      summaryBox.style.color = '#4e6652';
      return;
    }
    hiddenDateTime.value = `${dateInput.value}T${selectedTime}`;
    summaryBox.textContent = `Selected: ${prettyDate(dateInput.value)} at ${prettyTime(selectedTime)}`;
    summaryBox.style.color = '#4e6652';
  };

  const handleDateChange = () => {
    slotButtons.forEach((btn) => {
      btn.disabled = !dateInput.value;
      btn.classList.remove('active');
    });
    selectedTime = '';
    if (dateInput.value) {
      timeSlotPicker.classList.remove('d-none');
    } else {
      timeSlotPicker.classList.add('d-none');
    }
    updateSummary();
    validateDateTime(false);
  };

  slotButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      slotButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      selectedTime = btn.dataset.time;
      updateSummary();
      validateDateTime(false);
    });
  });

  phoneInput.addEventListener('input', () => {
    phoneInput.value = phoneInput.value.replace(/\D/g, '').slice(0, 10);
    validatePhone();
  });

  nameInput.addEventListener('input', validateName);
  emailInput.addEventListener('input', validateEmail);
  serviceInput.addEventListener('change', validateService);
  issuesInput.addEventListener('input', validateIssues);
  dateInput.addEventListener('change', handleDateChange);

  form.addEventListener('submit', (event) => {
    const isNameValid = validateName();
    const isEmailValid = validateEmail();
    const isPhoneValid = validatePhone();
    const isServiceValid = validateService();
    const isIssuesValid = validateIssues();
    const isDateTimeValid = validateDateTime(true);

    if (!(isNameValid && isEmailValid && isPhoneValid && isServiceValid && isIssuesValid && isDateTimeValid)) {
      event.preventDefault();
      const firstInvalid = [nameInput, emailInput, phoneInput, serviceInput, issuesInput].find((input) => input.classList.contains('is-invalid'));
      if (firstInvalid) {
        firstInvalid.focus();
      } else {
        dateInput.focus();
      }
      return;
    }

    event.preventDefault();
    submitButton.disabled = true;
    submitButton.textContent = 'Submitting...';

    form.reset();
    slotButtons.forEach((btn) => btn.classList.remove('active'));
    selectedTime = '';
    hiddenDateTime.value = '';
    timeSlotPicker.classList.add('d-none');
    updateSummary();

    showResultModal(
      'Enrollment Saved',
      'Your details were validated successfully on this demo site.'
    );

    submitButton.disabled = false;
    submitButton.textContent = 'Submit Enrollment';
  });

  populateNextSevenDays();
  handleDateChange();
});
