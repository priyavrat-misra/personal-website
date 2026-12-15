import { create } from 'asciinema-player';

const parseBoolean = (value) => value !== 'false';

const parseControls = (value) => {
    if (value === 'false') return false;
    if (value === 'auto') return 'auto';
    return true;
};

const initPlayers = () => {
    document.querySelectorAll('.asciinema-player[data-src]').forEach((el) => {
        if (el.dataset.initialized === 'true') return;
        el.dataset.initialized = 'true';

        const opts = {};
        if (el.dataset.cols) opts.cols = Number(el.dataset.cols);
        if (el.dataset.rows) opts.rows = Number(el.dataset.rows);
        if (el.dataset.autoplay !== undefined) opts.autoPlay = parseBoolean(el.dataset.autoplay);
        if (el.dataset.preload !== undefined) opts.preload = parseBoolean(el.dataset.preload);
        if (el.dataset.loop !== undefined) opts.loop = parseBoolean(el.dataset.loop);
        if (el.dataset.startAt) opts.startAt = el.dataset.startAt;
        if (el.dataset.speed) opts.speed = Number(el.dataset.speed);
        if (el.dataset.idleTimeLimit) opts.idleTimeLimit = Number(el.dataset.idleTimeLimit);
        if (el.dataset.theme) opts.theme = el.dataset.theme;
        if (el.dataset.poster) opts.poster = el.dataset.poster;
        if (el.dataset.fit) opts.fit = el.dataset.fit === 'false' ? false : el.dataset.fit;
        if (el.dataset.controls !== undefined) opts.controls = parseControls(el.dataset.controls);
        if (el.dataset.terminalFontSize) opts.terminalFontSize = el.dataset.terminalFontSize;

        create(el.dataset.src, el, opts);
    });
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPlayers);
} else {
    initPlayers();
}
