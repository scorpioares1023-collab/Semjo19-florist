(() => {
  "use strict";

  const cfg = window.SEMJO_CONFIG || {};
  const $ = selector => document.querySelector(selector);

  if (!(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase)) {
    $("#admin-login").classList.remove("hidden");
    $("#login-error").textContent =
      "Supabase settings are missing. Please check config.js.";
    return;
  }

  const db = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  const money = value => `${cfg.currency || "RM"} ${Number(value || 0).toFixed(2)}`;
  let allOrders = [];

  $("#login-form").addEventListener("submit", async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const button = event.currentTarget.querySelector('button[type="submit"]');
    button.disabled = true;
    $("#login-error").textContent = "";

    try {
      const { error } = await db.auth.signInWithPassword({
        email: form.get("email"),
        password: form.get("password")
      });
      if (error) throw error;
      await loadOrders();
    } catch (error) {
      $("#login-error").textContent = error.message || "Login failed.";
    } finally {
      button.disabled = false;
    }
  });

  async function loadOrders() {
    const { data: sessionData, error: sessionError } = await db.auth.getSession();
    if (sessionError) {
      $("#admin-message").textContent = sessionError.message;
      return;
    }

    if (!sessionData.session) {
      $("#admin-login").classList.remove("hidden");
      $("#admin-orders").classList.add("hidden");
      return;
    }

    $("#admin-login").classList.add("hidden");
    $("#admin-orders").classList.remove("hidden");
    $("#admin-message").textContent = "Loading orders…";

    const { data, error } = await db
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      allOrders = [];
      updateStats();
      renderOrders();
      $("#admin-message").textContent = "Unable to load orders: " + error.message;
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
    const count = status =>
      allOrders.filter(order => (order.status || "pending") === status).length;

    $("#stat-total").textContent = allOrders.length;
    $("#stat-pending").textContent = count("pending");
    $("#stat-preparing").textContent = count("preparing");
    $("#stat-ready").textContent = count("ready");
    $("#stat-completed").textContent = count("completed");
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[character]));
  }

  function getReadableItems(rawItems) {
    let items = rawItems;

    // The items column may be a JSON array or a JSON string.
    if (typeof items === "string") {
      try {
        items = JSON.parse(items);
      } catch {
        return items || "No item details";
      }
    }

    if (!Array.isArray(items)) {
      if (items && typeof items === "object") {
        items = [items];
      } else {
        return items == null || items === "" ? "No item details" : String(items);
      }
    }

    if (items.length === 0) return "No item details";

    return items.map((item, index) => {
      if (!item || typeof item !== "object") {
        return `${index + 1}. ${String(item ?? "Bouquet")}`;
      }

      const name =
        item.product_name ||
        item.name ||
        item.title ||
        item.product_title ||
        item.product ||
        item.product_id ||
        "Bouquet";

      const size = item.size || item.bouquet_size || item.variant || "";
      const quantity = Number(item.quantity ?? item.qty ?? item.count ?? 1);
      const unitPrice = Number(item.unit_price ?? item.price ?? item.unitPrice ?? 0);
      const subtotal = Number(
        item.line_total ??
        item.subtotal ??
        item.total ??
        (unitPrice * (Number.isFinite(quantity) ? quantity : 1))
      );

      const parts = [
        `${index + 1}. ${name}`,
        size ? `Size: ${size}` : "",
        `Qty: ${Number.isFinite(quantity) ? quantity : 1}`,
        unitPrice ? `Unit: ${money(unitPrice)}` : "",
        subtotal ? `Subtotal: ${money(subtotal)}` : ""
      ].filter(Boolean);

      return parts.join(" | ");
    }).join("\n");
  }

  function getOrderDetails(order) {
    const items = getReadableItems(order.items);
    return [
      `Order number: ${order.order_number || order.id || "—"}`,
      `Customer: ${order.customer_name || "—"}`,
      `Email: ${order.email || "—"}`,
      `Phone: ${order.phone || "—"}`,
      `Recipient: ${order.recipient_name || "—"}`,
      `Recipient phone: ${order.recipient_phone || "—"}`,
      `Delivery address: ${order.delivery_address || "—"}`,
      `Requested date: ${order.requested_date || "—"}`,
      `Fulfilment: ${order.fulfilment_method || "—"}`,
      `Greeting card: ${order.greeting_card_message || "—"}`,
      `Notes: ${order.notes || "—"}`,
      `Items:\n${items}`
    ].join("\n");
  }

  function renderOrders() {
    const query = ($("#order-search").value || "").trim().toLowerCase();
    const selectedStatus = $("#status-filter").value;

    const filtered = allOrders.filter(order => {
      const searchable = [
        order.order_number,
        order.customer_name,
        order.email,
        order.phone,
        order.recipient_name
      ].join(" ").toLowerCase();

      const matchesQuery = !query || searchable.includes(query);
      const matchesStatus =
        selectedStatus === "all" ||
        (order.status || "pending") === selectedStatus;

      return matchesQuery && matchesStatus;
    });

    $("#orders-body").innerHTML = filtered.length
      ? filtered.map(order => `
        <tr>
          <td>
            <strong>${escapeHtml(order.order_number || order.id)}</strong><br>
            <span class="muted">${escapeHtml(
              order.created_at ? new Date(order.created_at).toLocaleString() : ""
            )}</span>
          </td>
          <td>
            ${escapeHtml(order.customer_name)}<br>
            ${escapeHtml(order.email)}<br>
            ${escapeHtml(order.phone)}
          </td>
          <td>${escapeHtml(order.requested_date)}</td>
          <td>
            ${escapeHtml(order.fulfilment_method)}<br>
            ${escapeHtml(order.delivery_address || "Pickup")}
          </td>
          <td>${money(order.total_amount)}</td>
          <td>
            <select aria-label="Update order status" data-status="${escapeHtml(order.id)}">
              ${["pending", "confirmed", "preparing", "ready", "completed", "cancelled"]
                .map(status => `
                  <option value="${status}" ${(order.status || "pending") === status ? "selected" : ""}>
                    ${status}
                  </option>
                `).join("")}
            </select>
          </td>
          <td>
            <button class="details-button" type="button" data-detail="${escapeHtml(order.id)}">
              View details
            </button>
            <div class="order-detail hidden" id="detail-${escapeHtml(order.id)}">${escapeHtml(
              getOrderDetails(order)
            )}</div>
          </td>
        </tr>
      `).join("")
      : `<tr><td class="empty-row" colspan="7">No matching orders found.</td></tr>`;

    $("#order-count").textContent = `${filtered.length} of ${allOrders.length} order(s)`;
  }

  $("#orders-body").addEventListener("change", async event => {
    const select = event.target.closest("[data-status]");
    if (!select) return;

    const orderId = select.dataset.status;
    const newStatus = select.value;
    select.disabled = true;

    const { error } = await db
      .from("orders")
      .update({ status: newStatus })
      .eq("id", orderId);

    if (error) {
      alert("Could not update order status: " + error.message);
      await loadOrders();
      return;
    }

    const order = allOrders.find(item => String(item.id) === String(orderId));
    if (order) order.status = newStatus;
    updateStats();
    renderOrders();
  });

  $("#orders-body").addEventListener("click", event => {
    const button = event.target.closest("[data-detail]");
    if (!button) return;

    const panel = $("#detail-" + button.dataset.detail);
    if (panel) panel.classList.toggle("hidden");
  });

  $("#order-search").addEventListener("input", renderOrders);
  $("#status-filter").addEventListener("change", renderOrders);
  $("#refresh-orders").addEventListener("click", loadOrders);

  // Export a readable CSV. Each bouquet is described in plain text,
  // rather than exporting the raw JSON structure from Supabase.
  $("#export-orders").addEventListener("click", () => {
    try {
      if (!allOrders.length) {
        alert("There are no orders to export. Refresh the order list first.");
        return;
      }

      const headers = [
        "Order number",
        "Created at",
        "Customer",
        "Email",
        "Phone",
        "Requested date",
        "Fulfilment",
        "Delivery address",
        "Total",
        "Status",
        "Recipient",
        "Recipient phone",
        "Greeting card",
        "Notes",
        "Items"
      ];

      const rows = allOrders.map(order => [
        order.order_number ?? order.id ?? "",
        order.created_at ?? "",
        order.customer_name ?? "",
        order.email ?? "",
        order.phone ?? "",
        order.requested_date ?? "",
        order.fulfilment_method ?? "",
        order.delivery_address ?? "",
        order.total_amount ?? "",
        order.status ?? "pending",
        order.recipient_name ?? "",
        order.recipient_phone ?? "",
        order.greeting_card_message ?? "",
        order.notes ?? "",
        getReadableItems(order.items)
      ]);

      const csvCell = value =>
        `"${String(value ?? "").replace(/"/g, '""')}"`;

      const csv = [headers, ...rows]
        .map(row => row.map(csvCell).join(","))
        .join("\r\n");

      const blob = new Blob(["\uFEFF", csv], {
        type: "text/csv;charset=utf-8;"
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `semjo19-orders-${new Date().toISOString().slice(0, 10)}.csv`;
      link.style.display = "none";

      document.body.appendChild(link);
      link.click();
      link.remove();

      // Delay cleanup so the browser can begin the download.
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (error) {
      console.error("CSV export failed:", error);
      alert("CSV export failed. Please check the browser Console for details.");
    }
  });

  $("#logout").addEventListener("click", async () => {
    await db.auth.signOut();
    await loadOrders();
  });

  db.auth.onAuthStateChange(() => {
    loadOrders();
  });

  loadOrders();
})();
