document.addEventListener('DOMContentLoaded', () => {
  const { byId, qsa, setupRevealOnScroll, setupSimpleFilter } = window.SampurnaCommon;
  setupRevealOnScroll('.reveal');
  setupSimpleFilter({ buttonSelector: '.goal-filter button', itemSelector: '.goal-item', datasetKey: 'goal' });

  const storyModalElement = byId('clientStoryModal');
  if (!storyModalElement) return;

  const storyModal = bootstrap.Modal.getOrCreateInstance(storyModalElement);
  const storyTitle = byId('clientStoryModalLabel');
  const storyProgram = byId('storyProgram');
  const storyDescription = byId('storyDescription');
  const storyBeforeImg = byId('storyBeforeImg');
  const storyAfterImg = byId('storyAfterImg');
  const storyCards = qsa('.testimonial-card.is-clickable');

  storyCards.forEach((card) => {
    card.addEventListener('click', () => {
      const name = card.dataset.storyName || 'Client';
      const line = card.dataset.storyLine || '';
      storyTitle.textContent = `${name} - Client Story`;
      storyProgram.textContent = card.dataset.storyProgram || '';
      storyDescription.textContent = card.dataset.storyFull || line;
      storyBeforeImg.src = card.dataset.storyBefore || './Assets/Harjeet.jpg';
      storyAfterImg.src = card.dataset.storyAfter || './Assets/Shraddha.jpg';
      storyBeforeImg.alt = `${name} before`;
      storyAfterImg.alt = `${name} after`;
      storyModal.show();
    });
  });
});
