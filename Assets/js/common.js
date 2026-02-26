(() => {
  const byId = (id, root = document) => root.getElementById(id);
  const qsa = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const readJson = (key, fallback) => {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || 'null');
      return parsed ?? fallback;
    } catch (error) {
      return fallback;
    }
  };

  const writeJson = (key, value) => {
    localStorage.setItem(key, JSON.stringify(value));
  };

  const formatIsoDate = (value, options = { day: 'numeric', month: 'short', year: 'numeric' }) => {
    if (!value) return '-';
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleDateString(undefined, options);
  };

  const formatTimeFromHHMM = (value) => {
    if (!value) return '';
    const [h, m] = value.split(':').map(Number);
    const date = new Date();
    date.setHours(h, m, 0, 0);
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  };

  const formatAppointmentDateTime = (value) => {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return `${date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}, ${date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
  };

  const todayIsoDate = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const setupRevealOnScroll = (selector = '.reveal') => {
    const nodes = qsa(selector);
    if (!nodes.length || typeof IntersectionObserver !== 'function') return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.1 });
    nodes.forEach((node) => observer.observe(node));
  };

  const setupSimpleFilter = ({
    buttonSelector,
    itemSelector,
    datasetKey = 'goal',
    allValue = 'all',
    activeClass = 'active'
  }) => {
    const buttons = qsa(buttonSelector);
    const items = qsa(itemSelector);
    if (!buttons.length || !items.length) return;
    buttons.forEach((button) => {
      button.addEventListener('click', () => {
        const selected = button.dataset[datasetKey];
        buttons.forEach((node) => node.classList.toggle(activeClass, node === button));
        items.forEach((item) => {
          item.style.display = selected === allValue || item.dataset[datasetKey] === selected ? '' : 'none';
        });
      });
    });
  };

  window.SampurnaCommon = {
    byId,
    qsa,
    readJson,
    writeJson,
    formatIsoDate,
    formatTimeFromHHMM,
    formatAppointmentDateTime,
    todayIsoDate,
    setupRevealOnScroll,
    setupSimpleFilter
  };
})();
