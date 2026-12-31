/* Account: signing in, state of the exchange with the server, and the page about privacy. */

/* ---------- Forms ---------- */

function emailField() {
  return `
    <label>
      ${t('E-mail address')}
      <input type="email" name="email" ${fieldAttributes('account-email')} autocomplete="username"
        autocapitalize="none" required />
    </label>`;
}

/** The typed password is never kept in the state of the app. */
function passwordField(label, isNew) {
  return `
    <label>
      ${label}
      <input type="password" name="password" id="account-password" required
        autocomplete="${isNew ? 'new-password' : 'current-password'}" />
    </label>`;
}

const formLink = (form, text) => `
  <button type="button" class="secondary" data-action="showAccountForm" data-value="${form}">
    ${t(text)}
  </button>`;

const newPasswordLabel = () =>
  t('New password (at least {count} characters)', { count: MIN_PASSWORD_LENGTH });

const ACCOUNT_FORMS = {
  signIn: () => ({
    title: 'Sign in',
    fields: emailField() + passwordField(t('Password'), false),
    button: 'Sign in',
    links: formLink('signUp', 'Create account') + formLink('forgotten', 'Forgot password?'),
  }),
  signUp: () => ({
    title: 'Create account',
    fields: `
      ${emailField()}
      ${passwordField(newPasswordLabel(), true)}
      <label class="consent">
        <input type="checkbox" required />
        <span>
          ${t('I agree that my entries, including health data such as weight and nutrition, are stored in my account.')}
          <a href="#privacy">${t('About privacy')}</a>
        </span>
      </label>`,
    button: 'Create account',
    links: formLink('signIn', 'I already have an account'),
  }),
  forgotten: () => ({
    title: 'Forgot password?',
    fields: emailField(),
    button: 'Send link',
    links: formLink('signIn', 'Back'),
  }),
  newPassword: () => ({
    title: 'Choose a new password',
    fields: passwordField(newPasswordLabel(), true),
    button: 'Save password',
    links: isSignedIn() ? formLink('signIn', 'Cancel') : '',
  }),
};

function accountForm() {
  const { title, fields, button, links } = ACCOUNT_FORMS[account.form]();
  return `
    <section class="card stack">
      <h2>${t(title)}</h2>
      ${account.message ? `<p role="status">${escapeHtml(account.message)}</p>` : ''}
      <form class="account-form stack" data-submit="${account.form}">
        ${fields}
        <div class="row">
          <button class="primary">${t(button)}</button>
          ${links}
        </div>
      </form>
    </section>`;
}

/* ---------- Signed in ---------- */

function syncStatusText() {
  const texts = {
    saved: 'Everything is saved in your account.',
    saving: 'Saving …',
    offline: 'No connection. Your changes are on this device and follow later.',
    problem: 'The server does not accept the changes at the moment. They stay on this device.',
  };
  return t(texts[account.status]);
}

function signOutQuestion() {
  return `
    <p>${t('Some changes are not in your account yet. If you sign out now, they are lost.')}</p>
    <div class="row">
      <button class="primary" data-action="askAboutAccount" data-value="">${t('Stay signed in')}</button>
      <button class="secondary" data-action="signOut">${t('Sign out anyway')}</button>
    </div>`;
}

function accountCard() {
  const buttons = `
    <div class="row">
      <button class="secondary" data-action="signOut">${t('Sign out')}</button>
      ${formLink('newPassword', 'Change password')}
    </div>`;
  return `
    <section class="card stack">
      <h2>${t('Signed in')}</h2>
      <p>${escapeHtml(account.user.email)}</p>
      <p class="muted" id="sync-status" role="status">${syncStatusText()}</p>
      ${account.question === 'signOut' ? signOutQuestion() : buttons}
      <small>${t('When you sign out, your entries are removed from this device. They stay in your account.')}</small>
    </section>`;
}

function deviceDiaryCard() {
  return `
    <section class="card stack">
      <h2>${t('Entries on this device')}</h2>
      <p>${t('This browser still has entries that were made without an account. Do you want to add them to your account?')}</p>
      <div>
        <button class="primary" data-action="takeOverDeviceDiary">${t('Add to my account')}</button>
      </div>
    </section>`;
}

function deleteAccountCard() {
  const question = `
    <p>${t('Your account and all its entries are deleted at once and for good. Save a backup before, if you want to keep them.')}</p>
    <div class="row">
      <button class="primary" data-action="askAboutAccount" data-value="">${t('Keep account')}</button>
      <button class="secondary" data-action="deleteAccount">${t('Delete for good')}</button>
    </div>`;
  const button = `
    <div>
      <button class="secondary" data-action="askAboutAccount" data-value="delete">
        ${t('Delete account')}
      </button>
    </div>`;
  return `
    <section class="card stack">
      <h2>${t('Delete account')}</h2>
      ${account.question === 'delete' ? question : button}
    </section>`;
}

function accountView() {
  const introduction = isSignedIn()
    ? 'Your entries belong to your account and are the same on every device.'
    : 'With an account your entries are the same on every device. Without one they stay in this browser.';
  const needsPassword = isSignedIn() && account.client && !account.hasSession && navigator.onLine;
  const cards = !isSignedIn()
    ? accountForm()
    : `
      ${needsPassword || account.form === 'newPassword' ? accountForm() : ''}
      ${isStorageReady && hasDeviceDiary() ? deviceDiaryCard() : ''}
      ${accountCard()}
      ${deleteAccountCard()}`;
  return `
    <div>
      <h1>${t('Account')}</h1>
      <p class="muted">${t(introduction)}</p>
    </div>
    ${canHaveAccount() ? cards : `<p>${t('Accounts only work on the web address of the app.')}</p>`}
    <p><a href="#privacy">${t('About privacy')}</a></p>`;
}

/* ---------- Privacy ---------- */

const PRIVACY_TEXTS = [
  ['Without an account', 'Your entries stay in this browser. Nobody else receives them.'],
  [
    'With an account',
    'Your e-mail address, your password in a form that cannot be read, and your entries are stored in a database at Supabase, so that they are the same on all your devices. This includes health data such as weight and nutrition. They are used for nothing else and are not passed on. Other users cannot see them. The person who runs this page can technically access them.',
  ],
  [
    'Deleting',
    'You can delete your account with all its entries on the account page at any time, and save all entries as a file in the settings.',
  ],
  [
    'Other services',
    'This page is delivered by GitHub Pages and loads its fonts from Google Fonts. Like with every page, both receive your IP address. There is no advertising and no tracking.',
  ],
];

function privacyView() {
  const sections = PRIVACY_TEXTS.map(
    ([title, text]) => `
      <div>
        <h3>${t(title)}</h3>
        <p>${t(text)}</p>
      </div>`,
  );
  const contact = OPERATOR_CONTACT.map(escapeHtml).join('<br />');
  return `
    <h1>${t('Privacy')}</h1>
    <section class="card stack">
      ${sections.join('')}
      ${contact ? `<div><h3>${t('Contact')}</h3><p>${contact}</p></div>` : ''}
    </section>
    ${canHaveAccount() ? `<p><a href="#account">${t('Back to the account')}</a></p>` : ''}`;
}
