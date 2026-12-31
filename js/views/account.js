/* Account: signing in, state of the exchange with the server, shared foods for admins. */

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
      ${passwordField(newPasswordLabel(), true)}`,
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

/** Foods that users have handed in, see js/food-database.js. */
function foodReviewCard() {
  const { waiting, approved } = sharedFoods;
  const facts = ({ v }) =>
    MAIN_NUTRIENTS.map(
      (index) =>
        `${t(NUTRIENTS[index].name)} ${formatNumber(v[index], 1)} ${NUTRIENTS[index].unit}`,
    ).join(' · ');
  const reviewRow = (food) => {
    const similar = similarFoods(food, [...approved, ...FOODS]).map(({ n }) => escapeHtml(t(n)));
    return `
      <div class="review-food">
        <strong>${escapeHtml(food.n)}</strong>
        <small>${facts(food)}</small>
        ${similar.length ? `<small>${t('Similar: {foods}', { foods: similar.join(', ') })}</small>` : ''}
        <div class="row">
          <button class="primary" data-action="approveFood" data-value="${food.id}">${t('Approve')}</button>
          <button class="secondary" data-action="rejectFood" data-value="${food.id}">${t('Reject')}</button>
        </div>
      </div>`;
  };
  const approvedRow = (food) => `
    <div class="row spread nowrap">
      <span>${escapeHtml(food.n)}</span>${deleteButton('rejectFood', food.id, food.n)}
    </div>`;
  return `
    <section class="card stack">
      <h2>${t('Foods to approve')}</h2>
      ${waiting.map(reviewRow).join('') || `<p class="muted">${t('No food is waiting.')}</p>`}
      <details>
        <summary>${t('Approved foods')} (${approved.length})</summary>
        ${approved.map(approvedRow).join('')}
      </details>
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
      ${sharedFoods.isAdmin ? foodReviewCard() : ''}
      ${accountCard()}
      ${deleteAccountCard()}`;
  return `
    <div>
      <h1>${t('Account')}</h1>
      <p class="muted">${t(introduction)}</p>
    </div>
    ${canHaveAccount() ? cards : `<p>${t('Accounts only work on the web address of the app.')}</p>`}`;
}
