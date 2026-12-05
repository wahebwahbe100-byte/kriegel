const inquiryForm = document.querySelector('#inquiry-form');
const feedback = inquiryForm.querySelector('.inquiry-feedback');
const copyField = document.querySelector('#inquiry-copy');

inquiryForm.hidden = false;

inquiryForm.addEventListener('input', (event) => {
  if (event.target.required) event.target.setCustomValidity('');
  feedback.textContent = '';
  copyField.hidden = true;
});

inquiryForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const fields = new FormData(inquiryForm);
  for (const name of ['name', 'location', 'message']) {
    if (!fields.get(name).trim()) {
      const field = inquiryForm.elements.namedItem(name);
      field.setCustomValidity('Bitte füllen Sie dieses Feld aus.');
      field.reportValidity();
      return;
    }
  }

  const message = [
    'Hallo Kriegel Garten- und Landschaftsbau,',
    '',
    'ich möchte ein Gartenprojekt anfragen.',
    'Name: ' + fields.get('name').trim(),
    'Projektort: ' + fields.get('location').trim(),
    'Leistung: ' + (fields.get('service') || 'noch offen'),
    '',
    fields.get('message').trim()
  ].join('\n');

  if (event.submitter?.value === 'copy') {
    try {
      await navigator.clipboard.writeText(message);
      feedback.textContent = 'Anfrage kopiert.';
    } catch {
      const textarea = copyField.querySelector('textarea');
      textarea.value = message;
      copyField.hidden = false;
      textarea.focus();
      textarea.select();
      feedback.textContent = 'Der Text ist markiert und kann kopiert werden.';
    }
    return;
  }

  const usesAppleSMS = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const separator = usesAppleSMS ? '&' : '?';
  feedback.textContent = 'Bitte senden Sie die Anfrage in Ihrer SMS-App. Sie können den Text auch kopieren.';
  window.location.href = 'sms:+4917682308957' + separator + 'body=' + encodeURIComponent(message);
});
