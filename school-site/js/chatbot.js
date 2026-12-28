(async function initSchoolChatbot() {
  const toggleBtn = document.getElementById("schoolBotToggle");
  const panel = document.getElementById("schoolBotPanel");
  const closeBtn = document.getElementById("schoolBotClose");
  const messagesEl = document.getElementById("schoolBotMessages");
  const chipsEl = document.getElementById("schoolBotChips");
  const form = document.getElementById("schoolBotForm");
  const input = document.getElementById("schoolBotInput");

  if (!toggleBtn || !panel || !form || !input) return;

  const HIGHLIGHT_WORDS = [
    "ফলাফল",
    "শিক্ষক",
    "শিক্ষার্থী",
    "ভর্তি",
    "রেজাল্ট",
    "নোটিশ বোর্ড"
  ];

  let data = { faqs: [], quickQuestions: [], fallback: "তথ্য পাওয়া যায়নি।" };
  try {
    const res = await fetch("./school-faq.json");
    if (res.ok) data = await res.json();
  } catch (err) {
    console.error("FAQ JSON load failed:", err);
  }

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function renderHighlightedText(container, text) {
    const pattern = new RegExp(
      `(${HIGHLIGHT_WORDS.map(escapeRegExp).join("|")})`,
      "g"
    );
    const parts = String(text).split(pattern);

    parts.forEach((part) => {
      if (!part) return;
      if (HIGHLIGHT_WORDS.includes(part)) {
        const span = document.createElement("span");
        span.className = "bot-highlight";
        span.textContent = part;
        container.appendChild(span);
      } else {
        container.appendChild(document.createTextNode(part));
      }
    });
  }

  function appendMessage(text, sender = "bot") {
    if (!messagesEl) return;
    const div = document.createElement("div");
    div.className = `bot-msg ${sender}`;

    if (sender === "bot") {
      renderHighlightedText(div, text);
    } else {
      div.textContent = text;
    }

    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function findAnswer(question) {
    const q = question.trim().toLowerCase();
    if (!q) return data.fallback;

    const matches = (data.faqs || []).filter((item) =>
      (item.keywords || []).some((kw) => q.includes(String(kw).toLowerCase()))
    );

    if (!matches.length) return data.fallback;
    return matches.map((item) => item.answer).join("\n\n");
  }

  function ask(question) {
    const clean = question.trim();
    if (!clean) return;
    appendMessage(clean, "user");
    appendMessage(findAnswer(clean), "bot");
  }

  appendMessage(
    `স্বাগতম! ${data.schoolName || "বিদ্যালয়"}-এর তথ্য জানতে নিচের বাটনে চাপুন বা প্রশ্ন লিখুন।`,
    "bot"
  );

  if (chipsEl) {
    chipsEl.replaceChildren();
    (data.quickQuestions || []).forEach((q) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.textContent = q;
      chip.addEventListener("click", () => ask(q));
      chipsEl.appendChild(chip);
    });
  }

  toggleBtn.addEventListener("click", () => {
    const isOpen = panel.classList.toggle("is-open");
    toggleBtn.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) input.focus();
  });

  closeBtn?.addEventListener("click", () => {
    panel.classList.remove("is-open");
    toggleBtn.setAttribute("aria-expanded", "false");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && panel.classList.contains("is-open")) {
      panel.classList.remove("is-open");
      toggleBtn.setAttribute("aria-expanded", "false");
      toggleBtn.focus();
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    ask(input.value);
    input.value = "";
  });
})();