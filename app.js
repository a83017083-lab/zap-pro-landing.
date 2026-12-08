(() => {
  const form = document.getElementById("creator-form");
  const fileInput = document.getElementById("video-file");
  const uploadZone = document.getElementById("upload-zone");
  const uploadTitle = document.getElementById("upload-title");
  const uploadHelp = document.getElementById("upload-help");
  const filePill = document.getElementById("file-pill");
  const submitBtn = document.getElementById("submit-btn");
  const statusEl = document.getElementById("form-status");
  const resultsPanel = document.getElementById("results-panel");
  const resultGrid = document.getElementById("result-grid");

  document.getElementById("year").textContent = new Date().getFullYear();

  const nav = document.getElementById("main-nav");
  const updateNav = () => nav.classList.toggle("scrolled", window.scrollY > 45);
  window.addEventListener("scroll", updateNav, { passive: true });
  updateNav();

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("show");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

  const setStatus = (message, type = "") => {
    statusEl.textContent = message;
    statusEl.className = `form-status ${type}`.trim();
  };

  const formatBytes = (bytes) => {
    if (!Number.isFinite(bytes)) return "";
    const units = ["B", "KB", "MB", "GB"];
    let value = bytes, unit = 0;
    while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit++; }
    return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
  };

  const showSelectedFile = () => {
    const file = fileInput.files?.[0];
    if (!file) {
      uploadTitle.innerHTML = 'Drop your video here or <u>browse files</u>';
      uploadHelp.textContent = "Video file required · MP4, MOV or other supported video formats";
      filePill.hidden = true;
      filePill.textContent = "";
      return;
    }
    uploadTitle.textContent = file.name;
    uploadHelp.textContent = `${formatBytes(file.size)} · Ready to upload`;
    filePill.textContent = file.type || "Video file";
    filePill.hidden = false;
  };
  fileInput.addEventListener("change", showSelectedFile);

  ["dragenter", "dragover"].forEach((eventName) => uploadZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    uploadZone.classList.add("dragover");
  }));
  ["dragleave", "drop"].forEach((eventName) => uploadZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    uploadZone.classList.remove("dragover");
  }));
  uploadZone.addEventListener("drop", (event) => {
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      const transfer = new DataTransfer();
      transfer.items.add(file);
      fileInput.files = transfer.files;
      showSelectedFile();
    }
  });

  const normalizeName = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const findValue = (obj, aliases) => {
    if (!obj || typeof obj !== "object") return undefined;
    const entries = Object.entries(obj);
    for (const alias of aliases) {
      const found = entries.find(([key]) => normalizeName(key) === normalizeName(alias));
      if (found && found[1] != null && found[1] !== "") return found[1];
    }
    return undefined;
  };

  const saveBlob = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };

  const base64ToBlob = (encoded, mime = "application/pdf") => {
    const clean = String(encoded).includes(",") ? String(encoded).split(",").pop() : String(encoded);
    const binary = atob(clean.replace(/\s/g, ""));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  };

  const downloadFromValue = async (value, fallbackName) => {
    if (!value) return null;
    if (value instanceof Blob) return { blob: value, filename: fallbackName };
    if (typeof value === "object") {
      const url = value.url || value.href || value.download_url || value.downloadUrl;
      const base64 = value.base64 || value.data_base64 || value.dataBase64 || value.content;
      const filename = value.filename || value.fileName || value.name || fallbackName;
      const mime = value.mimeType || value.mime_type || "application/pdf";
      if (url) return { url, filename };
      if (base64 && typeof base64 === "string") return { blob: base64ToBlob(base64, mime), filename };
    }
    if (typeof value === "string") {
      if (/^https?:\/\//i.test(value)) return { url: value, filename: fallbackName };
      if (/^(data:application\/pdf;base64,)/i.test(value) || /^[A-Za-z0-9+/=\s]{300,}$/.test(value)) {
        return { blob: base64ToBlob(value), filename: fallbackName };
      }
    }
    return null;
  };

  const pdfDefinitions = [
    {
      title: "Viral Scripts PDF",
      subtitle: "3 Viral Reel Scripts + Hooks & Captions",
      aliases: ["viral_scripts_pdf", "viralScriptsPdf", "script_pdf", "scriptPdf", "scripts_pdf", "scriptsPdf", "viral_script_pdf", "viralScriptPdf", "full_script_pdf", "Full_Script.pdf"]
    },
    {
      title: "Production & Editing Guide",
      subtitle: "Shot-by-Shot Mobile Filming & Editing Blueprint",
      aliases: ["production_guide_pdf", "productionGuidePdf", "editing_guide_pdf", "editingGuidePdf", "guide_pdf", "guidePdf", "production_pdf", "productionPdf", "full_guide_pdf", "Production & Editing Guide"]
    }
  ];

  const extractPdfItems = async (data) => {
    const output = [];
    const pdfArray = findValue(data, ["pdfs", "files", "outputs", "documents"]);
    if (Array.isArray(pdfArray)) {
      for (const item of pdfArray) {
        const name = item?.title || item?.name || item?.filename || "Generated PDF";
        const lower = normalizeName(name);
        const kind = lower.includes("production") || lower.includes("editing") || lower.includes("guide") ? 1 : 0;
        const prepared = await downloadFromValue(item, kind === 0 ? "Viral-Scripts.pdf" : "Production-Editing-Guide.pdf");
        if (prepared) output.push({ ...prepared, ...pdfDefinitions[kind] });
      }
    }
    for (const def of pdfDefinitions) {
      const value = findValue(data, def.aliases);
      if (value) {
        const prepared = await downloadFromValue(value, def.title.replace(/[^a-z0-9]+/gi, "-") + ".pdf");
        if (prepared && !output.some((item) => item.title === def.title)) output.push({ ...prepared, ...def });
      }
    }
    return output;
  };

  const makeResultCard = (item) => {
    const card = document.createElement("article");
    card.className = "result-card";
    const icon = document.createElement("div");
    icon.className = "pdf-icon";
    icon.textContent = "PDF";
    const info = document.createElement("div");
    info.className = "result-info";
    const heading = document.createElement("h3");
    heading.textContent = item.title;
    const sub = document.createElement("p");
    sub.textContent = item.subtitle;
    info.append(heading, sub);
    const link = document.createElement("a");
    link.className = "download-btn";
    link.textContent = "Download ↓";
    if (item.blob) {
      const url = URL.createObjectURL(item.blob);
      link.href = url;
      link.download = item.filename || (item.title + ".pdf");
    } else if (item.url) {
      link.href = item.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.download = item.filename || "";
    }
    card.append(icon, info, link);
    return card;
  };

  const parseResponse = async (response) => {
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/pdf") || contentType.includes("application/octet-stream")) {
      const blob = await response.blob();
      return [{ ...pdfDefinitions[0], blob, filename: "Viral-Scripts.pdf" }];
    }
    const raw = await response.text();
    let data;
    try { data = JSON.parse(raw); }
    catch { throw new Error("Webhook response JSON format mein nahi hai. n8n ke Respond to Webhook node ka response check karein."); }
    if (data?.body && typeof data.body === "object") data = data.body;
    const files = await extractPdfItems(data);
    if (!files.length) {
      const message = data?.message || data?.error || "Webhook se PDF URLs ya PDF base64 data nahi mila.";
      throw new Error(message);
    }
    return files;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    setStatus("");
    resultsPanel.hidden = true;
    resultGrid.innerHTML = "";

    if (!form.reportValidity()) {
      setStatus("Please saare required fields complete karein.", "error");
      return;
    }
    const file = fileInput.files?.[0];
    if (!file) {
      setStatus("Video upload karna required hai.", "error");
      fileInput.focus();
      return;
    }

    const webhookUrl = window.ZAP_PRO_CONFIG?.webhookUrl;
    if (!webhookUrl || !/^https:\/\/.+/i.test(webhookUrl)) {
      setStatus("Webhook URL config.js mein set nahi hai.", "error");
      return;
    }

    const values = {
      topic: document.getElementById("topic").value.trim(),
      format: document.getElementById("format").value,
      brandVoice: document.getElementById("brand-voice").value,
      duration: document.getElementById("duration").value,
      language: document.getElementById("language").value,
      audience: document.getElementById("audience").value.trim(),
      followers: document.getElementById("followers").value
    };

    const payload = new FormData();
    // Keep both original n8n form field names and normalized aliases.
    // The duplicate video fields are intentional for compatibility with the supplied workflow.
    payload.append("Upload your Video ", file, file.name);
    payload.append("Upload_your_Video_", file, file.name);
    payload.append("What's your topic? ", values.topic);
    payload.append("Target format .", values.format);
    payload.append("Brand voice ", values.brandVoice);
    payload.append("Brand value ", values.brandVoice); // legacy workflow compatibility
    payload.append("Timing duration ", values.duration);
    payload.append("Language ", values.language);
    payload.append("Your target audience ", values.audience);
    payload.append("Current follower ", values.followers);
    payload.append("topic", values.topic);
    payload.append("target_format", values.format);
    payload.append("brand_voice", values.brandVoice);
    payload.append("duration", values.duration);
    payload.append("language", values.language);
    payload.append("target_audience", values.audience);
    payload.append("current_followers", values.followers);
    payload.append("requested_outputs", JSON.stringify(["viral_scripts", "production_guide"]));
    payload.append("output_type", "both");

    submitBtn.disabled = true;
    submitBtn.querySelector(".submit-label").textContent = "Generating your PDFs…";
    setStatus("Video submit ho gaya. AI workflow dono PDFs prepare kar raha hai — please wait.");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10 * 60 * 1000);
    try {
      const response = await fetch(webhookUrl, {
        method: "POST",
        body: payload,
        mode: "cors",
        credentials: "omit",
        signal: controller.signal
      });
      if (!response.ok) {
        const errorText = await response.text().catch(() => "");
        throw new Error(`Webhook error ${response.status}${errorText ? `: ${errorText.slice(0, 220)}` : ""}`);
      }
      const files = await parseResponse(response);
      files.forEach((item) => resultGrid.appendChild(makeResultCard(item)));
      resultsPanel.hidden = false;
      resultsPanel.scrollIntoView({ behavior: "smooth", block: "start" });
      const missing = pdfDefinitions.filter((def) => !files.some((item) => item.title === def.title));
      if (missing.length) {
        setStatus(`Response aa gaya, lekin ${missing.map((x) => x.title).join(" aur ")} ka PDF response mein nahi mila. n8n response mapping check karein.`, "error");
      } else {
        setStatus("Dono PDFs successfully receive ho gaye. Neeche se separately download karein.", "success");
      }
    } catch (error) {
      const message = error.name === "AbortError"
        ? "Request ko 10 minutes ho gaye. n8n execution aur webhook response check karein."
        : error.message || "Something went wrong while connecting to the webhook.";
      setStatus(message, "error");
    } finally {
      clearTimeout(timeout);
      submitBtn.disabled = false;
      submitBtn.querySelector(".submit-label").textContent = "Generate my PDFs";
    }
  });
})();
