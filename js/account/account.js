/*
 * Signing in and out. Without an account the app keeps the entries in this browser, with one
 * they belong to the account and are the same on every device, see sync.js.
 */

const canHaveAccount = () =>
  location.protocol.startsWith('http') && !window.claude && Boolean(window.supabase);

const account = {
  client: null,
  user: null, // { id, email } while somebody is signed in
  hasSession: false, // false if the password has to be entered again
  form: 'signIn', // signIn, signUp, forgotten or newPassword
  message: '', // answer that stays on the page, for example that an e-mail was sent
  status: 'saved', // see sync.js
  question: '', // signOut or delete while the page asks whether to go on
  isBusy: false,
};

const isSignedIn = () => Boolean(account.user);

/** Address to which the links in e-mails lead back. */
const pageAddress = () => location.origin + location.pathname;

/* ---------- Start ---------- */

/** Shows the entries of the last account at once. Returns false if nobody was signed in. */
function openLastAccount() {
  const user = canHaveAccount() && readJson(ACCOUNT_KEY);
  if (!user) return false;
  connectAccount(user);
  return true;
}

function startAccount() {
  if (!canHaveAccount()) return;
  readLinkProblem();
  account.client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    // The links in e-mails then also work on another device than the one that asked for them
    auth: { flowType: 'implicit' },
  });
  if (remoteStorage) openStorage();
  account.client.auth.onAuthStateChange((event, session) => {
    // The library must not be called again before this function has ended
    setTimeout(() => handleSession(event, session), 0);
  });
}

/** A link in an e-mail that is too old leads back with an error in the address. */
function readLinkProblem() {
  const values = new URLSearchParams(location.hash.slice(1));
  if (!values.has('error_code')) return;
  account.message = accountProblem({ code: values.get('error_code') });
  showView('account');
}

const SIGN_IN_AGAIN = 'Please sign in again, so that your changes reach your account.';

function handleSession(event, session) {
  account.hasSession = Boolean(session);
  if (event === 'PASSWORD_RECOVERY') {
    account.form = 'newPassword';
    showView('account');
  }
  const previousNotice = state.notice;
  const isExpired = isSignedIn() && !session && navigator.onLine;
  if (isExpired) state.notice = SIGN_IN_AGAIN;
  else if (state.notice === SIGN_IN_AGAIN) state.notice = '';
  if (session) {
    const { id, email } = session.user;
    if (account.user?.id === id) {
      account.user.email = email;
      if (event !== 'TOKEN_REFRESHED') remoteStorage.sync();
    } else {
      switchToAccount({ id, email });
    }
  } else if (isSignedIn() && !readJson(ACCOUNT_KEY)) {
    leaveAccount(); // signed out in another tab
  }
  loadSharedFoods();
  if (session) submitWaitingFoods();
  const changesPage = ['PASSWORD_RECOVERY', 'SIGNED_OUT', 'INITIAL_SESSION'].includes(event);
  if (changesPage || state.notice !== previousNotice) renderWhenIdle();
}

/* ---------- Changing the storage ---------- */

let storageOptions = null;

function connectAccount({ id, email }) {
  account.user = { id, email };
  const saved = readJson(accountDataKey(id));
  ownData = saved?.documents ?? {};
  isStorageReady = Boolean(saved);
  state.isDemo = !ownData.cfg;
  state.notice = isStorageReady ? '' : 'Your entries are loading …';
  // Placeholder until the library is ready, nothing can be entered before that
  remoteStorage = {
    save() {},
    sync() {},
    close() {},
    hasChanges: () => false,
    mayBeOutdated: () => true,
  };
  if (account.client) openStorage();
  render();
}

function openStorage() {
  remoteStorage = createAccountStorage({
    client: account.client,
    userId: account.user.id,
    onStatus: showSyncStatus,
  });
  if (!isStorageReady) loadFirstTime(remoteStorage);
}

function showView(view) {
  state.view = view;
  history.replaceState(null, '', `#${view}`);
}

/** The account page offers to take over entries that were made without an account. */
function viewAfterSignIn() {
  if (hasDeviceDiary()) return 'account';
  return ownData.cfg ? 'dashboard' : 'profile';
}

/** The first time on a device everything has to come from the server. */
async function loadFirstTime(storage) {
  const RETRY_AFTER = 5000;
  const isComplete = await storage.sync();
  if (remoteStorage !== storage) return;
  if (!isComplete) {
    state.notice = 'Your entries could not be loaded. The app keeps trying.';
    renderWhenIdle();
    setTimeout(() => remoteStorage === storage && loadFirstTime(storage), RETRY_AFTER);
    return;
  }
  isStorageReady = true;
  state.notice = '';
  state.isDemo = !ownData.cfg;
  addBreaksToOldEntries();
  if (account.form === 'newPassword') {
    renderWhenIdle(); // the new password may be half typed
    return;
  }
  showView(viewAfterSignIn());
  state.fields = {};
  render({ scrollToTop: true });
}

function switchToAccount(user) {
  remoteStorage?.close({ forget: false });
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(user));
  account.message = '';
  account.form = account.form === 'newPassword' ? 'newPassword' : 'signIn';
  connectAccount(user);
}

/** Back to the entries of this browser. */
function leaveAccount() {
  remoteStorage?.close({ forget: true });
  remoteStorage = null;
  localStorage.removeItem(ACCOUNT_KEY);
  Object.assign(account, { user: null, form: 'signIn', question: '', status: 'saved' });
  mealDialog.copiedMeal = null;
  state.fields = {};
  useLocalStorage();
}

function showSyncStatus(status, error) {
  if (status === 'problem') console.error('The entries could not be exchanged.', error);
  account.status = status;
  const element = find('#sync-status');
  if (element) element.textContent = syncStatusText();
}

/* ---------- Entries that were made without an account ---------- */

const hasDeviceDiary = () => isSignedIn() && Boolean(readLocalData().cfg);

function takeOverDeviceDiary() {
  addDocuments(readLocalData());
  addBreaksToOldEntries();
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(OLD_STORAGE_KEY);
}

/* ---------- Answers of the server ---------- */

const ACCOUNT_PROBLEMS = {
  invalid_credentials: 'The e-mail address or the password is wrong.',
  email_not_confirmed: 'Please confirm your e-mail address first. The link is in your inbox.',
  user_already_exists: 'There is already an account with this address. Please sign in.',
  email_exists: 'There is already an account with this address. Please sign in.',
  email_address_invalid: 'This e-mail address is not accepted.',
  email_address_not_authorized: 'The app cannot send e-mails to this address yet.',
  weak_password: 'This password is too easy to guess. Please choose another one.',
  same_password: 'This is already your password.',
  signup_disabled: 'New accounts cannot be created at the moment.',
  over_email_send_rate_limit: 'Too many e-mails were sent. Please try again in an hour.',
  over_request_rate_limit: 'Too many attempts. Please wait a few minutes.',
  otp_expired: 'This link is no longer valid. Please ask for a new one.',
};

function accountProblem(error) {
  const text = ACCOUNT_PROBLEMS[error.code];
  if (text) return t(text);
  if (!error.code && !error.status) return t('There is no connection to the server.');
  return t('That did not work. Please try again later.');
}

/** Runs one request at a time and shows what went wrong. Returns whether it worked. */
async function askServer(request) {
  if (account.isBusy) return null;
  account.isBusy = true;
  document.querySelectorAll('#content form button').forEach((button) => {
    button.disabled = true;
  });
  let result;
  try {
    result = await request();
  } catch (error) {
    result = { error };
  }
  account.isBusy = false;
  document.querySelectorAll('#content form button').forEach((button) => {
    button.disabled = false;
  });
  if (!result.error) return result.data ?? {};
  showToast(accountProblem(result.error));
  return null;
}

/* ---------- What the user can do ---------- */

function newPasswordProblem(password) {
  if (password.length >= MIN_PASSWORD_LENGTH) return false;
  askFor(
    t('The password needs at least {count} characters.', { count: MIN_PASSWORD_LENGTH }),
    'account-password',
  );
  return true;
}

/** Forms of the account page: data-submit="name". */
const FORMS = {
  async signIn({ email, password }) {
    await askServer(() => account.client.auth.signInWithPassword({ email, password }));
  },

  async signUp({ email, password }) {
    if (newPasswordProblem(password)) return;
    const data = await askServer(() =>
      account.client.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: pageAddress() },
      }),
    );
    if (!data || data.session) return;
    account.form = 'signIn';
    account.message = t(
      'Almost done: we have sent an e-mail to {email}. Open the link in it, then you can sign in. If you already have an account, sign in right away.',
      { email },
    );
    render({ scrollToTop: true });
  },

  async forgotten({ email }) {
    const data = await askServer(() =>
      account.client.auth.resetPasswordForEmail(email, { redirectTo: pageAddress() }),
    );
    if (!data) return;
    account.form = 'signIn';
    account.message = t(
      'If there is an account for {email}, an e-mail with a link for a new password is on its way.',
      { email },
    );
    render({ scrollToTop: true });
  },

  async newPassword({ password }) {
    if (newPasswordProblem(password)) return;
    const data = await askServer(() => account.client.auth.updateUser({ password }));
    if (!data) return;
    account.form = 'signIn';
    showToast(t('Your new password is saved.'));
    render();
  },
};

const accountActions = {
  showAccountForm(form) {
    account.form = form;
    account.message = '';
    render();
  },

  async signOut() {
    if (account.question !== 'signOut' && remoteStorage.hasChanges()) {
      await remoteStorage.sync();
      if (remoteStorage.hasChanges()) {
        account.question = 'signOut';
        render();
        return;
      }
    }
    localStorage.removeItem(ACCOUNT_KEY);
    await account.client.auth.signOut({ scope: 'local' });
    if (isSignedIn()) leaveAccount();
    showToast(t('You are signed out.'));
  },

  askAboutAccount(question) {
    account.question = question;
    render();
  },

  async deleteAccount() {
    const done = await askServer(() => account.client.rpc('delete_account'));
    if (!done) return;
    localStorage.removeItem(ACCOUNT_KEY);
    await account.client.auth.signOut({ scope: 'local' });
    if (isSignedIn()) leaveAccount();
    showToast(t('Your account and all its entries are deleted.'));
  },

  takeOverDeviceDiary() {
    takeOverDeviceDiary();
    showView('dashboard');
    render({ scrollToTop: true });
    showToast(t('The entries of this device are now in your account.'));
  },
};
