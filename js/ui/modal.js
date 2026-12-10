// Shared modal dialog: the game never uses alert/prompt/confirm.
// modal({ title, body, fields, ok, cancel, onOk }): fields are { name, label, value, max } inputs, or selects with options: [[value, label]].
// onOk(values) runs through A.modalOk; return a string to keep the dialog open and show it as an error.
// live: a function returning the body, redrawn after every action (render() calls refreshModal), for dialogs with their own buttons.
let dlg = null;

function modal({ title, body = '', fields = [], ok = 'OK', cancel = 'Cancel', extra = '', onOk, live }) {
  dlg = { onOk, live };
  if (live) body = live();
  const field = f => `<label>${f.label}${f.options
    ? `<select name="${f.name}">${f.options.map(([v, l]) => `<option value="${esc(v)}" ${v === f.value ? 'selected' : ''}>${l}</option>`).join('')}</select>`
    : `<input name="${f.name}" value="${esc(f.value ?? '')}" maxlength="${f.max ?? 40}" autocomplete="off">`}</label>`;
  const box = $('#modal');
  box.innerHTML = `<div class="dlg card" role="dialog" aria-modal="true" aria-label="${esc(title)}"><h3>${title}</h3>${body ? `<div class="dlg-body">${body}</div>` : ''}
    ${fields.map(field).join('')}<p class="bad err"></p>
    <div class="dlg-btns">${cancel ? btn('modalClose', '', cancel) : ''}${extra}${btn('modalOk', '', ok, true, 'primary')}</div></div>`;
  box.classList.add('on');
  sfx('pop');
  (box.querySelector('input, select') || box.querySelector('.primary'))?.focus();
}
const notice = (title, body) => modal({ title, body, cancel: null });
// yes/no question; onYes runs only on OK
const ask = (title, body, ok, onYes) => modal({ title, body, ok, onOk: onYes });

function refreshModal() { const b = dlg?.live && $('#modal .dlg-body'); if (b) b.innerHTML = dlg.live(); }

function closeModal() {
  dlg = null;
  $('#modal').classList.remove('on');
  $('#modal').innerHTML = '';
}

Object.assign(A, {
  modalOk() {
    const cur = dlg;
    if (!cur) return;
    const vals = Object.fromEntries([...$$('#modal input, #modal select')].map(i => [i.name, i.value.trim()]));
    const err = cur.onOk?.(vals);
    if (typeof err === 'string') { sfx('deny'); return void ($('#modal .err').textContent = err); }
    if (dlg === cur) closeModal(); // onOk may have opened a follow-up dialog
  },
  modalClose() { closeModal(); },
});

// Enter confirms, Escape cancels
document.addEventListener('keydown', e => {
  if (!dlg) return;
  if (e.key === 'Enter') { e.preventDefault(); $('#modal .primary').click(); }
  if (e.key === 'Escape' && $('#modal [data-act="modalClose"]')) $('#modal [data-act="modalClose"]').click();
});
