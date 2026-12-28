/*
  Sadik Exchange — Supabase admin sign-in starter
  Replace SUPABASE_PUBLISHABLE_KEY with your sb_publishable_... key.
  Never put a Supabase secret/service_role key in this file.
*/
const SUPABASE_URL = "https://myhskfshcsrxntkztikg.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_uqClB-E3wiNTvkRxrd6xuA_Oo05eClW";

const $ = (selector) => document.querySelector(selector);
let side = "buy";
let sbClient = null;

function loadSupabaseLibrary() {
  return new Promise((resolve, reject) => {
    if (window.supabase?.createClient) return resolve();
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
    script.onload = resolve;
    script.onerror = () => reject(new Error("Could not load Supabase library. Check your internet connection."));
    document.head.appendChild(script);
  });
}

async function getSupabase() {
  if (sbClient) return sbClient;
  if (!SUPABASE_PUBLISHABLE_KEY || SUPABASE_PUBLISHABLE_KEY.includes("PASTE_")) {
    throw new Error("A saka Supabase Publishable key a cikin app.js tukuna.");
  }
  await loadSupabaseLibrary();
  sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  return sbClient;
}

function ensureAdminInterface() {
  if (!document.getElementById("adminAuthModal")) {
    const modal = document.createElement("div");
    modal.id = "adminAuthModal";
    modal.className = "modal hidden";
    modal.innerHTML = `
      <div class="dialog" style="max-width:620px">
        <button class="x" id="adminClose" type="button">×</button>
        <span class="eyebrow">RESTRICTED AREA</span>
        <h2>Sadik Exchange Admin</h2>
        <form id="adminLoginForm">
          <label>Email address</label>
          <input id="adminEmail" type="email" autocomplete="username" required placeholder="Admin email">
          <label>Password</label>
          <input id="adminPassword" type="password" autocomplete="current-password" required placeholder="Admin password">
          <button class="primary full" id="adminLoginButton" type="submit">Sign in</button>
          <p id="adminMessage" class="notice" role="status" aria-live="polite"></p>
        </form>
        <div id="adminPanel" class="hidden">
          <p id="adminWelcome" class="muted"></p>
          <div class="stats">
            <div><small>Orders</small><strong id="adminOrdersCount">—</strong></div>
            <div><small>Customers</small><strong id="adminCustomersCount">—</strong></div>
            <div><small>Trading fee</small><strong>0.5%</strong></div>
          </div>
          <h3>Rate management</h3>
          <form id="rateForm">
            <label>Asset</label>
            <select id="rateAsset"><option>USDT</option><option>BTC</option><option>ETH</option><option>PI</option><option>ITL</option><option>MEC</option></select>
            <label>Currency</label>
            <select id="rateCurrency"><option>NGN</option><option>USD</option></select>
            <label>Buy rate</label><input id="buyRate" type="number" min="0.00000001" step="any" required>
            <label>Sell rate</label><input id="sellRate" type="number" min="0.00000001" step="any" required>
            <button class="primary full" type="submit">Save rates</button>
          </form>
          <h3>Current rates</h3>
          <div id="rateList" class="muted">Loading rates…</div>
          <button class="outline full" id="adminLogout" type="button">Sign out</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    $("#adminClose").addEventListener("click", () => modal.classList.add("hidden"));
    modal.addEventListener("click", e => { if (e.target === modal) modal.classList.add("hidden"); });
    $("#adminLoginForm").addEventListener("submit", adminLogin);
    $("#rateForm").addEventListener("submit", saveRate);
    $("#adminLogout").addEventListener("click", adminLogout);
  }
}

function showAdminMessage(message, isError = false) {
  const el = $("#adminMessage");
  el.textContent = message;
  el.style.color = isError ? "#b42318" : "#087443";
}

async function adminLogin(event) {
  event.preventDefault();
  const button = $("#adminLoginButton");
  button.disabled = true;
  showAdminMessage("Ana tabbatar da bayananka…");
  try {
    const client = await getSupabase();
    const { data, error } = await client.auth.signInWithPassword({
      email: $("#adminEmail").value.trim(),
      password: $("#adminPassword").value
    });
    if (error) throw error;

    const { data: roleRow, error: roleError } = await client
      .from("user_roles").select("role").eq("user_id", data.user.id).maybeSingle();
    if (roleError) throw roleError;
    if (roleRow?.role !== "admin") {
      await client.auth.signOut();
      throw new Error("Wannan account ba shi da matsayin admin.");
    }

    $("#adminLoginForm").classList.add("hidden");
    $("#adminPanel").classList.remove("hidden");
    $("#adminWelcome").textContent = `An shiga a matsayin ${data.user.email}`;
    showAdminMessage("");
    await refreshAdminData();
  } catch (error) {
    showAdminMessage(error.message || "An samu matsala wajen shiga.", true);
  } finally {
    button.disabled = false;
  }
}

async function refreshAdminData() {
  const client = await getSupabase();

  const [orders, customers, rates] = await Promise.all([
    client.from("trade_orders").select("id", { count: "exact", head: true }),
    client.from("profiles").select("id", { count: "exact", head: true }),
    client.from("asset_rates")
      .select("asset,currency,buy_rate,sell_rate,enabled")
      .order("asset")
  ]);

  $("#adminOrdersCount").textContent = orders.error ? "Error" : (orders.count ?? 0);
  $("#adminCustomersCount").textContent = customers.error ? "Error" : (customers.count ?? 0);

  const rateList = $("#rateList");

  if (rates.error) {
    rateList.textContent = "Rates error: " + rates.error.message;
  } else {
    const rows = rates.data || [];
    rateList.innerHTML = rows.length
      ? rows.map(r => `
        <div style="padding:9px 0;border-bottom:1px solid #e5e7eb">
          <b>${escapeHtml(r.asset)} / ${escapeHtml(r.currency)}</b>
          <div>Buy: ${Number(r.buy_rate).toLocaleString()} · Sell: ${Number(r.sell_rate).toLocaleString()} · ${r.enabled ? "Enabled" : "Disabled"}</div>
        </div>
      `).join("")
      : "Babu rates tukuna.";
  }

  if (orders.error) console.error("Orders:", orders.error);
  if (customers.error) console.error("Customers:", customers.error);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[ch]));
}

async function saveRate(event) {
  event.preventDefault();
  try {
    const client = await getSupabase();
    const row = {
      asset: $("#rateAsset").value,
      currency: $("#rateCurrency").value,
      buy_rate: Number($("#buyRate").value),
      sell_rate: Number($("#sellRate").value),
      enabled: true,
      updated_at: new Date().toISOString()
    };
    if (!(row.buy_rate > 0 && row.sell_rate > 0)) throw new Error("Rate dole ya fi sifili.");
    const { error } = await client.from("asset_rates").upsert(row, { onConflict: "asset,currency" });
    if (error) throw error;
    showAdminMessage("An ajiye rates cikin nasara.");
    await refreshAdminData();
  } catch (error) {
    showAdminMessage(error.message || "Ba a iya ajiye rates ba.", true);
  }
}

async function adminLogout() {
  try {
    const client = await getSupabase();
    await client.auth.signOut();
    $("#adminPanel").classList.add("hidden");
    $("#adminLoginForm").classList.remove("hidden");
    $("#adminPassword").value = "";
    showAdminMessage("An fita daga admin account.");
  } catch (error) {
    showAdminMessage(error.message || "Sign out failed.", true);
  }
}

/* Existing customer-page interactions */
document.querySelectorAll("[data-side]").forEach(button => {
  button.addEventListener("click", () => {
    side = button.dataset.side;
    document.querySelectorAll("[data-side]").forEach(item => item.classList.toggle("active", item === button));
    updateEstimate();
  });
});

function updateEstimate() {
  const amount = Number($("#amount")?.value || 0);
  const currency = $("#currency")?.value || "NGN";
  if ($("#estimate")) $("#estimate").textContent = amount > 0 ? `${currency} ${amount.toLocaleString()}` : "—";
}
$("#amount")?.addEventListener("input", updateEstimate);
$("#currency")?.addEventListener("change", updateEstimate);

$("#continueOrder")?.addEventListener("click", () => {
  if (!(Number($("#amount").value) > 0)) {
    alert("Please enter an amount greater than zero.");
    return;
  }
  $("#orderModal")?.classList.remove("hidden");
});

$("#orderForm")?.addEventListener("submit", event => {
  event.preventDefault();
  if ($("#orderResult")) {
    $("#orderResult").textContent = "Preview only: no order has been submitted or saved. Secure server-side order processing is still required.";
    $("#orderResult").classList.remove("hidden");
  }
});

ensureAdminInterface();
$("#adminOpen")?.addEventListener("click", () => {
  $("#adminAuthModal").classList.remove("hidden");
  $("#adminMessage").textContent = "";
});
document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => button.closest(".modal")?.classList.add("hidden"));
});
document.querySelectorAll(".modal").forEach(modal => {
  modal.addEventListener("click", event => {
    if (event.target === modal) modal.classList.add("hidden");
  });
});
if ($("#year")) $("#year").textContent = new Date().getFullYear();
