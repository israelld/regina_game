'use strict';

async function loadSidebarImages() {
    try {
        const response = await fetch('/api/config');
        if (!response.ok) return;
        const data = await response.json();
        if (!data.success || !data.config) return;

        for (const [id, key] of [
            ['imgSidebarLeft', 'sidebar_esquerda'],
            ['imgSidebarRight', 'sidebar_direita']
        ]) {
            const image = document.getElementById(id);
            const source = data.config[key];
            if (image && typeof source === 'string' && source) {
                image.src = source;
                image.style.display = 'block';
            }
        }
    } catch (error) {
        console.error('Erro ao carregar imagens laterais:', error);
    }
}
