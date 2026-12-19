(() => {
  "use strict";

  const cfg = window.SEMJO_CONFIG || {};
  const $ = (selector) => document.querySelector(selector);
  const currency = cfg.currency || "RM";
  const statuses = ["pending", "confirmed", "preparing", "ready", "completed", "cancelled"];

  const ready = !!(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase);
  if (!ready) {
    $("#admin-login").classList.remove("hidden");
    $("#login-error").textContent = "Configure Supabase URL and anon key in config.js first.";
    return;
  }

  const db = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  let currentOrders = [];

  const money = (value) => `${currency} ${Number(value || 0).toFixed(2)}`;

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[char]));
  }

  // This matches the actual Supabase orders.items structure:
  // product_name, size, quantity, unit_price, line_total, product_id.
  function normalizeItems(rawItems) {
    let items = rawItems;
    if (typeof items === "string") {
      try { items = JSON.parse(items); } catch (_) { return []; }
    }
    if (!Array.isArray(items)) {
      if (items && typeof items === "object") items = [items];
      else return [];
    }
    return items.map((item) => {
      if (!item || typeof item !== "object") return null;
      const quantity = Number(item.quantity ?? 1);
      const unitPrice = Number(item.unit_price ?? 0);
      const lineTotal = Number(item.line_total ?? (unitPrice * quantity));
      return {
        name: item.product_name || "Unnamed bouquet",
        size: item.size || "",
        quantity: Number.isFinite(quantity) ? quantity : 1,
        unitPrice: Number.isFinite(unitPrice) ? unitPrice : 0,
        lineTotal: Number.isFinite(lineTotal) ? lineTotal : 0
      };
    }).filter(Boolean);
  }

  function readableItems(rawItems) {
    const items = normalizeItems(rawItems);
    if (!items.length) return "No item details";
    return items.map((item) =>
      `${item.name} (${item.size || "Standard"}) × ${item.quantity} | ${money(item.unitPrice)} each | Subtotal: ${money(item.lineTotal)}`
    ).join("\n");
  }

  function itemsHtml(rawItems) {
    const items = normalizeItems(rawItems);
    if (!items.length) return '<span class="muted">No item details</span>';
    return `<ul class="admin-items-list">${items.map((item) => `
      <li>
        <strong>${escapeHtml(item.name)}</strong>
        <span>${escapeHtml(item.size || "Standard")} · Qty ${item.quantity}</span>
        <span>${money(item.unitPrice)} each · <strong>${money(item.lineTotal)}</strong></span>
      </li>`).join("")}</ul>`;
  }

  function csvCell(value) {
    const text = String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
  }

  function exportCsv() {
    if (!currentOrders.length) {
      alert("There are no orders to export.");
      return;
    }

    const headers = [
      "Order Number", "Created At", "Customer Name", "Email", "Phone",
      "Requested Date", "Fulfilment Method", "Delivery Address",
      "Items", "Total Amount", "Status", "Recipient Name",
      "Recipient Phone", "Greeting Card Message", "Notes"
    ];

    const rows = currentOrders.map((order) => [
      order.order_number || order.id,
      order.created_at ? new Date(order.created_at).toLocaleString() : "",
      order.customer_name,
      order.email,
      order.phone,
      order.requested_date,
      order.fulfilment_method,
      order.delivery_address || (order.fulfilment_method === "pickup" ? "Self pickup" : ""),
      readableItems(order.items),
      money(order.total_amount),
      order.status,
      order.recipient_name,
      order.recipient_phone,
      order.greeting_card_message,
      order.notes
    ]);

    const csv = "\uFEFF" + [headers, ...rows]
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `semjo19-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function ensureExportButton() {
    if ($("#export-orders")) return;
    const toolbar = $(".admin-toolbar");
    if (!toolbar) return;
    const actions = toolbar.querySelector("div:last-child");
    if (!actions) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "filter";
    button.id = "export-orders";
    button.textContent = "Export CSV";
    button.addEventListener("click", exportCsv);
    actions.insertBefore(button, $("#refresh-orders"));
  }

  function renderOrders(orders) {
    $("#order-count").textContent = `${orders.length} order(s)`;
    $("#admin-message").textContent = orders.length
      ? "Select a status to update an order. Use Export CSV to download the orders."
      : "No orders yet.";

    $("#orders-body").innerHTML = orders.map((order) => {
      const orderId = String(order.id);
      const detailsId = `detail-${orderId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
      const detailData = `
        <div class="order-detail-content">
          <p><strong>Order for:</strong> ${escapeHtml(order.order_for || "")}</p>
          <p><strong>Recipient:</strong> ${escapeHtml(order.recipient_name || "")}</p>
          <p><strong>Recipient phone:</strong> ${escapeHtml(order.recipient_phone || "")}</p>
          <p><strong>Items:</strong></p>
          ${itemsHtml(order.items)}
          <p><strong>Greeting card:</strong> ${escapeHtml(order.greeting_card_message || "—")}</p>
          <p><strong>Notes:</strong> ${escapeHtml(order.notes || "—")}</p>
        </div>`;

      return `<tr>
        <td><b>${escapeHtml(order.order_number || order.id)}</b><br>
          <span class="muted">${escapeHtml(order.created_at ? new Date(order.created_at).toLocaleString() : "")}</span>
        </td>
        <td>${escapeHtml(order.customer_name)}<br>${escapeHtml(order.email)}<br>${escapeHtml(order.phone)}</td>
        <td>${escapeHtml(order.requested_date)}</td>
        <td>${escapeHtml(order.fulfilment_method)}<br>${escapeHtml(order.delivery_address || "Pickup")}</td>
        <td>${money(order.total_amount)}</td>
        <td><select data-status="${escapeHtml(order.id)}">
          ${statuses.map((status) => `<option value="${status}" ${order.status === status ? "selected" : ""}>${status}</option>`).join("")}
        </select></td>
        <td><button type="button" class="details-button" data-detail="${escapeHtml(detailsId)}">View details</button>
          <div class="order-detail hidden" id="${escapeHtml(detailsId)}">${detailData}</div>
        </td>
      </tr>`;
    }).join("");
  }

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
    ensureExportButton();

    const { data, error } = await db.from("orders").select("*").order("created_at", { ascending: false });
    if (error) {
      $("#admin-message").textContent = "Unable to load orders: " + error.message + " — check that this user is listed in admin_users.";
      return;
    }

    currentOrders = data || [];
    renderOrders(currentOrders);
  }

  $("#login-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const { error } = await db.auth.signInWithPassword({
      email: form.get("email"),
      password: form.get("password")
    });
    if (error) {
      $("#login-error").textContent = error.message;
      return;
    }
    await loadOrders();
  });

  $("#orders-body").addEventListener("change", async (event) => {
    const select = event.target.closest("[data-status]");
    if (!select) return;
    const { error } = await db.from("orders")
      .update({ status: select.value })
      .eq("id", select.dataset.status);
    if (error) {
      alert("Could not update status: " + error.message);
      await loadOrders();
    }
  });

  $("#orders-body").addEventListener("click", (event) => {
    const button = event.target.closest("[data-detail]");
    if (!button) return;
    const panel = document.getElementById(button.dataset.detail);
    if (panel) panel.classList.toggle("hidden");
  });

  $("#refresh-orders").addEventListener("click", loadOrders);
  $("#logout").addEventListener("click", async () => {
    await db.auth.signOut();
    await loadOrders();
  });

  db.auth.onAuthStateChange(() => loadOrders());
  loadOrders();
})();