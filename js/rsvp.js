/* =========================================================
   RSVP SETTINGS — the only two lines you should need to edit
   ---------------------------------------------------------
   RSVP_STATUS:
     'soon'   → form is shown but locked ("RSVP will open later…")
     'open'   → guests can submit
     'closed' → form is locked ("RSVPs are now closed")
   RSVP_ENDPOINT: the Web App URL from Google Apps Script
   (see _rsvp-backend/SETUP.md)
   ========================================================= */
var RSVP_STATUS = 'soon';
var RSVP_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzrx-b98pxIwSH4D_60CFdkZTDJmWOKqiuQy4OMx2LO1090XFTr9SZTez6DxdK_DMdgNA/exec';

document.addEventListener('DOMContentLoaded', function () {
  var form = document.getElementById('rsvp-form');
  if (!form) return;

  var fieldset = form.querySelector('.rsvp-fieldset');
  var overlay = document.querySelector('[data-rsvp-overlay]');
  var overlayText = document.querySelector('[data-rsvp-overlay-text]');
  var banner = document.querySelector('[data-rsvp-banner]');
  var submitBtn = form.querySelector('.rsvp-submit');
  var errorBox = document.querySelector('[data-rsvp-error]');
  var thanks = document.querySelector('[data-rsvp-thanks]');
  var thanksEmail = document.querySelector('[data-rsvp-thanks-email]');

  // Private test link: rsvp.html?preview unlocks the form for you and Eli
  // even while RSVP_STATUS is 'soon' or 'closed'.
  var isPreview = /[?&]preview\b/.test(window.location.search);

  if (RSVP_STATUS === 'closed' && !isPreview) {
    banner.textContent = 'Thank you to everyone who shared their plans with us. We can’t wait to celebrate together!';
    overlayText.textContent = 'RSVPs are now closed. If you have questions, please reach out to us directly.';
    submitBtn.textContent = 'RSVPs Closed';
    return;
  }
  if ((RSVP_STATUS !== 'open' && !isPreview) || !RSVP_ENDPOINT) return;

  // Open the form
  overlay.hidden = true;
  fieldset.disabled = false;
  submitBtn.disabled = false;
  submitBtn.textContent = 'Send RSVP';
  banner.textContent = 'Please RSVP for each event below. One person may submit the RSVP for everyone included on their invitation.';

  // Show the "how many guests" picker only when an event is marked Attending
  ['welcome', 'wedding', 'sendoff'].forEach(function (key) {
    var countWrap = form.querySelector('[data-count-for="' + key + '"]');
    form.querySelectorAll('input[name="' + key + '"]').forEach(function (radio) {
      radio.addEventListener('change', function () {
        countWrap.hidden = radio.value !== 'Attending';
      });
    });
  });

  function countFor(key, answer) {
    return answer === 'Attending' ? form[key + 'Count'].value : '0';
  }

  function showError(msg, field) {
    errorBox.textContent = msg;
    errorBox.hidden = false;
    if (field) field.focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    errorBox.hidden = true;

    var data = {
      names: form.names.value.trim(),
      email: form.email.value.trim(),
      welcome: (form.querySelector('input[name="welcome"]:checked') || {}).value || '',
      wedding: (form.querySelector('input[name="wedding"]:checked') || {}).value || '',
      sendoff: (form.querySelector('input[name="sendoff"]:checked') || {}).value || '',
      welcomeCount: '', weddingCount: '', sendoffCount: '',
      needs: form.needs.value.trim(),
      note: form.note.value.trim(),
      website: form.website.value
    };

    if (!data.names) return showError('Please list the full names of everyone included on your invitation.', form.names);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return showError('Please enter a valid email address so we can send your confirmation.', form.email);
    if (!data.welcome) return showError('Please let us know if you’ll join us for The Welcome on Thursday.', form.querySelector('input[name="welcome"]'));
    if (!data.wedding) return showError('Please let us know if you’ll join us for The Wedding on Friday.', form.querySelector('input[name="wedding"]'));
    if (!data.sendoff) return showError('Please let us know if you’ll join us for The Send Off on Saturday.', form.querySelector('input[name="sendoff"]'));

    var eventNames = { welcome: 'The Welcome', wedding: 'The Wedding', sendoff: 'The Send Off' };
    for (var key in eventNames) {
      data[key + 'Count'] = countFor(key, data[key]);
      if (!data[key + 'Count']) return showError('Please let us know how many guests will be attending ' + eventNames[key] + '.', form[key + 'Count']);
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';

    // text/plain avoids a CORS preflight, which Apps Script doesn't support
    fetch(RSVP_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(data)
    })
      .then(function (res) { return res.json(); })
      .then(function (result) {
        if (!result || !result.ok) throw new Error((result && result.error) || 'Unknown error');
        form.hidden = true;
        banner.hidden = true;
        thanksEmail.textContent = data.email;
        thanks.hidden = false;
        thanks.focus();
      })
      .catch(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Send RSVP';
        showError('Something went wrong sending your RSVP. Please try again in a moment. If it keeps happening, reach out to us directly.');
      });
  });
});
