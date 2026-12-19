(() => {
  const cfg = window.SEMJO_CONFIG || {};
  const $ = s => document.querySelector(s);
  if (!(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase)) {
    $("#admin-login").classList.remove("hidden");
    $("#login-error").textContent = "Supabase settings are missing from config.js.";
    return;
  }

  const db = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  const money = n => `${cfg.currency || "RM"} ${Number(n || 0).toFixed(2)}`;
  let allOrders = [];

  $("#login-form").addEventListener("submit", async e => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const button = e.currentTarget.querySelector('button[type="submit"]');
    button.disabled = true;
    $("#login-error").textContent = "";
    const { error } = await db.auth.signInWithPassword({
      email: form.get("email"), password: form.get("password")
    });
    button.disabled = false;
    if (error) { $("#login-error").textContent = error.message; return; }
    await loadOrders();
  });

  async function loadOrders() {
    const { data: { session } } = await db.auth.getSession();
    if (!session) {
      $("#admin-login").classList.remove("hidden");
      $("#admin-orders").classList.add("hidden");
      return;
    }
    $("#admin-login").classList.add("hidden");
    $("#admin-orders").classList.remove("hidden");
    $("#admin-message").textContent = "Loading orders…";

    const { data, error } = await db.from("orders").select("*").order("created_at", { ascending: false });
    if (error) {
      $("#admin-message").textContent = "Unable to load orders: " + error.message;
      allOrders = [];
      updateStats();
      renderOrders();
      return;
    }
    allOrders = data || [];
    updateStats();
    renderOrders();
    $("#admin-message").textContent = allOrders.length
      ? `Showing ${allOrders.length} order(s).`
      : "No orders yet.";
  }

  function updateStats() {
    const count = status => allOrders.filter(o => (o.status || "pending") === status).length;
    $("#stat-total").textContent = allOrders.length;
    $("#stat-pending").textContent = count("pending");
    $("#stat-preparing").textContent = count("preparing");
    $("#stat-ready").textContent = count("ready");
    $("#stat-completed").textContent = count("completed");
  }

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
      "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
    }[c]));
  }

  function details(o) {
    const itemLines = Array.isArray(o.items)
      ? o.items.map(i => `• ${i.product_name || i.name || i.product_id || "Bouquet"} (${i.size || "—"}) × ${i.quantity || i.qty || 1}`)
      : [typeof o.items === "string" ? o.items : JSON.stringify(o.items || [])];
    return [
      `Recipient: ${o.recipient_name || "—"}`,
      `Recipient phone: ${o.recipient_phone || "—"}`,
      `Greeting card: ${o.greeting_card_message || "—"}`,
      `Additional notes: ${o.notes || "—"}`,
      "Items:", ...itemLines
    ].join("\n");
  }

  function renderOrders() {
    const query = ($("#order-search").value || "").trim().toLowerCase();
    const status = $("#status-filter").value;
    const filtered = allOrders.filter(o => {
      const searchable = [o.order_number, o.customer_name, o.email, o.phone, o.recipient_name].join(" ").toLowerCase();
      return (!query || searchable.includes(query)) && (status === "all" || (o.status || "pending") === status);
    });

    $("#orders-body").innerHTML = filtered.length ? filtered.map(o => `
      <tr>
        <td><strong>${esc(o.order_number || o.id)}</strong><br><span class="muted">${esc(o.created_at ? new Date(o.created_at).toLocaleString() : "")}</span></td>
        <td>${esc(o.customer_name)}<br>${esc(o.email)}<br>${esc(o.phone)}</td>
        <td>${esc(o.requested_date)}</td>
        <td>${esc(o.fulfilment_method)}<br>${esc(o.delivery_address || "Pickup")}</td>
        <td>${money(o.total_amount)}</td>
        <td><select aria-label="Update order status" data-status="${esc(o.id)}">
          ${["pending","confirmed","preparing","ready","completed","cancelled"].map(s => `<option value="${s}" ${(o.status || "pending") === s ? "selected" : ""}>${s}</option>`).join("")}
        </select></td>
        <td><button class="details-button" type="button" data-detail="${esc(o.id)}">View details</button>
          <div class="order-detail hidden" id="detail-${esc(o.id)}">${esc(details(o))}</div></td>
      </tr>`).join("") : `<tr><td class="empty-row" colspan="7">No matching orders found.</td></tr>`;
    $("#order-count").textContent = `${filtered.length} of ${allOrders.length} order(s)`;
  }

  $("#orders-body").addEventListener("change", async e => {
    const select = e.target.closest("[data-status]");
    if (!select) return;
    select.disabled = true;
    const { error } = await db.from("orders").update({ status: select.value }).eq("id", select.dataset.status);
    if (error) { alert("Could not update status: " + error.message); await loadOrders(); return; }
    const order = allOrders.find(o => String(o.id) === select.dataset.status);
    if (order) order.status = select.value;
    updateStats();
    renderOrders();
  });

  $("#orders-body").addEventListener("click", e => {
    const button = e.target.closest("[data-detail]");
    if (!button) return;
    const panel = $("#detail-" + button.dataset.detail);
    if (panel) panel.classList.toggle("hidden");
  });

  $("#order-search").addEventListener("input", renderOrders);
  $("#status-filter").addEventListener("change", renderOrders);
  $("#refresh-orders").addEventListener("click", loadOrders);

  // Reliable CSV download: append the link and delay URL cleanup.
  $("#export-orders").addEventListener("click", () => {
    try {
      if (!allOrders.length) {
        alert("There are no orders to export. Refresh the order list first.");
        return;
      }
      const headers = [
        "Order number","Created at","Customer","Email","Phone","Requested date",
        "Fulfilment","Delivery address","Total","Status","Recipient",
        "Recipient phone","Greeting card","Notes","Items"
      ];
      const rows = allOrders.map(o => [
        o.order_number ?? o.id ?? "", o.created_at ?? "", o.customer_name ?? "",
        o.email ?? "", o.phone ?? "", o.requested_date ?? "",
        o.fulfilment_method ?? "", o.delivery_address ?? "", o.total_amount ?? "",
        o.status ?? "pending", o.recipient_name ?? "", o.recipient_phone ?? "",
        o.greeting_card_message ?? "", o.notes ?? "",
        typeof o.items === "string" ? o.items : JSON.stringify(o.items ?? [])
      ]);
      const cell = v => `"${String(v ?? "").replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;
      const csv = [headers, ...rows].map(row => row.map(cell).join(",")).join("\r\n");
      const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `semjo19-orders-${new Date().toISOString().slice(0,10)}.csv`;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (error) {
      console.error("CSV export failed:", error);
      alert("CSV export failed. Please send me the red error shown in DevTools Console.");
    }
  });

  $("#logout").addEventListener("click", async () => {
    await db.auth.signOut();
    await loadOrders();
  });
  db.auth.onAuthStateChange(() => loadOrders());
  loadOrders();
})();
