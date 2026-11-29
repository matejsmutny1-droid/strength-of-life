export async function initContentEditor(client) {
    const form = document.getElementById('content-form');
    const select = document.getElementById('content-page');
    const container = document.getElementById('content-fields');
    const status = document.getElementById('content-status');
    const response = await fetch(new URL('content-fields.json', import.meta.url), { cache: 'no-store' });
    if (!response.ok) throw new Error('Texty stránok sa nepodarilo načítať.');
    const pages = await response.json();
    let saved = new Map();
    let currentPage = pages[0].id;
    let dirty = false;
    let busy = false;

    const message = (text, error = false) => { status.textContent = text; status.classList.toggle('error', error); };
    const definition = () => pages.find((page) => page.id === currentPage);
    const setBusy = (value) => {
        busy = value;
        form.querySelectorAll('input,textarea,button').forEach((field) => { field.disabled = value; });
        select.disabled = value;
    };
    function render() {
        container.replaceChildren();
        let group;
        for (const field of definition().fields) {
            const groupName = field.group || 'Spoločné údaje';
            if (group !== groupName) {
                const heading = document.createElement('h3');
                heading.textContent = groupName;
                container.append(heading);
                group = groupName;
            }
            const label = document.createElement('label');
            label.append(document.createTextNode(field.label));
            const input = document.createElement(field.type === 'textarea' ? 'textarea' : 'input');
            input.name = field.key;
            input.maxLength = field.max;
            input.value = saved.get(field.key)?.value ?? field.default;
            if (field.type === 'textarea') input.rows = input.value.length > 250 ? 5 : 3;
            else input.type = ['email', 'tel'].includes(field.type) ? field.type : 'text';
            if (field.type === 'instagram') { input.pattern = '@?[A-Za-z0-9._]{1,30}'; input.title = 'Používateľské meno bez odkazu, napr. strength_of_life_'; }
            if (field.type === 'tel') { input.pattern = String.raw`\+?[0-9 \(\)\-]{9,30}`; input.title = 'Telefónne číslo, napr. +421 910 109 147'; }
            if (field.key.startsWith('contact.')) input.required = true;
            label.append(input);
            if (field.help) { const help = document.createElement('small'); help.textContent = field.help; label.append(help); }
            container.append(label);
        }
        dirty = false;
    }
    async function reload() {
        const { data, error } = await client.from('site_content').select('key,value,updated_at');
        if (error) throw new Error('Uložené texty sa nepodarilo načítať. Obnovte stránku a skúste to znova.');
        saved = new Map(data.map((row) => [row.key, row]));
        render();
    }
    async function save(changes) {
        if (!changes.length) { render(); return message('Nie sú tu žiadne neuložené zmeny.'); }
        setBusy(true);
        message('Ukladám zmeny…');
        try {
            const { error } = await client.rpc('save_site_content', { p_changes: changes });
            if (error) throw new Error(error.code === '40001'
                ? 'Tieto texty medzitým zmenil iný správca. Obnovte stránku a skontrolujte najnovšiu verziu.'
                : 'Zmeny sa nepodarilo uložiť. Vyplnené texty zostali zachované. Skúste to znova.');
            await reload();
            message('Uložené. Zmeny sa zobrazia po obnovení verejnej stránky.');
        } catch (error) { message(error.message, true); status.focus(); }
        finally { setBusy(false); }
    }

    await reload();
    pages.forEach((page) => {
        const option = document.createElement('option'); option.value = page.id; option.textContent = page.label; select.append(option);
    });
    select.addEventListener('change', () => {
        if (dirty && !window.confirm('Zahodiť neuložené zmeny pred prechodom na inú stránku?')) { select.value = currentPage; return; }
        currentPage = select.value; message(''); render();
    });
    form.addEventListener('input', () => { dirty = true; message('Máte neuložené zmeny.'); });
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (busy || !form.reportValidity()) return;
        const changes = definition().fields.flatMap((field) => {
            const value = form.elements.namedItem(field.key).value.trim();
            if (value === (saved.get(field.key)?.value ?? field.default)) return [];
            return [{ key: field.key, value: value === field.default ? null : value, expected_updated_at: saved.get(field.key)?.updated_at || null }];
        });
        await save(changes);
    });
    document.getElementById('reset-content').addEventListener('click', async () => {
        if (busy || !window.confirm('Obnoviť pôvodné texty vybranej stránky? Ostatné stránky a ponuky zostanú zachované.')) return;
        const changes = definition().fields.filter((field) => saved.has(field.key)).map((field) => ({ key: field.key, value: null, expected_updated_at: saved.get(field.key).updated_at }));
        if (!changes.length) { render(); message('Pôvodné texty sú obnovené.'); return; }
        await save(changes);
    });
    return { get dirty() { return dirty || busy; }, reload, discard: render };
}
