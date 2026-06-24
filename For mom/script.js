const STORAGE_KEY = "stitchflow_orders";

const demoOrders = [
  {
    id: "ORD-001",
    customerName: "Mohamed Hafsey",
    phone: "077 123 4567",
    dressType: "Shirt and Trouser",
    orderDate: "2026-06-24",
    deliveryDate: "2026-06-30",
    totalAmount: 8500,
    notes: "Slim fit with simple collar.",
    measurements: {},
    payment: {
      totalAmount: 8500,
      advancePaid: 3000,
      balanceAmount: 5500,
      paymentMethod: "Cash",
      paymentStatus: "Pending",
      paymentDate: "2026-06-24",
      paymentNotes: ""
    },
    orderStatus: "In Progress",
    statusNotes: ""
  },
  {
    id: "ORD-002",
    customerName: "Akeef",
    phone: "076 555 1200",
    dressType: "Kurta",
    orderDate: "2026-06-22",
    deliveryDate: "2026-06-27",
    totalAmount: 6500,
    notes: "White fabric, button placket.",
    measurements: {},
    payment: {
      totalAmount: 6500,
      advancePaid: 6500,
      balanceAmount: 0,
      paymentMethod: "Bank Transfer",
      paymentStatus: "Paid",
      paymentDate: "2026-06-22",
      paymentNotes: ""
    },
    orderStatus: "Ready",
    statusNotes: ""
  },
  {
    id: "ORD-003",
    customerName: "Nusaib",
    phone: "075 889 4400",
    dressType: "Suit",
    orderDate: "2026-06-20",
    deliveryDate: "2026-07-02",
    totalAmount: 28000,
    notes: "Two-piece suit with lining.",
    measurements: {},
    payment: {
      totalAmount: 28000,
      advancePaid: 10000,
      balanceAmount: 18000,
      paymentMethod: "Cash",
      paymentStatus: "Pending",
      paymentDate: "2026-06-20",
      paymentNotes: ""
    },
    orderStatus: "Stitched",
    statusNotes: ""
  }
];

document.addEventListener("DOMContentLoaded", () => {
  seedOrders();

  const page = document.body.dataset.page;
  if (page === "home") initHomePage();
  if (page === "add-order") initAddOrderPage();
  if (page === "order-details") initOrderDetailsPage();
  if (page === "legacy-detail") initLegacyDetailRedirect();
});

function seedOrders() {
  if (!localStorage.getItem(STORAGE_KEY)) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(demoOrders));
  }
}

function getOrders() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
}

function saveOrders(orders) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
}

function getOrderId() {
  return new URLSearchParams(window.location.search).get("id");
}

function getCurrentOrder() {
  const orderId = getOrderId();
  return getOrders().find((order) => order.id === orderId);
}

function updateOrder(orderId, changes) {
  const orders = getOrders();
  const index = orders.findIndex((order) => order.id === orderId);

  if (index === -1) return null;

  orders[index] = { ...orders[index], ...changes };
  saveOrders(orders);
  return orders[index];
}

function initHomePage() {
  const searchInput = document.querySelector("#searchInput");
  const filterButtons = document.querySelectorAll(".filter-button");
  let activeFilter = "all";

  function refresh() {
    renderOrders(searchInput.value, activeFilter);
  }

  searchInput.addEventListener("input", refresh);

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      filterButtons.forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      activeFilter = button.dataset.filter;
      refresh();
    });
  });

  refresh();
}

function renderOrders(searchTerm = "", filter = "all") {
  const list = document.querySelector("#ordersList");
  const normalizedSearch = searchTerm.trim().toLowerCase();
  const orders = getOrders().filter((order) => {
    const searchable = `${order.id} ${order.customerName} ${order.phone}`.toLowerCase();
    const matchesSearch = searchable.includes(normalizedSearch);
    const paymentStatus = getPaymentStatus(order);
    const status = order.orderStatus || "In Progress";

    const matchesFilter =
      filter === "all" ||
      (filter === "pending-payment" && paymentStatus === "Pending") ||
      (filter === "ready" && status === "Ready") ||
      (filter === "delivered" && status === "Delivered");

    return matchesSearch && matchesFilter;
  });

  if (!orders.length) {
    list.innerHTML = `
      <div class="empty-state">
        <strong>No orders found</strong>
        Try another search or add a new order.
      </div>
    `;
    return;
  }

  list.innerHTML = orders.map((order) => {
    const paymentStatus = getPaymentStatus(order);
    const status = order.orderStatus || "In Progress";

    return `
      <a class="order-card" href="order-details.html?id=${encodeURIComponent(order.id)}">
        <div class="order-top">
          <strong>${escapeHtml(order.customerName)}</strong>
          <span class="order-id">${escapeHtml(order.id)}</span>
        </div>
        <div class="order-meta">
          <span>
            ${escapeHtml(order.phone)}<br>
            ${escapeHtml(order.dressType)}
          </span>
          <span>Delivery<br><strong>${formatDate(order.deliveryDate)}</strong></span>
        </div>
        <div class="badge-row">
          <span class="badge ${paymentStatus === "Paid" ? "paid" : "pending"}">${paymentStatus}</span>
          <span class="badge ${getStatusClass(status)}">${escapeHtml(status)}</span>
        </div>
      </a>
    `;
  }).join("");
}

function initAddOrderPage() {
  const form = document.querySelector("#addOrderForm");
  const today = new Date().toISOString().slice(0, 10);
  form.elements.orderDate.value = today;

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const data = Object.fromEntries(new FormData(form).entries());
    const totalAmount = Number(data.totalAmount) || 0;
    const order = {
      id: nextOrderId(),
      customerName: data.customerName.trim(),
      phone: data.phone.trim(),
      dressType: data.dressType.trim(),
      orderDate: data.orderDate,
      deliveryDate: data.deliveryDate,
      totalAmount,
      notes: data.notes.trim(),
      measurements: {},
      payment: {
        totalAmount,
        advancePaid: 0,
        balanceAmount: totalAmount,
        paymentMethod: "Cash",
        paymentStatus: totalAmount > 0 ? "Pending" : "Paid",
        paymentDate: data.orderDate,
        paymentNotes: ""
      },
      orderStatus: "In Progress",
      statusNotes: ""
    };

    const orders = getOrders();
    orders.push(order);
    saveOrders(orders);
    showMessage("Order saved successfully");

    setTimeout(() => {
      window.location.href = `order-details.html?id=${encodeURIComponent(order.id)}`;
    }, 550);
  });
}

function initOrderDetailsPage() {
  let order = requireOrder();
  if (!order) return;

  renderSummary(order);
  initDetailTabs();
  initDetailsMeasurementForm(order);
  initDetailsPaymentForm(order);
  initDetailsStatusForm(order);
  initDetailsNotesForm(order);
}

function initLegacyDetailRedirect() {
  const orderId = getOrderId();
  const target = orderId ? `order-details.html?id=${encodeURIComponent(orderId)}` : "index.html";
  const link = document.querySelector("#detailsLink");
  if (link) link.href = target;
  window.location.replace(target);
}

function initDetailTabs() {
  const buttons = document.querySelectorAll(".tab-button");
  const panels = document.querySelectorAll(".tab-panel");

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      buttons.forEach((item) => item.classList.remove("active"));
      panels.forEach((panel) => panel.classList.remove("active"));

      button.classList.add("active");
      document.querySelector(`#${button.dataset.tab}Panel`).classList.add("active");
    });
  });
}

function initDetailsMeasurementForm(order) {
  const form = document.querySelector("#measurementForm");
  fillForm(form, order.measurements || {});

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const measurements = Object.fromEntries(new FormData(form).entries());
    updateOrder(order.id, { measurements });
    showSectionMessage("measurements", "Measurements saved successfully");
  });
}

function initDetailsPaymentForm(order) {
  const form = document.querySelector("#paymentForm");
  const payment = {
    totalAmount: order.totalAmount || 0,
    advancePaid: 0,
    balanceAmount: order.totalAmount || 0,
    paymentMethod: "Cash",
    paymentStatus: "Pending",
    paymentDate: "",
    paymentNotes: "",
    ...(order.payment || {})
  };

  fillForm(form, payment);
  updateBalance(form, { keepManualStatus: true });

  form.elements.totalAmount.addEventListener("input", () => updateBalance(form, { keepManualStatus: true }));
  form.elements.advancePaid.addEventListener("input", () => updateBalance(form, { keepManualStatus: true }));

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    updateBalance(form, { keepManualStatus: true });

    const paymentData = Object.fromEntries(new FormData(form).entries());
    paymentData.totalAmount = Number(paymentData.totalAmount) || 0;
    paymentData.advancePaid = Number(paymentData.advancePaid) || 0;
    paymentData.balanceAmount = Number(form.elements.balanceAmount.value) || 0;

    const updatedOrder = updateOrder(order.id, {
      totalAmount: paymentData.totalAmount,
      payment: paymentData
    });

    if (updatedOrder) renderSummary(updatedOrder);
    showSectionMessage("payment", "Payment updated successfully");
  });
}

function initDetailsStatusForm(order) {
  const form = document.querySelector("#statusForm");
  const currentStatus = order.orderStatus || "In Progress";
  const statusInput = form.querySelector(`[name="orderStatus"][value="${currentStatus}"]`);
  if (statusInput) statusInput.checked = true;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    const updatedOrder = updateOrder(order.id, {
      orderStatus: data.orderStatus || "In Progress"
    });

    if (updatedOrder) renderSummary(updatedOrder);
    showSectionMessage("status", "Status updated successfully");
  });
}

function initDetailsNotesForm(order) {
  const form = document.querySelector("#notesForm");
  fillForm(form, {
    notes: order.notes || "",
    specialInstructions: order.specialInstructions || order.statusNotes || ""
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    updateOrder(order.id, {
      notes: data.notes || "",
      specialInstructions: data.specialInstructions || ""
    });
    showSectionMessage("notes", "Notes saved successfully");
  });
}

function requireOrder() {
  const order = getCurrentOrder();
  if (!order) {
    document.querySelector(".app-shell").innerHTML = `
      <section class="empty-state">
        <strong>Order not found</strong>
        This order may have been removed.
        <br><br>
        <a class="primary-button" href="index.html">Back to Orders</a>
      </section>
    `;
    return null;
  }
  return order;
}

function renderSummary(order) {
  const summary = document.querySelector("#orderSummary");
  const paymentStatus = getPaymentStatus(order);
  const status = order.orderStatus || "In Progress";
  summary.innerHTML = `
    <h2>${escapeHtml(order.customerName)}</h2>
    <div class="summary-grid">
      <span>Order ID <strong>${escapeHtml(order.id)}</strong></span>
      <span>Dress type <strong>${escapeHtml(order.dressType)}</strong></span>
      <span>Phone <strong>${escapeHtml(order.phone)}</strong></span>
      <span>Delivery <strong>${formatDate(order.deliveryDate)}</strong></span>
    </div>
    <div class="badge-row">
      <span class="badge ${paymentStatus === "Paid" ? "paid" : "pending"}">${paymentStatus}</span>
      <span class="badge ${getStatusClass(status)}">${escapeHtml(status)}</span>
    </div>
  `;
}

function updateBalance(form, options = {}) {
  const total = Number(form.elements.totalAmount.value) || 0;
  const advance = Number(form.elements.advancePaid.value) || 0;
  const balance = Math.max(total - advance, 0);
  const hint = document.querySelector("#balanceHint");

  form.elements.balanceAmount.value = balance;
  if (!options.keepManualStatus) {
    form.elements.paymentStatus.value = balance <= 0 ? "Paid" : "Pending";
  }

  if (hint) {
    hint.textContent = balance <= 0
      ? "Balance is clear. You can mark this payment as Paid."
      : `Pending balance: LKR ${balance.toLocaleString("en-LK")}`;
    hint.className = balance <= 0 ? "hint-text success" : "hint-text pending";
  }
}

function fillForm(form, values) {
  Object.entries(values).forEach(([key, value]) => {
    if (form.elements[key] && value !== undefined && value !== null) {
      form.elements[key].value = value;
    }
  });
}

function nextOrderId() {
  const orders = getOrders();
  const maxNumber = orders.reduce((max, order) => {
    const match = String(order.id).match(/ORD-(\d+)/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `ORD-${String(maxNumber + 1).padStart(3, "0")}`;
}

function getPaymentStatus(order) {
  if (order.payment && order.payment.paymentStatus) return order.payment.paymentStatus;
  return Number(order.payment?.balanceAmount || order.totalAmount || 0) <= 0 ? "Paid" : "Pending";
}

function getStatusClass(status) {
  if (status === "Delivered") return "delivered";
  if (status === "Ready") return "ready";
  if (status === "Stitched") return "stitched";
  return "progress";
}

function showMessage(text) {
  const message = document.querySelector("#message");
  if (!message) return;

  message.textContent = text;
  setTimeout(() => {
    message.textContent = "";
  }, 2500);
}

function showSectionMessage(section, text) {
  const message = document.querySelector(`[data-message="${section}"]`);
  if (!message) return;

  message.textContent = text;
  setTimeout(() => {
    message.textContent = "";
  }, 2500);
}

function formatDate(value) {
  if (!value) return "Not set";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-LK", {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
