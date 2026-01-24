window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'd') {
        window.dispatchEvent(new CustomEvent('add-credits', { detail: 900000 }));
    }
});