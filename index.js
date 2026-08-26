const express = require("express");

const app = express();

app.use(express.json());

const ONESIGNAL_APP_ID = "069db71a-798c-42b0-a983-2cae7ed9fe69";

// Sunucu kontrolü
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    service: "Mislina Kurye Bildirim Backend",
    status: "ACTIVE"
  });
});

// Müşteri yeni destek talebi oluşturduğunda
app.post("/support-ticket", async (req, res) => {
  try {
    const {
      ticketId,
      customerName,
      subject
    } = req.body;

    if (!ticketId) {
      return res.status(400).json({
        success: false,
        error: "ticketId gerekli."
      });
    }

    const apiKey = process.env.ONESIGNAL_REST_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        error: "OneSignal REST API anahtarı sunucuda tanımlı değil."
      });
    }

    const payload = {
      app_id: ONESIGNAL_APP_ID,

      filters: [
        {
          field: "tag",
          key: "role",
          relation: "=",
          value: "yönetici"
        },
        {
          operator: "OR"
        },
        {
          field: "tag",
          key: "role",
          relation: "=",
          value: "sahip"
        },
        {
          operator: "OR"
        },
        {
          field: "tag",
          key: "role",
          relation: "=",
          value: "admin"
        }
      ],

      headings: {
        tr: "Yeni Destek Talebi",
        en: "New Support Ticket"
      },

      contents: {
        tr: `${customerName || "Bir kullanıcı"} yeni destek talebi oluşturdu: ${subject || "Destek Talebi"}`,
        en: "A new support ticket has been created."
      },

      data: {
        type: "SUPPORT_TICKET",
        ticketId: String(ticketId),
        targetScreen: "SUPPORT_TICKET_DETAIL"
      },

      priority: 10
    };

    const response = await fetch(
      "https://api.onesignal.com/notifications",
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          "Authorization": `Key ${apiKey}`
        },

        body: JSON.stringify(payload)
      }
    );

    const result = await response.json();

    console.log(
      "OneSignal support-ticket:",
      response.status,
      result
    );

    if (!response.ok) {
      return res.status(response.status).json({
        success: false,
        onesignal: result
      });
    }

    return res.status(200).json({
      success: true,
      message: "Yönetici bildirimi gönderildi.",
      onesignal: result
    });

  } catch (error) {

    console.error(
      "support-ticket hatası:",
      error
    );

    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Yönetici destek talebine cevap verdiğinde
app.post("/support-reply", async (req, res) => {
  try {
    const {
      ticketId,
      customerUid,
      reply
    } = req.body;

    if (!ticketId || !customerUid) {
      return res.status(400).json({
        success: false,
        error: "ticketId ve customerUid gerekli."
      });
    }

    const apiKey = process.env.ONESIGNAL_REST_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        error: "OneSignal REST API anahtarı sunucuda tanımlı değil."
      });
    }

    const payload = {
      app_id: ONESIGNAL_APP_ID,

      include_aliases: {
        external_id: [
          String(customerUid)
        ]
      },

      target_channel: "push",

      headings: {
        tr: "Destek Talebiniz Yanıtlandı",
        en: "Support Ticket Answered"
      },

      contents: {
        tr: reply
          ? String(reply).substring(0, 150)
          : "Mislina Kurye destek ekibi talebinizi yanıtladı.",

        en: "Mislina Kurye support replied to your ticket."
      },

      data: {
        type: "SUPPORT_REPLY",
        ticketId: String(ticketId),
        targetScreen: "SUPPORT_TICKET_DETAIL"
      },

      priority: 10
    };

    const response = await fetch(
      "https://api.onesignal.com/notifications",
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          "Authorization": `Key ${apiKey}`
        },

        body: JSON.stringify(payload)
      }
    );

    const result = await response.json();

    console.log(
      "OneSignal support-reply:",
      response.status,
      result
    );

    if (!response.ok) {
      return res.status(response.status).json({
        success: false,
        onesignal: result
      });
    }

    return res.status(200).json({
      success: true,
      message: "Müşteri bildirimi gönderildi.",
      onesignal: result
    });

  } catch (error) {

    console.error(
      "support-reply hatası:",
      error
    );

    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(
    `Mislina Kurye bildirim backend ${PORT} portunda çalışıyor.`
  );
});
