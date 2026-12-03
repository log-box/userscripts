
// ==UserScript==
// @name         YouTube - Хронология канала
// @namespace    youtube-chronology
// @version      1.1
// @match        https://www.youtube.com/*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    const validId = id => /^UC[\w-]{22}$/.test(id || '');

    async function getChannelId(videoId) {
        const player = document.getElementById('movie_player');

        const responses = [
            player?.getPlayerResponse?.(),
            window.ytInitialPlayerResponse
        ];

        for (const response of responses) {
            const details = response?.videoDetails;

            if (
                details?.videoId === videoId &&
                validId(details.channelId)
            ) {
                return details.channelId;
            }
        }

        // Резервный метод: получение HTML текущего видео
        const response = await fetch(
            `/watch?v=${encodeURIComponent(videoId)}`
        );

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const html = await response.text();

        const doc = new DOMParser().parseFromString(
            html, 'text/html'
        );

        const metaId = doc.querySelector(
            'meta[itemprop="channelId"]'
        )?.content;

        if (validId(metaId)) return metaId;

        const match = html.match(
            /"externalChannelId"\s*:\s*"(UC[\w-]{22})"/
        );

        if (match) return match[1];

        throw new Error('Идентификатор канала не найден');
    }

    function addButton() {
        if (location.pathname !== '/watch') return;
        if (document.getElementById('yt-chronology')) return;

        const owner = document.querySelector(
            'ytd-watch-metadata #owner'
        );

        if (!owner) return;

        const button = document.createElement('button');

        button.id = 'yt-chronology';
        button.textContent = 'Хронология канала';

        button.style.cssText = `
            padding: 10px 16px;
            margin: 8px;
            border: none;
            border-radius: 20px;
            background: #333;
            color: white;
            cursor: pointer;
            font-size: 14px;
        `;

        button.onclick = async () => {
            const videoId = new URLSearchParams(
                location.search
            ).get('v');

            if (!videoId) return;

            button.disabled = true;
            button.textContent = 'Поиск канала...';

            try {
                const channelId = await getChannelId(videoId);
                const playlistId = 'UU' + channelId.slice(2);

                location.href =
                    `https://www.youtube.com/watch?v=${videoId}&list=${playlistId}`;

            } catch (error) {
                console.error('[YouTube Chronology]', error);
                alert('Ошибка: ' + error.message);

            } finally {
                button.disabled = false;
                button.textContent = 'Хронология канала';
            }
        };

        owner.appendChild(button);
    }

    setInterval(addButton, 1000);
})();
