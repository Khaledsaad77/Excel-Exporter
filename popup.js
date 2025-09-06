document.getElementById("exportBtn").addEventListener("click", async () => {
  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });

    // حقن مكتبة XLSX
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["xlsx.full.min.js"],
    });

    // حقن content.js
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"],
    });

    // استدعاء دالة التصدير
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        if (typeof window.exportTablesToExcel === "function") {
          window.exportTablesToExcel();
        } else {
          alert("⚠️ دالة التصدير غير متاحة. تأكد أن content.js تم تحميله.");
        }
      },
    });
  } catch (error) {
    console.error("❌ حصل خطأ أثناء التصدير:", error);
    showToast("❌ حصل خطأ أثناء التصدير");
  }
});

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}
