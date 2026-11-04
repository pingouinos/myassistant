// --- Zoho Projects : connexion du compte, projet lié, envoi (service/zoho.ts, D-038) -------

/** État affiché par la fenêtre : réponse de getZohoInfo, projets Zoho proposés, choix en cours. */
var zohoState = { info: null, targets: null, choosing: false, busy: false, seq: 0 };

function openZoho() {
  if (!currentCode) return;
  toggleProjectMenu(false);
  zohoState = { info: null, targets: null, choosing: false, busy: false, seq: zohoState.seq + 1 };
  document.getElementById('zohoModal').classList.add('active');
  renderZoho();
  loadZohoInfo();
}

function closeZoho() {
  zohoState.seq++;
  document.getElementById('zohoModal').classList.remove('active');
}

function loadZohoInfo() {
  const seq = zohoState.seq;
  run('getZohoInfo', currentCode).then(info => {
    if (seq !== zohoState.seq) return;
    zohoState.info = info;
    renderZoho();
  }, err => { if (seq === zohoState.seq) { closeZoho(); failure(err); } });
}

function zohoResultText(r) {
  if (!r) return '';
  const when = r.at ? new Date(r.at).toLocaleString(currentLang === 'en' ? 'en-GB' : 'fr-FR') : '';
  const parts = [t('zoho.lastAt', { when, who: r.by || '' })];
  parts.push(t('zoho.counts', { created: r.created, updated: r.updated, deleted: r.deleted, statuses: r.statuses, links: r.links }));
  if (r.remaining) parts.push(t('zoho.remaining', { n: r.remaining }));
  return parts.join(' ');
}

function renderZoho() {
  const body = document.getElementById('zohoBody');
  const info = zohoState.info;
  if (!info) {
    body.innerHTML = `<p class="hint">${escapeHtml(t('zoho.loading'))}</p>`;
    return;
  }
  const h = escapeHtml;
  let html = '';

  // 1. Compte Zoho de la personne.
  html += `<section class="zoho-section"><h3>${h(t('zoho.account'))}</h3>`;
  if (info.connected) {
    html += `<p>${h(t('zoho.connected', { dc: 'zoho.' + info.dc }))} <button type="button" class="btn-link" id="zohoDisconnect">${h(t('zoho.disconnect'))}</button></p>`;
  } else {
    const dcs = info.dcs.map(d => `<option value="${h(d)}"${d === info.dc ? ' selected' : ''}>zoho.${h(d)}</option>`).join('');
    html += `<ol class="zoho-steps">
      <li>${h(t('zoho.step1'))}</li>
      <li>${h(t('zoho.step2'))}<code class="zoho-scopes" id="zohoScopes">${h(info.scopes)}</code></li>
      <li>${h(t('zoho.step3'))}</li>
    </ol>
    <div class="zoho-form">
      <label for="zohoDc">${h(t('zoho.dc'))}</label><select id="zohoDc">${dcs}</select>
      <label for="zohoClientId">Client ID</label><input type="text" id="zohoClientId" autocomplete="off" spellcheck="false">
      <label for="zohoClientSecret">Client Secret</label><input type="password" id="zohoClientSecret" autocomplete="off">
      <label for="zohoCode">${h(t('zoho.code'))}</label><input type="text" id="zohoCode" autocomplete="off" spellcheck="false">
    </div>
    <p class="hint">${h(t('zoho.secretHint'))}</p>
    <button type="button" class="btn-primary" id="zohoConnect">${h(t('zoho.connect'))}</button>`;
  }
  html += '</section>';

  // 2. Projet Zoho lié.
  html += `<section class="zoho-section"><h3>${h(t('zoho.project'))}</h3>`;
  if (zohoState.choosing) {
    if (!zohoState.targets) html += `<p class="hint">${h(t('zoho.loadingProjects'))}</p>`;
    else if (!zohoState.targets.length) html += `<p class="hint">${h(t('zoho.noProjects'))}</p>`;
    else {
      const opts = zohoState.targets.map((p, i) => `<option value="${i}">${h(p.name)}${p.portalName ? ' (' + h(p.portalName) + ')' : ''}</option>`).join('');
      html += `<p><select id="zohoTarget">${opts}</select> <button type="button" class="btn-primary" id="zohoLink">${h(t('zoho.link'))}</button> <button type="button" class="btn-secondary" id="zohoCancelLink">${h(t('action.cancel'))}</button></p>
        <p class="hint">${h(t('zoho.linkHint'))}</p>`;
    }
  } else if (info.link) {
    html += `<p>${h(t('zoho.linkedTo', { name: info.link.name }))}`;
    if (info.canLink && info.connected) html += ` <button type="button" class="btn-link" id="zohoChoose">${h(t('zoho.change'))}</button>`;
    if (info.canLink) html += ` <button type="button" class="btn-link" id="zohoUnlink">${h(t('zoho.unlink'))}</button>`;
    html += '</p>';
  } else if (!info.canLink) {
    html += `<p class="hint">${h(t('zoho.adminOnly'))}</p>`;
  } else if (!info.connected) {
    html += `<p class="hint">${h(t('zoho.connectFirst'))}</p>`;
  } else {
    html += `<button type="button" class="btn-secondary" id="zohoChoose">${h(t('zoho.choose'))}</button>`;
  }
  html += '</section>';

  // 3. Envoi.
  if (info.link) {
    html += `<section class="zoho-section"><h3>${h(t('zoho.push'))}</h3>`;
    if (info.canPush && info.connected) {
      html += `<p><button type="button" class="btn-primary" id="zohoPush">${h(t('zoho.pushNow'))}</button></p>
        <label class="check-row"><input type="checkbox" id="zohoNightly"${info.nightly ? ' checked' : ''}> ${h(t('zoho.nightly'))}</label>`;
    } else if (!info.canPush) {
      html += `<p class="hint">${h(t('zoho.editorsOnly'))}</p>`;
    } else {
      html += `<p class="hint">${h(t('zoho.connectFirst'))}</p>`;
    }
    if (info.last) {
      html += `<p class="zoho-last">${h(zohoResultText(info.last))}</p>`;
      if (info.last.unknownOwners && info.last.unknownOwners.length) html += `<p class="hint">${h(t('zoho.unknownOwners', { list: info.last.unknownOwners.join(', ') }))}</p>`;
      if (info.last.errors && info.last.errors.length) html += `<ul class="zoho-errors">${info.last.errors.map(e => `<li>${h(e)}</li>`).join('')}</ul>`;
    }
    html += `<p class="hint">${h(t('zoho.oneWay'))}</p></section>`;
  }
  body.innerHTML = html;
}

function zohoAction(btn, name, args, then) {
  if (zohoState.busy) return;
  zohoState.busy = true;
  if (btn) setBusy(btn, true);
  const seq = zohoState.seq;
  run.apply(null, [name].concat(args)).then(res => {
    zohoState.busy = false;
    if (btn) setBusy(btn, false);
    if (seq === zohoState.seq) then(res);
  }, err => {
    zohoState.busy = false;
    if (btn) setBusy(btn, false);
    failure(err);
  });
}

function wireZoho() {
  document.getElementById('projectMenuZoho').addEventListener('click', openZoho);
  document.getElementById('btnCloseZoho').addEventListener('click', closeZoho);
  document.getElementById('zohoModal').addEventListener('mousedown', e => { if (e.target.id === 'zohoModal') closeZoho(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.getElementById('zohoModal').classList.contains('active')) closeZoho();
  });
  document.getElementById('zohoBody').addEventListener('change', e => {
    if (e.target.id !== 'zohoNightly') return;
    const on = e.target.checked;
    zohoAction(null, 'setZohoNightly', [currentCode, on], info => {
      zohoState.info = info;
      renderZoho();
      showToast(t(on ? 'zoho.nightlyOn' : 'zoho.nightlyOff'));
    });
  });
  document.getElementById('zohoBody').addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const val = id => document.getElementById(id).value.trim();
    if (btn.id === 'zohoConnect') {
      zohoAction(btn, 'connectZoho', [{ dc: val('zohoDc'), clientId: val('zohoClientId'), clientSecret: val('zohoClientSecret'), code: val('zohoCode') }], () => {
        showToast(t('zoho.connectedToast'));
        loadZohoInfo();
      });
    } else if (btn.id === 'zohoDisconnect') {
      zohoAction(btn, 'disconnectZoho', [], () => loadZohoInfo());
    } else if (btn.id === 'zohoChoose') {
      zohoState.choosing = true;
      zohoState.targets = null;
      renderZoho();
      zohoAction(null, 'listZohoProjects', [], targets => { zohoState.targets = targets || []; renderZoho(); });
    } else if (btn.id === 'zohoCancelLink') {
      zohoState.choosing = false;
      renderZoho();
    } else if (btn.id === 'zohoLink') {
      const target = zohoState.targets[Number(val('zohoTarget'))];
      if (!target) return;
      zohoAction(btn, 'linkZohoProject', [currentCode, { portalId: target.portalId, projectId: target.projectId, name: target.name }], info => {
        zohoState.choosing = false;
        zohoState.info = info;
        renderZoho();
      });
    } else if (btn.id === 'zohoUnlink') {
      if (!confirm(t('zoho.unlinkConfirm'))) return;
      zohoAction(btn, 'linkZohoProject', [currentCode, null], info => { zohoState.info = info; renderZoho(); });
    } else if (btn.id === 'zohoPush') {
      zohoAction(btn, 'pushToZoho', [currentCode], result => {
        zohoState.info.last = result;
        renderZoho();
        showToast(result.errors.length ? t('zoho.pushedErrors', { n: result.errors.length }) : t('zoho.pushed'), !!result.errors.length);
      });
    }
  });
}
