import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth, GoogleAuthProvider, onAuthStateChanged,
  signInWithRedirect, getRedirectResult, signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyC38LvF3UoekXOudL2jaD0S4G6669b7BLs",
  authDomain: "bloom-app-b9855.firebaseapp.com",
  projectId: "bloom-app-b9855",
  storageBucket: "bloom-app-b9855.firebasestorage.app",
  messagingSenderId: "174590281118",
  appId: "1:174590281118:web:f6df9e2d3b4e289b68c28f"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: "select_account" });

function mountAccountPanel() {
  const page = document.getElementById("page-myself");
  const hub = page && page.querySelector(".mh");
  if (!hub || document.getElementById("bloom-account-card")) return !!hub;

  const card = document.createElement("section");
  card.id = "bloom-account-card";
  card.innerHTML = `
    <div class="ba-top"><div><strong>Bloom account</strong><p id="ba-status">Guest mode · data stays on this device</p></div><span class="ba-flower">✿</span></div>
    <div id="ba-user" hidden></div>
    <button id="ba-login" type="button">Continue with Google</button>
    <button id="ba-logout" type="button" hidden>Sign out</button>
    <p class="ba-note">Sign in is optional. You can keep using Bloom without an account.</p>`;
  hub.appendChild(card);

  const style = document.createElement("style");
  style.textContent = `
    #bloom-account-card{margin:16px 0 24px;padding:16px;border:2.5px solid var(--ink);border-radius:20px;background:var(--surface);color:var(--text);box-shadow:0 3px 0 var(--ink)}
    #bloom-account-card .ba-top{display:flex;align-items:center;justify-content:space-between;gap:10px}
    #bloom-account-card strong{font:700 1.15rem "Fredoka","Nunito",sans-serif}
    #bloom-account-card p{margin:4px 0;color:var(--text-2);font-size:.82rem;line-height:1.4}
    #bloom-account-card .ba-flower{font-size:1.7rem;color:var(--primary)}
    #bloom-account-card button{width:100%;margin-top:12px;min-height:44px;border:2.5px solid var(--ink);border-radius:13px;background:var(--primary);color:var(--on);font:800 .9rem "Nunito",sans-serif;box-shadow:0 2px 0 var(--ink)}
    #bloom-account-card #ba-logout{background:var(--surface);color:var(--text)}
    #bloom-account-card .ba-note{margin-top:10px}
    #bloom-account-card #ba-user{margin-top:8px;overflow-wrap:anywhere;font-size:.86rem;font-weight:700}
  `;
  document.head.appendChild(style);

  const login = card.querySelector("#ba-login");
  const logout = card.querySelector("#ba-logout");
  const status = card.querySelector("#ba-status");
  const user = card.querySelector("#ba-user");
  login.addEventListener("click", async () => {
    login.disabled = true; login.textContent = "Opening Google…";
    try { await signInWithRedirect(auth, provider); }
    catch (err) { status.textContent = "Login failed: " + (err.message || err.code); login.disabled = false; login.textContent = "Continue with Google"; }
  });
  logout.addEventListener("click", async () => {
    logout.disabled = true;
    try { await signOut(auth); }
    catch (err) { status.textContent = "Sign out failed: " + (err.message || err.code); }
    finally { logout.disabled = false; }
  });
  onAuthStateChanged(auth, (current) => {
    if (current) {
      status.textContent = "Signed in with Google";
      user.hidden = false; user.textContent = current.displayName || current.email || "Google account";
      login.hidden = true; logout.hidden = false;
    } else {
      status.textContent = "Guest mode · data stays on this device";
      user.hidden = true; user.textContent = "";
      login.hidden = false; login.disabled = false; login.textContent = "Continue with Google"; logout.hidden = true;
    }
  });
  return true;
}

// Handle redirect return and mount after the existing classic scripts build Myself.
try { await getRedirectResult(auth); } catch (err) { console.error("Bloom Google sign-in:", err); }
if (!mountAccountPanel()) {
  const observer = new MutationObserver(() => { if (mountAccountPanel()) observer.disconnect(); });
  observer.observe(document.body, { childList: true, subtree: true });
}
