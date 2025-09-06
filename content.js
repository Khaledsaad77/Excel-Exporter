(() => {
  if (window.__exportTablesInjected) return;
  window.__exportTablesInjected = true;

  // ====== إضافة ستايل العداد والرسالة ======
  if (!document.getElementById("customLoaderStyle")) {
    const style = document.createElement("style");
    style.id = "customLoaderStyle";
    style.textContent = `
      .overlay-loader {
        position: fixed;
        top: 0; left: 0;
        width: 100%; height: 100%;
        background: rgba(0,0,0,0.3);
        backdrop-filter: blur(6px);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 99999;
        flex-direction: column;
        color: #fff;
        font-family: sans-serif;
      }
      .spinner {
        border: 6px solid rgba(255,255,255,0.2);
        border-top: 6px solid #ffeb3b;
        border-radius: 50%;
        width: 60px; height: 60px;
        animation: spin 1s linear infinite;
        margin-bottom: 15px;
      }
      @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
      .glass-popup {
        position: fixed;
        top: 50%; left: 50%;
        transform: translate(-50%, -50%);
        background: rgba(32, 240, 4, 0.41);
        backdrop-filter: blur(12px);
        padding: 20px 30px;
        border-radius: 16px;
        color: #000;
        font-size: 18px;
        font-weight: bold;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
        z-index: 100000;
        opacity: 0;
        transition: opacity 0.4s ease;
      }
      .glass-popup.show {
        opacity: 1;
      }
    `;
    document.head.appendChild(style);
  }

  // ====== نافذة إدخال اسم الملف واختيار نوع التصدير ======
  function promptExportOptions() {
    return new Promise((resolve) => {
      const container = document.createElement("div");
      container.style.cssText = `
        position: fixed;
        top: 50%; left: 50%;
        transform: translate(-50%, -50%);
        background: rgba(0,0,0,0.6);
        backdrop-filter: blur(10px);
        padding: 20px;
        border-radius: 16px;
        z-index: 100001;
        color: #fff;
        font-family: sans-serif;
        box-shadow: 0 0 30px rgba(0,0,0,0.5);
        width: 300px;
      `;

      container.innerHTML = `
        <div style="margin-bottom: 10px; font-size: 16px; font-weight: bold;">📁 اسم الملف</div>
        <input type="text" id="fileNameInput" placeholder="مثال: أول ثانوي" style="width: 100%; padding: 8px; margin-bottom: 10px; border-radius: 8px; border: none;" />
        <div style="margin-bottom: 10px; font-size: 16px; font-weight: bold;">📊 نوع التصدير</div>
        <select id="exportMode" style="width: 100%; padding: 8px; border-radius: 8px; border: none; margin-bottom: 10px;">
          <option value="current">الجدول الحالي فقط</option>
          <option value="all">جميع الجداول</option>
        </select>
        <button id="confirmExportBtn" style="padding: 10px 20px; border: none; border-radius: 8px; background: #ffeb3b; color: #000; font-weight: bold; cursor: pointer;">تأكيد</button>
      `;

      document.body.appendChild(container);

      const input = document.getElementById("fileNameInput");
      const mode = document.getElementById("exportMode");
      const confirmBtn = document.getElementById("confirmExportBtn");

      function confirm() {
        let fileName = input.value.trim();
        if (!fileName) fileName = "tables";
        if (!fileName.endsWith(".xlsx")) fileName += ".xlsx";
        const exportMode = mode.value;
        container.remove();
        resolve({ fileName, exportMode });
      }

      confirmBtn.addEventListener("click", confirm);
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") confirm();
      });
    });
  }

  // ====== دوال العرض والإخفاء ======
  function showLoader(message = "جارٍ التحميل...") {
    if (document.getElementById("overlayLoader")) return;
    const overlay = document.createElement("div");
    overlay.className = "overlay-loader";
    overlay.id = "overlayLoader";

    const spinner = document.createElement("div");
    spinner.className = "spinner";

    const text = document.createElement("div");
    text.textContent = message;

    overlay.appendChild(spinner);
    overlay.appendChild(text);
    document.body.appendChild(overlay);
  }

  function hideLoader() {
    const overlay = document.getElementById("overlayLoader");
    if (overlay) overlay.remove();
  }

  function showGlassPopup(message) {
    const popup = document.createElement("div");
    popup.className = "glass-popup";
    popup.textContent = message;
    document.body.appendChild(popup);

    setTimeout(() => popup.classList.add("show"), 50);
    setTimeout(() => {
      popup.classList.remove("show");
      setTimeout(() => popup.remove(), 400);
    }, 3000);
  }

  // ====== دالة التصدير ======
  async function exportTablesToExcel() {
    const { fileName, exportMode } = await promptExportOptions();
    showLoader("جارٍ تصدير البيانات...");

    const table = document.querySelector("table");
    if (!table) {
      hideLoader();
      showGlassPopup("❌ لم يتم العثور على جدول.");
      return;
    }

    const seenRows = new Set();
    const allRows = [];
    let headerTaken = false;

    function getCurrentPageRows() {
      const rows = [];
      if (!headerTaken) {
        const header = Array.from(table.querySelectorAll("thead tr")).map(
          (row) => Array.from(row.cells).map((cell) => cell.innerText.trim())
        );
        rows.push(...header);
        headerTaken = true;
      }

      const bodyRows = Array.from(table.querySelectorAll("tbody tr")).map(
        (row) => Array.from(row.cells).map((cell) => cell.innerText.trim())
      );

      bodyRows.forEach((rowArr) => {
        const rowKey = rowArr.join("|");
        if (!seenRows.has(rowKey)) {
          seenRows.add(rowKey);
          rows.push(rowArr);
        }
      });

      return rows;
    }

    function clickNextPage() {
      const nextBtn = document.querySelector(
        ".paginate_button.next:not(.disabled)"
      );
      if (nextBtn) {
        nextBtn.click();
        return true;
      }
      return false;
    }

    if (exportMode === "current") {
      allRows.push(...getCurrentPageRows());
    } else {
      allRows.push(...getCurrentPageRows());
      while (clickNextPage()) {
        await new Promise((r) => setTimeout(r, 800));
        allRows.push(...getCurrentPageRows());
      }
    }

    const tempTable = document.createElement("table");
    allRows.forEach((rowData) => {
      const tr = document.createElement("tr");
      rowData.forEach((cellData) => {
        const td = document.createElement("td");
        td.textContent = cellData;
        tr.appendChild(td);
      });
      tempTable.appendChild(tr);
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.table_to_sheet(tempTable);
    XLSX.utils.book_append_sheet(wb, ws, "Data");
    XLSX.writeFile(wb, fileName);

    hideLoader();
    showGlassPopup("✅ تم التحميل بنجاح!");
  }

  window.exportTablesToExcel = exportTablesToExcel;
})();
