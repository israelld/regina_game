'use strict';

const gameFit = document.querySelector('.game-fit');
const gameSurface = gameFit.firstElementChild;

new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    const scale = Math.min(1, width / gameSurface.offsetWidth, height / gameSurface.offsetHeight);
    gameFit.style.setProperty('--game-scale', scale);
}).observe(gameFit);
