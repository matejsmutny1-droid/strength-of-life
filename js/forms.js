// Shared submission handling for the public contact and registration forms.
document.querySelectorAll('form[data-async-form]').forEach((form) => {
    const submitButton = form.querySelector('[type="submit"]');
    const status = form.querySelector('[data-form-status]');
    const originalLabel = submitButton.textContent;
    let sending = false;

    const setStatus = (message, isError = false) => {
        status.textContent = message;
        status.classList.toggle('is-error', isError);
    };

    form.querySelectorAll('[data-required-choice]').forEach((group) => {
        const choices = [...group.querySelectorAll('input[type="checkbox"]')];
        if (!choices.length) return;
        const validate = () => {
            choices[0].setCustomValidity(choices.some((choice) => choice.checked)
                ? '' : (group.dataset.choiceError || 'Vyberte aspoň jednu tréningovú skupinu.'));
        };
        group.addEventListener('change', validate);
        validate();
    });

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (sending || !form.reportValidity()) return;
        sending = true;
        submitButton.disabled = true;
        submitButton.textContent = 'Odosiela sa…';
        form.setAttribute('aria-busy', 'true');
        setStatus('Odosielam formulár…');

        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 20000);
        try {
            const response = await fetch(form.action, {
                method: 'POST',
                body: new FormData(form),
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            if (!response.ok) {
                throw new Error(response.status === 429 ? 'rate-limit' : 'submission');
            }
            window.location.assign(new URL('success.html', window.location.href).href);
        } catch (error) {
            const fallbackPhone = document.querySelector('.footer-contact a[href^="tel:"]')?.textContent.trim() || '+421 910 109 147';
            const message = error.name === 'AbortError'
                ? `Potvrdenie odoslania trvá príliš dlho. Pred opakovaním chvíľu počkajte, prípadne zavolajte na ${fallbackPhone}.`
                : error.message === 'rate-limit'
                    ? `Formulár je dočasne vyťažený. Skúste to neskôr alebo zavolajte na ${fallbackPhone}.`
                    : `Odoslanie sa nepodarilo. Vaše údaje zostali vyplnené. Skúste to znova alebo zavolajte na ${fallbackPhone}.`;
            setStatus(message, true);
            status.focus();
            sending = false;
            submitButton.disabled = false;
            submitButton.textContent = originalLabel;
        } finally {
            window.clearTimeout(timeout);
            form.removeAttribute('aria-busy');
        }
    });
});
