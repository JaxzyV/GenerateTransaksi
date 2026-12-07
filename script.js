/**
 * ============================================================================
 * KONFIGURASI LOGO KHUSUS (UPLOAD VIA KODE / FALLBACK SESI)
 * ============================================================================
 * Prioritas tampilan logo:
 * 1. Logo yang diunggah pengguna di sesi aktif (tersimpan di sessionStorage
 *    sampai tab/browser ditutup)
 * 2. `CUSTOM_LOGO_SRC` di bawah ini (path lokal "./logo.png" atau Base64)
 * 3. Inisial nama perusahaan jika keduanya kosong
 */
const CUSTOM_LOGO_SRC = "";

const SESSION_LOGO_KEY = "nest_session_logo_data";
const SESSION_LOGO_NAME_KEY = "nest_session_logo_name";
const MAX_LOGO_BYTES = 1.5 * 1024 * 1024; // Batas aman 1.5 MB untuk sessionStorage

// State Aplikasi
const state = {
  currentDoc: "nota", // 'nota' | 'bkk' | 'faktur'
  items: [],
};

// Elemen DOM Utama
const el = {
  tabs: document.querySelectorAll(".tab-btn"),
  docNumberLabel: document.getElementById("docNumberLabel"),
  docNumber: document.getElementById("docNumber"),
  docDate: document.getElementById("docDate"),
  counterpartyGroup: document.getElementById("counterpartyGroup"),
  counterpartyLabel: document.getElementById("counterpartyLabel"),
  counterpartyName: document.getElementById("counterpartyName"),
  issuerName: document.getElementById("issuerName"),
  issuerAddress: document.getElementById("issuerAddress"),
  issuerPhone: document.getElementById("issuerPhone"),
  issuerFax: document.getElementById("issuerFax"),
  issuerEmail: document.getElementById("issuerEmail"),
  buyerAddress: document.getElementById("buyerAddress"),
  buyerPhone: document.getElementById("buyerPhone"),
  buyerEmail: document.getElementById("buyerEmail"),
  logoUploadInput: document.getElementById("logoUploadInput"),
  logoSessionStatus: document.getElementById("logoSessionStatus"),
  logoFileNameText: document.getElementById("logoFileNameText"),
  clearSessionLogoBtn: document.getElementById("clearSessionLogoBtn"),
  bkkMainDesc: document.getElementById("bkkMainDesc"),
  itemsLegend: document.getElementById("itemsLegend"),
  dynamicRowsContainer: document.getElementById("dynamicRowsContainer"),
  addRowBtn: document.getElementById("addRowBtn"),
  summaryInputGroup: document.getElementById("summaryInputGroup"),
  discountAmount: document.getElementById("discountAmount"),
  docNotes: document.getElementById("docNotes"),
  signatoryGroup: document.getElementById("signatoryGroup"),
  signatoryFields: document.getElementById("signatoryFields"),
  previewViewport: document.getElementById("previewViewport"),
  paymentTerms: document.getElementById("paymentTerms"),
  previewScaleWrapper: document.getElementById("previewScaleWrapper"),
  receiptCanvas: document.getElementById("receiptCanvas"),
  downloadJpgBtn: document.getElementById("downloadJpgBtn"),
  appModal: document.getElementById("appModal"),
  modalTitle: document.getElementById("modalTitle"),
  modalMessage: document.getElementById("modalMessage"),
  modalCloseBtn: document.getElementById("modalCloseBtn"),
};

// Inisialisasi Aplikasi
document.addEventListener("DOMContentLoaded", () => {
  setDefaultDate();
  syncLogoSessionUI();
  bindEvents();
  switchDocumentType("nota");
  window.addEventListener("resize", adjustPreviewScale);
});

function setDefaultDate() {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  el.docDate.value = `${yyyy}-${mm}-${dd}`;
}

function bindEvents() {
  el.tabs.forEach((btn) => {
    btn.addEventListener("click", () => switchDocumentType(btn.dataset.doc));
  });

  if (el.logoUploadInput) {
    el.logoUploadInput.addEventListener("change", handleLogoSessionUpload);
  }

  if (el.clearSessionLogoBtn) {
    el.clearSessionLogoBtn.addEventListener("click", clearSessionLogo);
  }

  el.addRowBtn.addEventListener("click", () => {
    addItemRow();
    renderDynamicRows();
    renderPreview();
  });

  // Format pemisah ribuan otomatis pada kolom diskon
  el.discountAmount.addEventListener("input", (e) => {
    const raw = parseNumber(e.target.value);
    e.target.value = formatNumber(raw);
    renderPreview();
  });

  // Update Live Preview saat input berubah
  document.getElementById("transactionForm").addEventListener("input", (e) => {
    if (e.target.id !== "discountAmount" && e.target.id !== "logoUploadInput") {
      renderPreview();
    }
  });

  el.downloadJpgBtn.addEventListener("click", exportToJpg);
  el.modalCloseBtn.addEventListener("click", () =>
    el.appModal.classList.add("hidden"),
  );
}

// ============================================================================
// MANAJEMEN LOGO SESI BROWSER (sessionStorage)
// ============================================================================
function handleLogoSessionUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    showModal(
      "Format Tidak Didukung",
      "Silakan pilih file gambar (JPG, PNG, atau WEBP).",
    );
    event.target.value = "";
    return;
  }

  if (file.size > MAX_LOGO_BYTES) {
    showModal(
      "Ukuran File Terlalu Besar",
      "Ukuran logo maksimal 1.5 MB agar aman disimpan selama sesi browser.",
    );
    event.target.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    const dataUrl = e.target?.result;
    if (typeof dataUrl !== "string") return;

    try {
      sessionStorage.setItem(SESSION_LOGO_KEY, dataUrl);
      sessionStorage.setItem(SESSION_LOGO_NAME_KEY, file.name);
      syncLogoSessionUI();
      renderPreview();
    } catch (err) {
      showModal(
        "Penyimpanan Sesi Penuh",
        "Logo gagal disimpan untuk sesi ini. Gunakan ukuran gambar yang lebih kecil.",
      );
    }
  };
  reader.readAsDataURL(file);
}

function clearSessionLogo() {
  sessionStorage.removeItem(SESSION_LOGO_KEY);
  sessionStorage.removeItem(SESSION_LOGO_NAME_KEY);
  if (el.logoUploadInput) {
    el.logoUploadInput.value = "";
  }
  syncLogoSessionUI();
  renderPreview();
}

function syncLogoSessionUI() {
  if (!el.logoSessionStatus || !el.logoFileNameText) return;

  const savedLogo = sessionStorage.getItem(SESSION_LOGO_KEY);
  const savedName =
    sessionStorage.getItem(SESSION_LOGO_NAME_KEY) || "Logo Sesi Aktif";

  if (savedLogo) {
    el.logoFileNameText.textContent = `Aktif di sesi ini: ${savedName}`;
    el.logoSessionStatus.classList.remove("hidden");
  } else {
    el.logoFileNameText.textContent = "";
    el.logoSessionStatus.classList.add("hidden");
  }
}

function showModal(title, message) {
  el.modalTitle.textContent = title;
  el.modalMessage.textContent = message;
  el.appModal.classList.remove("hidden");
}

// Perpindahan Kategori Dokumen
function switchDocumentType(docType) {
  state.currentDoc = docType;

  el.tabs.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.doc === docType);
  });

  const fakturOnlyFields = document.querySelectorAll(".field-faktur-only");
  const bkkOnlyFields = document.querySelectorAll(".field-bkk-only");

  fakturOnlyFields.forEach((node) =>
    node.classList.toggle("hidden", docType !== "faktur"),
  );
  bkkOnlyFields.forEach((node) =>
    node.classList.toggle("hidden", docType !== "bkk"),
  );

  if (docType === "nota") {
    el.docNumberLabel.textContent = "Nomor Nota *";
    el.docNumber.placeholder = "NK-001";
    el.counterpartyLabel.textContent = "Nama Pembeli";
    el.counterpartyName.placeholder = "Pelanggan Tunai / Nama Pembeli";
    el.itemsLegend.textContent = "Rincian Barang / Jasa";
    el.summaryInputGroup.classList.remove("hidden");
    el.signatoryGroup.classList.remove("hidden");
    el.paymentTerms.required = false;
    renderSignatoryInputs("nota");
  } else if (docType === "bkk") {
    el.docNumberLabel.textContent = "BKK No. *";
    el.docNumber.placeholder = "01/BKK";
    el.counterpartyLabel.textContent = "Dibayarkan Kepada *";
    el.counterpartyName.placeholder = "Contoh: Bagian Gaji dan Upah";
    el.itemsLegend.textContent = "Rincian Akun / Nominal Pengeluaran";
    el.summaryInputGroup.classList.add("hidden");
    el.signatoryGroup.classList.remove("hidden");
    el.paymentTerms.required = false;
    renderSignatoryInputs("bkk");
  } else if (docType === "faktur") {
    el.docNumberLabel.textContent = "No. Faktur *";
    el.docNumber.placeholder = "INV-BRG-001";
    el.counterpartyLabel.textContent = "Nama Pelanggan / Perusahaan *";
    el.counterpartyName.placeholder = "Contoh: CV. Maju Bersama";
    el.itemsLegend.textContent = "Rincian Item Faktur";
    el.summaryInputGroup.classList.remove("hidden");
    el.signatoryGroup.classList.add("hidden");
    el.paymentTerms.required = true;
  }

  state.items = [];
  addItemRow();
  renderDynamicRows();
  renderPreview();
}

function renderSignatoryInputs(docType) {
  if (docType === "nota") {
    el.signatoryFields.innerHTML = `
      <div class="field">
        <label for="sig1Name">Nama Penerima</label>
        <input type="text" id="sig1Name" placeholder="( ........................ )" />
      </div>
      <div class="field">
        <label for="sig2Name">Hormat Kami (Kasir/Admin)</label>
        <input type="text" id="sig2Name" placeholder="Nama Petugas" />
      </div>
    `;
  } else if (docType === "bkk") {
    el.signatoryFields.innerHTML = `
      <div class="field">
        <label for="sig1Title">Jabatan Kolom 1</label>
        <input type="text" id="sig1Title" value="Direktur," />
      </div>
      <div class="field">
        <label for="sig1Name">Nama Pejabat Kolom 1</label>
        <input type="text" id="sig1Name" placeholder="Nama Direktur" />
      </div>
      <div class="field">
        <label for="sig2Title">Jabatan Kolom 2</label>
        <input type="text" id="sig2Title" value="Kabag. Keuangan," />
      </div>
      <div class="field">
        <label for="sig2Name">Nama Pejabat Kolom 2</label>
        <input type="text" id="sig2Name" placeholder="Nama Kabag. Keuangan" />
      </div>
      <div class="field">
        <label for="sig3Title">Jabatan Kolom 3</label>
        <input type="text" id="sig3Title" value="Dibukukan oleh," />
      </div>
      <div class="field">
        <label for="sig3Name">Nama Petugas Pembukuan</label>
        <input type="text" id="sig3Name" placeholder="Nama Petugas (Opsional)" />
      </div>
    `;
  }
}

// Manajemen Baris Dinamis
function addItemRow() {
  if (state.currentDoc === "bkk") {
    state.items.push({ desc: "", amount: 0, type: "add" });
  } else {
    state.items.push({ sku: "", desc: "", qty: 1, price: 0 });
  }
}

function removeItemRow(index) {
  if (state.items.length <= 1) {
    showModal(
      "Minimal 1 Baris",
      "Dokumen transaksi harus memiliki minimal satu baris rincian.",
    );
    return;
  }
  state.items.splice(index, 1);
  renderDynamicRows();
  renderPreview();
}

function renderDynamicRows() {
  el.dynamicRowsContainer.innerHTML = "";

  state.items.forEach((item, idx) => {
    const rowCard = document.createElement("div");
    rowCard.className = "row-card";

    if (state.currentDoc === "bkk") {
      rowCard.innerHTML = `
        <div class="row-card-header">
          <span>Baris #${idx + 1}</span>
          <button type="button" class="btn-remove-row" data-idx="${idx}">Hapus</button>
        </div>
        <div class="row-fields-grid grid-bkk">
          <div class="field">
            <label>Keterangan Rincian</label>
            <input type="text" data-idx="${idx}" data-field="desc" value="${escapeHtml(item.desc)}" placeholder="Contoh: Wages & Salaries" />
          </div>
          <div class="field">
            <label>Nominal (Rp)</label>
            <input type="text" inputmode="numeric" data-idx="${idx}" data-field="amount" value="${formatNumber(item.amount)}" placeholder="0" />
          </div>
          <div class="field">
            <label>Sifat Transaksi</label>
            <select data-idx="${idx}" data-field="type">
              <option value="add" ${item.type === "add" ? "selected" : ""}>Penambah (+)</option>
              <option value="sub" ${item.type === "sub" ? "selected" : ""}>Pengurang / Potongan (-)</option>
            </select>
          </div>
        </div>
      `;
    } else if (state.currentDoc === "faktur") {
      rowCard.innerHTML = `
        <div class="row-card-header">
          <span>Item #${idx + 1}</span>
          <button type="button" class="btn-remove-row" data-idx="${idx}">Hapus</button>
        </div>
        <div class="row-fields-grid grid-faktur">
          <div class="field">
            <label>Kode</label>
            <input type="text" data-idx="${idx}" data-field="sku" value="${escapeHtml(item.sku)}" placeholder="PRN-102" />
          </div>
          <div class="field">
            <label>Deskripsi Barang / Jasa</label>
            <input type="text" data-idx="${idx}" data-field="desc" value="${escapeHtml(item.desc)}" placeholder="Printer Kasir" />
          </div>
          <div class="field">
            <label>Qty</label>
            <input type="number" min="1" data-idx="${idx}" data-field="qty" value="${item.qty}" />
          </div>
          <div class="field">
            <label>Harga Satuan (Rp)</label>
            <input type="text" inputmode="numeric" data-idx="${idx}" data-field="price" value="${formatNumber(item.price)}" placeholder="0" />
          </div>
        </div>
      `;
    } else {
      rowCard.innerHTML = `
        <div class="row-card-header">
          <span>Item #${idx + 1}</span>
          <button type="button" class="btn-remove-row" data-idx="${idx}">Hapus</button>
        </div>
        <div class="row-fields-grid grid-nota">
          <div class="field">
            <label>Nama Barang / Jasa</label>
            <input type="text" data-idx="${idx}" data-field="desc" value="${escapeHtml(item.desc)}" placeholder="Nama Barang" />
          </div>
          <div class="field">
            <label>Qty</label>
            <input type="number" min="1" data-idx="${idx}" data-field="qty" value="${item.qty}" />
          </div>
          <div class="field">
            <label>Harga Satuan (Rp)</label>
            <input type="text" inputmode="numeric" data-idx="${idx}" data-field="price" value="${formatNumber(item.price)}" placeholder="0" />
          </div>
        </div>
      `;
    }

    el.dynamicRowsContainer.appendChild(rowCard);
  });

  // Event delegasi untuk hapus baris & perubahan nilai
  el.dynamicRowsContainer.querySelectorAll(".btn-remove-row").forEach((btn) => {
    btn.addEventListener("click", () => removeItemRow(Number(btn.dataset.idx)));
  });

  el.dynamicRowsContainer.querySelectorAll("input, select").forEach((input) => {
    input.addEventListener("input", (e) => {
      const idx = Number(e.target.dataset.idx);
      const field = e.target.dataset.field;

      if (field === "price" || field === "amount") {
        const numericVal = parseNumber(e.target.value);
        state.items[idx][field] = numericVal;
        e.target.value = formatNumber(numericVal);
      } else if (field === "qty") {
        state.items[idx][field] = Math.max(0, Number(e.target.value) || 0);
      } else {
        state.items[idx][field] = e.target.value;
      }
      renderPreview();
    });
  });
}

// ============================================================================
// RENDER LIVE PREVIEW KWITANSI
// ============================================================================
function renderPreview() {
  const logoHtml = getLogoHtml(el.issuerName.value);

  if (state.currentDoc === "bkk") {
    el.receiptCanvas.innerHTML = buildBkkHtml(logoHtml);
  } else if (state.currentDoc === "faktur") {
    el.receiptCanvas.innerHTML = buildFakturHtml(logoHtml);
  } else {
    el.receiptCanvas.innerHTML = buildNotaHtml(logoHtml);
  }

  adjustPreviewScale();
}

function getLogoHtml(companyName) {
  const sessionLogo = sessionStorage.getItem(SESSION_LOGO_KEY);
  const activeLogoSrc =
    sessionLogo || (CUSTOM_LOGO_SRC && CUSTOM_LOGO_SRC.trim());

  if (activeLogoSrc) {
    return `<img src="${activeLogoSrc}" alt="Logo" class="doc-logo" />`;
  }

  const initials = (companyName || "AK")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
  return `<div class="doc-logo-placeholder">${escapeHtml(initials || "AK")}</div>`;
}

// Template 1: Bukti Kas Keluar
function buildBkkHtml(logoHtml) {
  const issuerName = el.issuerName.value.trim() || "NAMA PERUSAHAAN";
  const issuerAddress = el.issuerAddress.value.trim() || "Alamat Perusahaan";
  const docNo = el.docNumber.value.trim() || "01/BKK";
  const paymentTerms = el.paymentTerms.value.trim() || "-";
  const dateFormatted = formatIndoDate(el.docDate.value);
  const payTo = el.counterpartyName.value.trim() || "-";
  const mainDesc = el.bkkMainDesc.value.trim();

  let total = 0;
  const rowsHtml = state.items
    .map((item) => {
      const amt = Number(item.amount) || 0;
      total += item.type === "sub" ? -amt : amt;
      const prefix = item.type === "sub" ? "-" : "";
      return `
        <tr>
          <td>${escapeHtml(item.desc || "-")}</td>
          <td class="bkk-detail-curr">Rp</td>
          <td class="bkk-detail-num">${prefix}${formatNumber(amt)}</td>
        </tr>
      `;
    })
    .join("");

  const safeTotal = Math.max(0, total);
  const terbilangText =
    safeTotal > 0
      ? `${capitalizeFirst(terbilang(safeTotal))} rupiah`
      : "Nol rupiah";

  const sig1Title = document.getElementById("sig1Title")?.value || "Direktur,";
  const sig1Name = document.getElementById("sig1Name")?.value || "";
  const sig2Title =
    document.getElementById("sig2Title")?.value || "Kabag. Keuangan,";
  const sig2Name = document.getElementById("sig2Name")?.value || "";
  const sig3Title =
    document.getElementById("sig3Title")?.value || "Dibukukan oleh,";
  const sig3Name = document.getElementById("sig3Name")?.value || "";

  return `
    <div class="bkk-top">
      <div class="bkk-brand">
        ${logoHtml}
        <div class="bkk-brand-text">
          <h2>${escapeHtml(issuerName)}</h2>
          <p>${escapeHtml(issuerAddress)}</p>
        </div>
      </div>
      <table class="bkk-meta-table">
        <tr>
          <td>BKK No.</td>
          <td>:</td>
          <td class="bkk-meta-val">${escapeHtml(docNo)}</td>
        </tr>
        <tr>
          <td>Tanggal</td>
          <td>:</td>
          <td class="bkk-meta-val">${escapeHtml(dateFormatted)}</td>
        </tr>
      </table>
    </div>

    <div class="bkk-title">BUKTI KAS KELUAR</div>

    <div class="bkk-body-box">
      <div class="bkk-row">
        <div class="bkk-label">Dibayarkan kepada</div>
        <div class="bkk-colon">:</div>
        <div class="bkk-value bkk-pay-to">${escapeHtml(payTo)}</div>
      </div>

      <div class="bkk-row">
        <div class="bkk-label">Jumlah Dibayar</div>
        <div class="bkk-colon">:</div>
        <div class="bkk-value">
          <div class="bkk-terbilang-box"><span>${escapeHtml(terbilangText)}</span></div>
        </div>
      </div>

      <div class="bkk-row" style="margin-bottom: 0;">
        <div class="bkk-label">Keterangan</div>
        <div class="bkk-colon">:</div>
        <div class="bkk-value">
          ${mainDesc ? `<div style="margin-bottom:4px;">${escapeHtml(mainDesc)}</div>` : ""}
          <table class="bkk-detail-list">${rowsHtml}</table>
          <div class="bkk-total-wrap">
            <div class="bkk-total-box">
              <span>Rp</span>
              <span>${formatNumber(safeTotal)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="bkk-signatures">
      <div>
        <div>${escapeHtml(sig1Title)}</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escapeHtml(sig1Name) || "&nbsp;"}</div>
      </div>
      <div>
        <div>${escapeHtml(sig2Title)}</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escapeHtml(sig2Name) || "&nbsp;"}</div>
      </div>
      <div>
        <div>${escapeHtml(sig3Title)}</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escapeHtml(sig3Name) || "&nbsp;"}</div>
      </div>
    </div>
  `;
}

// Template 2: Faktur
function buildFakturHtml(logoHtml) {
  const issuerName = el.issuerName.value.trim() || "NAMA PERUSAHAAN";
  const issuerAddress = el.issuerAddress.value.trim() || "Alamat Perusahaan";
  const issuerPhone = el.issuerPhone.value.trim();
  const issuerFax = el.issuerFax.value.trim();
  const issuerEmail = el.issuerEmail.value.trim();

  const buyerName = el.counterpartyName.value.trim() || "Nama Pelanggan";
  const buyerAddress = el.buyerAddress.value.trim();
  const buyerPhone = el.buyerPhone.value.trim();
  const buyerEmail = el.buyerEmail.value.trim();

  const paymentTermsText = el.paymentTerms?.value.trim() || "-";

  const docNo = el.docNumber.value.trim() || "#INV-001";
  const dateFormatted = formatIndoDate(el.docDate.value);
  const discount = parseNumber(el.discountAmount.value);
  const notes =
    el.docNotes.value.trim() ||
    "Simpan faktur ini sebagai bukti pembelian yang sah.";

  let subtotal = 0;
  const itemsHtml = state.items
    .map((item, idx) => {
      const qty = Number(item.qty) || 0;
      const price = Number(item.price) || 0;
      const rowSub = qty * price;
      subtotal += rowSub;

      return `
        <tr>
          <td class="text-center">${idx + 1}</td>
          <td class="text-center">${escapeHtml(item.sku || "-")}</td>
          <td>${escapeHtml(item.desc || "-")}</td>
          <td class="text-center">${qty}</td>
          <td class="text-right">Rp${formatNumber(price)}</td>
          <td class="text-right">Rp${formatNumber(rowSub)}</td>
        </tr>
      `;
    })
    .join("");

  const grandTotal = Math.max(0, subtotal - discount);

  return `
    <div class="faktur-header-box">
      <div class="faktur-issuer">
        ${logoHtml}
        <div>
          <h2>${escapeHtml(issuerName)}</h2>
          <p>${escapeHtml(issuerAddress)}</p>
          ${issuerPhone ? `<p>Telp. ${escapeHtml(issuerPhone)}</p>` : ""}
          ${issuerFax ? `<p>Fax. ${escapeHtml(issuerFax)}</p>` : ""}
          ${issuerEmail ? `<p style="color:#0284c7;text-decoration:underline;">${escapeHtml(issuerEmail)}</p>` : ""}
        </div>
      </div>
      <div class="faktur-title-box">FAKTUR</div>
    </div>

    <div class="faktur-subinfo">
      <div class="faktur-buyer">
        <p class="font-bold">${escapeHtml(buyerName)}</p>
        ${buyerAddress ? `<p>${escapeHtml(buyerAddress)}</p>` : ""}
        ${buyerPhone ? `<p>${escapeHtml(buyerPhone)}</p>` : ""}
        ${buyerEmail ? `<p style="color:#0284c7;text-decoration:underline;">${escapeHtml(buyerEmail)}</p>` : ""}
      </div>
      <table class="faktur-meta">
        <tr>
          <td>Tanggal:</td>
          <td>${escapeHtml(dateFormatted)}</td>
        </tr>
        <tr>
          <td>No. Faktur:</td>
          <td>${escapeHtml(docNo)}</td>
        </tr>
        <tr>
          <td>Termin pembayaran:</td>
          <td>${escapeHtml(paymentTermsText)}</td>
        </tr>
      </table>
    </div>

    <table class="faktur-table">
      <thead>
        <tr>
          <th style="width:45px;">No</th>
          <th style="width:110px;">SKU</th>
          <th>Deskripsi</th>
          <th style="width:90px;">Quantity</th>
          <th style="width:140px;">Harga Satuan</th>
          <th style="width:150px;">Subtotal</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHtml}
        <tr>
          <td colspan="3" rowspan="3" style="border-bottom:none;"></td>
          <td colspan="2" class="faktur-summary-label">Subtotal</td>
          <td class="faktur-summary-val">Rp${formatNumber(subtotal)}</td>
        </tr>
        <tr>
          <td colspan="2" class="faktur-summary-label">Diskon</td>
          <td class="faktur-summary-val">Rp${formatNumber(discount)}</td>
        </tr>
        <tr>
          <td colspan="2" class="faktur-summary-label">Total</td>
          <td class="faktur-summary-val">Rp${formatNumber(grandTotal)}</td>
        </tr>
      </tbody>
    </table>

    <div class="faktur-notes-box">
      <div class="font-bold">Keterangan:</div>
      <div style="white-space:pre-line;">${escapeHtml(notes)}</div>
    </div>
  `;
}

// Template 3: Nota Kontan (Faktur Ringkas Standar Akuntansi)
function buildNotaHtml(logoHtml) {
  const issuerName = el.issuerName.value.trim() || "NAMA TOKO / USAHA";
  const issuerAddress = el.issuerAddress.value.trim() || "Alamat Usaha";
  const docNo = el.docNumber.value.trim() || "NK-001";
  const dateFormatted = formatIndoDate(el.docDate.value);
  const buyerName = el.counterpartyName.value.trim() || "Pelanggan Tunai";
  const discount = parseNumber(el.discountAmount.value);
  const notes =
    el.docNotes.value.trim() ||
    "Nota kontan ini merupakan bukti pembayaran tunai yang sah.";

  const sig1Name = document.getElementById("sig1Name")?.value || "";
  const sig2Name = document.getElementById("sig2Name")?.value || "";

  let subtotal = 0;
  const itemsHtml = state.items
    .map((item, idx) => {
      const qty = Number(item.qty) || 0;
      const price = Number(item.price) || 0;
      const rowSub = qty * price;
      subtotal += rowSub;

      return `
        <tr>
          <td class="text-center">${idx + 1}</td>
          <td>${escapeHtml(item.desc || "-")}</td>
          <td class="text-center">${qty}</td>
          <td class="text-right">Rp ${formatNumber(price)}</td>
          <td class="text-right">Rp ${formatNumber(rowSub)}</td>
        </tr>
      `;
    })
    .join("");

  const grandTotal = Math.max(0, subtotal - discount);
  const terbilangText =
    grandTotal > 0
      ? `${capitalizeFirst(terbilang(grandTotal))} rupiah`
      : "Nol rupiah";

  return `
    <div class="nota-header">
      <div class="nota-brand">
        ${logoHtml}
        <div>
          <h2>${escapeHtml(issuerName)}</h2>
          <p>${escapeHtml(issuerAddress)}</p>
        </div>
      </div>
      <div class="nota-title-meta">
        <h3>NOTA KONTAN</h3>
        <p>No. Nota: ${escapeHtml(docNo)}</p>
        <p>Tanggal: ${escapeHtml(dateFormatted)}</p>
        <p>Kepada: ${escapeHtml(buyerName)}</p>
      </div>
    </div>

    <table class="nota-table">
      <thead>
        <tr>
          <th style="width:45px;">No</th>
          <th>Nama Barang / Jasa</th>
          <th style="width:80px;">Qty</th>
          <th style="width:150px;">Harga Satuan</th>
          <th style="width:165px;">Jumlah</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHtml}
        <tr>
          <td colspan="3" style="border:none;"></td>
          <td class="font-bold text-right">Subtotal</td>
          <td class="font-bold text-right">Rp ${formatNumber(subtotal)}</td>
        </tr>
        <tr>
          <td colspan="3" style="border:none;"></td>
          <td class="font-bold text-right">Diskon</td>
          <td class="font-bold text-right">Rp ${formatNumber(discount)}</td>
        </tr>
        <tr>
          <td colspan="3" style="border:none;"></td>
          <td class="font-bold text-right" style="background:#e0f2fe;">TOTAL TUNAI</td>
          <td class="font-bold text-right" style="background:#e0f2fe;">Rp ${formatNumber(grandTotal)}</td>
        </tr>
      </tbody>
    </table>

    <div class="nota-terbilang">
      Terbilang: # ${escapeHtml(terbilangText)} #
    </div>

    <div class="nota-footer">
      <div class="nota-notes">
        <strong>Keterangan:</strong>
        <p style="white-space:pre-line;">${escapeHtml(notes)}</p>
      </div>
      <div class="nota-sigs">
        <div>
          <div>Penerima,</div>
          <div class="sig-space"></div>
          <div class="sig-name">${escapeHtml(sig1Name) || "&nbsp;"}</div>
        </div>
        <div>
          <div>Hormat Kami,</div>
          <div class="sig-space"></div>
          <div class="sig-name">${escapeHtml(sig2Name) || "&nbsp;"}</div>
        </div>
      </div>
    </div>
  `;
}

// Penyesuaian Skala Preview agar pas di layar HP tanpa mengubah ukuran asli kanvas
function adjustPreviewScale() {
  const containerWidth = el.previewViewport.clientWidth - 16;
  const canvasWidth = 1000;
  const scale = Math.min(1, containerWidth / canvasWidth);

  el.previewScaleWrapper.style.transform = `scale(${scale})`;
  const scaledHeight = el.receiptCanvas.offsetHeight * scale;
  el.previewViewport.style.height = `${scaledHeight + 16}px`;
}

// ============================================================================
// EKSPOR & UNDUH OTOMATIS FILE JPG
// ============================================================================
async function exportToJpg() {
  if (!el.issuerName.value.trim() || !el.docNumber.value.trim()) {
    showModal(
      "Data Belum Lengkap",
      "Mohon isi minimal Nama Usaha/Perusahaan dan Nomor Dokumen sebelum mencetak.",
    );
    return;
  }

  if (state.currentDoc === "faktur" && !el.paymentTerms.value.trim()) {
    showModal(
      "Data Belum Lengkap",
      "Mohon isi Termin pembayaran terlebih dahulu sebelum mencetak Faktur.",
    );
    return;
  }

  el.downloadJpgBtn.disabled = true;
  el.downloadJpgBtn.textContent = "Memproses Gambar JPG...";

  // Reset sementara transform scale agar html2canvas merender resolusi penuh 1000px
  const prevTransform = el.previewScaleWrapper.style.transform;
  el.previewScaleWrapper.style.transform = "scale(1)";

  try {
    const canvas = await html2canvas(el.receiptCanvas, {
      scale: 2.5,
      backgroundColor: "#ffffff",
      useCORS: true,
      logging: false,
    });

    const dataUrl = canvas.toDataURL("image/jpeg", 0.95);
    const fileName = buildFileName();

    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (err) {
    showModal(
      "Gagal Mencetak",
      "Terjadi kendala saat membuat file JPG. Pastikan browser mengizinkan unduhan file.",
    );
  } finally {
    el.previewScaleWrapper.style.transform = prevTransform;
    adjustPreviewScale();
    el.downloadJpgBtn.disabled = false;
    el.downloadJpgBtn.textContent = "Cetak & Unduh JPG";
  }
}

function buildFileName() {
  const prefixMap = {
    nota: "Nota-Kontan",
    bkk: "Bukti-Kas-Keluar",
    faktur: "Faktur",
  };
  const docPrefix = prefixMap[state.currentDoc] || "Dokumen";
  const rawNumber = el.docNumber.value.trim() || "001";
  const sanitizedNumber = rawNumber.replace(/[^a-zA-Z0-9_-]/g, "-");
  return `${docPrefix}_${sanitizedNumber}.jpg`;
}

// ============================================================================
// FUNGSI BANTU (FORMAT ANGKA, TANGGAL, & TERBILANG INDONESIA)
// ============================================================================
function parseNumber(val) {
  const cleaned = String(val || "").replace(/\D/g, "");
  return cleaned ? parseInt(cleaned, 10) : 0;
}

function formatNumber(num) {
  return (Number(num) || 0).toLocaleString("id-ID");
}

function formatIndoDate(isoDate) {
  if (!isoDate) return "-";
  const months = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  const [y, m, d] = isoDate.split("-");
  if (!y || !m || !d) return isoDate;
  return `${parseInt(d, 10)} ${months[parseInt(m, 10) - 1]} ${y}`;
}

function terbilang(n) {
  const angka = [
    "",
    "satu",
    "dua",
    "tiga",
    "empat",
    "lima",
    "enam",
    "tujuh",
    "delapan",
    "sembilan",
    "sepuluh",
    "sebelas",
  ];
  n = Math.floor(Math.abs(n));

  if (n < 12) return angka[n];
  if (n < 20) return `${terbilang(n - 10)} belas`;
  if (n < 100)
    return `${terbilang(Math.floor(n / 10))} puluh ${terbilang(n % 10)}`.trim();
  if (n < 200) return `seratus ${terbilang(n - 100)}`.trim();
  if (n < 1000)
    return `${terbilang(Math.floor(n / 100))} ratus ${terbilang(n % 100)}`.trim();
  if (n < 2000) return `seribu ${terbilang(n - 1000)}`.trim();
  if (n < 1000000)
    return `${terbilang(Math.floor(n / 1000))} ribu ${terbilang(n % 1000)}`.trim();
  if (n < 1000000000)
    return `${terbilang(Math.floor(n / 1000000))} juta ${terbilang(n % 1000000)}`.trim();
  if (n < 1000000000000)
    return `${terbilang(Math.floor(n / 1000000000))} miliar ${terbilang(n % 1000000000)}`.trim();
  return `${terbilang(Math.floor(n / 1000000000000))} triliun ${terbilang(n % 1000000000000)}`.trim();
}

function capitalizeFirst(str) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
