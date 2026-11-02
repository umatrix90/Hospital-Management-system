/** login.js — Login page behavior */

// Init DB on first load
seedDatabase();

// Redirect if already logged in
if (Auth.getSession()) window.location.href = 'dashboard.html';

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const btn = document.getElementById('loginBtn');
  btn.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> Signing in...';
  btn.disabled = true;

  try {
    const result = await Auth.login(email, password);
    if (result.ok) {
      btn.innerHTML = '<i class="fa-solid fa-check"></i> Success!';
      setTimeout(() => { window.location.href = 'dashboard.html'; }, 400);
    } else {
      document.getElementById('loginError').classList.add('show');
      document.getElementById('loginErrorMsg').textContent = result.msg;
      btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Sign In';
      btn.disabled = false;
    }
  } catch (err) {
    document.getElementById('loginError').classList.add('show');
    document.getElementById('loginErrorMsg').textContent = 'An unexpected error occurred during sign in.';
    btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Sign In';
    btn.disabled = false;
  }
}

function togglePw() {
  const inp = document.getElementById('loginPassword');
  const icon = document.getElementById('pwIcon');
  if (inp.type === 'password') {
    inp.type = 'text';
    icon.className = 'fa-solid fa-eye-slash';
  } else {
    inp.type = 'password';
    icon.className = 'fa-solid fa-eye';
  }
}

function fillDemo(email, pw) {
  document.getElementById('loginEmail').value = email;
  document.getElementById('loginPassword').value = pw;
}
