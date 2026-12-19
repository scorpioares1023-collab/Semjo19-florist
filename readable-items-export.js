/*
Replace the current Export CSV click-handler in admin.js with this block.
The Items column will become human-readable, one bouquet per line.
*/
$("#export-orders").addEventListener("click", () => {
  try {
    if (!Array.isArray(allOrders) || allOrders.length === 0) {
      alert("There are no orders to export. Refresh the order list first.");
      return;
    }

    function readableItems(rawItems) {
      let items = rawItems;

      // Some database rows may store the items array as JSON text.
      if (typeof items === "string") {
        try { items = JSON.parse(items); }
        catch { return items; }
      }

      if (!Array.isArray(items)) {
        if (items && typeof items === "object") items = [items];
        else return items == null || items === "" ? "No item details" : String(items);
      }

      if (!items.length) return "No item details";

      return items.map((item, index) => {
        if (!item || typeof item !== "object") {
          return `${index + 1}. ${String(item ?? "Bouquet")}`;
        }

        const name = item.product_name || item.name || item.title ||
                     item.product_title || item.product || item.product_id || "Bouquet";
        const size = item.size || item.bouquet_size || item.variant || "";
        const qty = Number(item.quantity ?? item.qty ?? item.count ?? 1);
        const unitPrice = Number(item.unit_price ?? item.price ?? item.unitPrice ?? 0);
        const lineTotal = Number(
          item.line_total ?? item.subtotal ?? item.total ??
          (unitPrice * (Number.isFinite(qty) ? qty : 1))
        );

        const details = [
          `${index + 1}. ${name}`,
          size ? `Size: ${size}` : "",
          `Qty: ${Number.isFinite(qty) ? qty : 1}`,
          unitPrice ? `Unit: RM ${unitPrice.toFixed(2)}` : "",
          lineTotal ? `Subtotal: RM ${lineTotal.toFixed(2)}` : ""
        ].filter(Boolean);

        return details.join(" | ");
      }).join("\n");
    }

    const headers = [
      "Order number", "Created at", "Customer", "Email", "Phone",
      "Requested date", "Fulfilment", "Delivery address", "Total", "Status",
      "Recipient", "Recipient phone", "Greeting card", "Notes", "Items"
    ];

    const rows = allOrders.map(o => [
      o.order_number ?? o.id ?? "",
      o.created_at ?? "",
      o.customer_name ?? "",
      o.email ?? "",
      o.phone ?? "",
      o.requested_date ?? "",
      o.fulfilment_method ?? "",
      o.delivery_address ?? "",
      o.total_amount ?? "",
      o.status ?? "pending",
      o.recipient_name ?? "",
      o.recipient_phone ?? "",
      o.greeting_card_message ?? "",
      o.notes ?? "",
      readableItems(o.items)
    ]);

    // Quote every cell so commas, quotes and line breaks remain inside the same cell.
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
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch (error) {
    console.error("CSV export failed:", error);
    alert("CSV export failed. Please send me the red error shown in DevTools Console.");
  }
});
