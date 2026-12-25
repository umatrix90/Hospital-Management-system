/** Login and first-time administrator setup. */
let needsSetup = false;
const loginButton = document.getElementById('loginBtn');
const loginError = document.getElementById('loginError');
const loginErrorMsg = document.getElementById('loginErrorMsg');

if (Auth.getSession()) window.location.href = 'dashboard.html';

async function checkSetup() {
  try {
    const response = await fetch(`${API_BASE}/auth/setup-status`);
    if (!response.ok) throw new Error('Server unavailable');
    const result = await response.json();
    needsSetup = result.needsSetup;
    document.getElementById('setupNameGroup').hidden = !needsSetup;
    document.getElementById('setupName').required = needsSetup;
    document.getElementById('loginPassword').minLength = needsSetup ? 8 : 0;
    document.getElementById('loginPassword').autocomplete = needsSetup ? 'new-password' : 'current-password';
    document.getElementById('authTitle').textContent = needsSetup ? 'Create Admin Account' : 'Welcome Back';
    document.getElementById('authSubtitle').textContent = needsSetup ? 'Set up your first administrator account to start using HMS.' : 'Sign in to your HMS account to continue';
    loginButton.innerHTML = needsSetup ? '<i class="fa-solid fa-user-plus"></i> Create Admin Account' : '<i class="fa-solid fa-right-to-bracket"></i> Sign In';
    loginButton.disabled = false;
  } catch {
    loginError.classList.add('show');
    loginErrorMsg.textContent = 'Unable to connect to the HMS service. Please try again when the server is available.';
  }
}
checkSetup();

async function handleLogin(event) {
  event.preventDefault();
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  loginButton.disabled = true;
  loginError.classList.remove('show');
  loginButton.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> Please wait...';
  try {
    if (needsSetup) {
      const response = await fetch(`${API_BASE}/auth/setup`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: document.getElementById('setupName').value.trim(), email, password })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Unable to create admin account.');
      needsSetup = false;
    }
    const result = await Auth.login(email, password);
    if (!result.ok) throw new Error(result.msg);
    window.location.href = 'dashboard.html';
  } catch (error) {
    loginError.classList.add('show');
    loginErrorMsg.textContent = error.message || 'Unable to sign in.';
    loginButton.innerHTML = needsSetup ? '<i class="fa-solid fa-user-plus"></i> Create Admin Account' : '<i class="fa-solid fa-right-to-bracket"></i> Sign In';
    loginButton.disabled = false;
  }
}

function togglePw() {
  const input = document.getElementById('loginPassword');
  const icon = document.getElementById('pwIcon');
  input.type = input.type === 'password' ? 'text' : 'password';
  icon.className = input.type === 'text' ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
}
