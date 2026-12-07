// Small client helpers: Idea Wall cards load their brief into the prompt
// box, and the build form shows its "Measuring twice…" status on submit.
(function () {
  var box = document.getElementById('prompt-box');
  document.querySelectorAll('.idea-card').forEach(function (card) {
    card.addEventListener('click', function () {
      if (!box) {
        window.location.href = '/build';
        return;
      }
      if (box.disabled) {
        box.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      box.value = card.getAttribute('data-prompt') || '';
      box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      box.focus();
    });
  });

  var form = document.getElementById('build-form');
  if (form) {
    form.addEventListener('submit', function () {
      var status = document.getElementById('build-status');
      var btn = document.getElementById('build-btn');
      if (status) status.hidden = false;
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Building…';
      }
    });
  }
})();
