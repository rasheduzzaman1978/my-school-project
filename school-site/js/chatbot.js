(async function initSchoolChatbot() {
  const toggleBtn = document.getElementById("schoolBotToggle");
  const panel = document.getElementById("schoolBotPanel");
  const closeBtn = document.getElementById("schoolBotClose");
  const messagesEl = document.getElementById("schoolBotMessages");
  const chipsEl = document.getElementById("schoolBotChips");
  const form = document.getElementById("schoolBotForm");
  const input = document.getElementById("schoolBotInput");

  if (!toggleBtn || !panel || !form || !input) return;

  let data = { faqs: [], quickQuestions: [], fallback: "তথ্য পাওয়া যায়নি।" };
  try {
    const res = await fetch("./school-faq.json");
    if (res.ok) data = await res.json();
  } catch (err) {
    console.error("FAQ JSON load failed:", err);
  }

  function appendMessage(text, sender = "bot") {
    const div = document.createElement("div");
    div.className = `bot-msg ${sender}`;
    div.textContent = text;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function findAnswer(question) {
    const q = question.trim().toLowerCase();
    if (!q) return data.fallback;
    const match = (data.faqs || []).find((item) =>
      (item.keywords || []).some((kw) => q.includes(String(kw).toLowerCase()))
    );
    return match ? match.answer : data.fallback;
  }

  function ask(question) {
    const clean = question.trim();
    if (!clean) return;
    appendMessage(clean, "user");
    appendMessage(findAnswer(clean), "bot");
  }

  appendMessage(
    `স্বাগতম! ${data.schoolName || "বিদ্যালয়"}-এর তথ্য জানতে নিচের বাটনে চাপুন বা প্রশ্ন লিখুন।`,
    "bot"
  );

  (data.quickQuestions || []).forEach((q) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.textContent = q;
    chip.addEventListener("click", () => ask(q));
    chipsEl.appendChild(chip);
  });

  toggleBtn.addEventListener("click", () => {
    const isOpen = panel.classList.toggle("is-open");
    toggleBtn.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) input.focus();
  });

  closeBtn?.addEventListener("click", () => {
    panel.classList.remove("is-open");
    toggleBtn.setAttribute("aria-expanded", "false");
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    ask(input.value);
    input.value = "";
  });
})();