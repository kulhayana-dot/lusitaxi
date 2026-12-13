/* =========================================================
   ЛЮСІ ТАКСІ: усе, що ви будете змінювати, лежить ТУТ.
   ========================================================= */
window.SITE = {
  /* ---- Аналітика. Впишіть ID, коли отримаєте. Більше нічого міняти не треба. ---- */
  /* ---- Куди надсилати заявки з форми (адреса Google Apps Script). ---- */
  LEAD_ENDPOINT: "https://script.google.com/macros/s/AKfycbycxnkgG7oWS0ZgkRdqkJ0Bd9T5yblByMK8SPlCDOEu9F89oqTc0pMauIaZ0r0sVwTu/exec",

  analytics: {
    GA4_ID: "G-Z94MPQ641G",        // напр. "G-XXXXXXXXXX"
    ADS_ID: "",          // напр. "AW-123456789"
    ADS_LABELS: {        // мітки конверсій Google Ads
      call: "",
      viber: "",
      telegram: "",
      lead: ""           // заявка з форми
    }
  }
};
