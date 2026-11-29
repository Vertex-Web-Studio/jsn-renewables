(function () {
  const form = document.getElementById('faqAskForm');
  const input = document.getElementById('faqAskInput');
  const submitBtn = document.getElementById('faqAskSubmit');
  const answerBox = document.getElementById('faqAnswerBox');
  const askedTitle = document.getElementById('faqAskedTitle');
  const supportBadge = document.getElementById('faqSupportBadge');
  const typedAnswer = document.getElementById('faqTypedAnswer');
  const matchedWrap = document.getElementById('faqMatchedKeywords');
  const quickChips = document.querySelectorAll('.faq-quick-chip');

  if (!form || !input || !answerBox) return;

  let typingTimer = null;

  function typeTextNaturally(el, fullText) {
    if (typingTimer) clearInterval(typingTimer);
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      el.textContent = fullText;
      return;
    }

    el.textContent = '';
    let i = 0;
    typingTimer = setInterval(() => {
      // Natural reading speed (~18ms per character)
      i += 1;
      el.textContent = fullText.slice(0, i) + (i < fullText.length ? ' ▌' : '');
      if (i >= fullText.length) {
        clearInterval(typingTimer);
        typingTimer = null;
      }
    }, 18);
  }

  async function submitQuestion(qText) {
    const question = String(qText || '').trim();
    if (question.length < 3) return;

    answerBox.classList.remove('hidden');
    askedTitle.textContent = `Q: ${question}`;
    supportBadge.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EAF6FC] text-[#009FE3]';
    supportBadge.textContent = 'Checking...';
    if (typingTimer) clearInterval(typingTimer);
    typedAnswer.textContent = 'Analyzing solar & subsidy knowledge base...';
    matchedWrap.innerHTML = '';
    if (submitBtn) submitBtn.disabled = true;

    try {
      const res = await fetch('/api/faq/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question })
      });
      const data = await res.json();

      if (!res.ok) {
        supportBadge.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700';
        supportBadge.textContent = 'Error';
        typedAnswer.textContent = data.error || 'Could not process question.';
        return;
      }

      if (data.isSupported) {
        supportBadge.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-[#008C45] border border-emerald-200';
        supportBadge.textContent = data.normalizedTopic || 'Solar & Subsidy';
      } else {
        supportBadge.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-300';
        supportBadge.textContent = 'Not Supported Question';
      }

      typeTextNaturally(typedAnswer, data.answer || '');

      const kws = Array.isArray(data.matchedKeywords) ? data.matchedKeywords : [];
      matchedWrap.textContent = '';
      if (kws.length > 0) {
        const lbl = document.createElement('span');
        lbl.className = 'text-[#64748B] font-semibold mr-1';
        lbl.textContent = 'Matched Keywords:';
        matchedWrap.appendChild(lbl);
        kws.forEach((k) => {
          const pill = document.createElement('span');
          pill.className = 'px-2 py-0.5 rounded-full bg-[#EAF6FC] text-[#06265C] font-bold border border-[#CBD5E1]';
          pill.textContent = k;
          matchedWrap.appendChild(pill);
        });
      } else {
        const none = document.createElement('span');
        none.className = 'text-amber-700 font-semibold';
        none.textContent = 'No solar or subsidy keywords matched.';
        matchedWrap.appendChild(none);
      }
    } catch (_) {
      supportBadge.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700';
      supportBadge.textContent = 'Network Error';
      typedAnswer.textContent = 'Network error. Please try again.';
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    submitQuestion(input.value);
  });

  quickChips.forEach((btn) => {
    btn.addEventListener('click', () => {
      const q = btn.dataset.faqPrompt || btn.textContent.trim();
      input.value = q;
      submitQuestion(q);
    });
  });
})();
