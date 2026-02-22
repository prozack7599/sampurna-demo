document.addEventListener('DOMContentLoaded', () => {
  const revealNodes = Array.from(document.querySelectorAll('.reveal'));
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  revealNodes.forEach((node) => observer.observe(node));

  const filters = Array.from(document.querySelectorAll('.goal-filter button'));
  const items = Array.from(document.querySelectorAll('.goal-item'));
  filters.forEach((btn) => {
    btn.addEventListener('click', () => {
      filters.forEach((f) => f.classList.remove('active'));
      btn.classList.add('active');
      const goal = btn.dataset.goal;
      items.forEach((item) => {
        item.style.display = goal === 'all' || item.dataset.goal === goal ? '' : 'none';
      });
    });
  });

  const storyModalElement = document.getElementById('clientStoryModal');
  const storyModal = bootstrap.Modal.getOrCreateInstance(storyModalElement);
  const storyTitle = document.getElementById('clientStoryModalLabel');
  const storyProgram = document.getElementById('storyProgram');
  const storyDescription = document.getElementById('storyDescription');
  const storyBeforeImg = document.getElementById('storyBeforeImg');
  const storyAfterImg = document.getElementById('storyAfterImg');
  const storyCards = Array.from(document.querySelectorAll('.testimonial-card.is-clickable'));

  storyCards.forEach((card) => {
    card.addEventListener('click', () => {
      const name = card.dataset.storyName || 'Client';
      const program = card.dataset.storyProgram || '';
      const line = card.dataset.storyLine || '';
      const full = card.dataset.storyFull || line;
      const before = card.dataset.storyBefore || './Assets/Harjeet.jpg';
      const after = card.dataset.storyAfter || './Assets/Shraddha.jpg';

      storyTitle.textContent = `${name} - Client Story`;
      storyProgram.textContent = program;
      storyDescription.textContent = full;
      storyBeforeImg.src = before;
      storyAfterImg.src = after;
      storyBeforeImg.alt = `${name} before`;
      storyAfterImg.alt = `${name} after`;
      storyModal.show();
    });
  });
});
