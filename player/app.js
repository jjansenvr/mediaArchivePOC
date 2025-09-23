(function () {
	/** @type {HTMLInputElement} */
	const manifestInput = document.getElementById('manifestUrl');
	/** @type {HTMLButtonElement} */
	const loadButton = document.getElementById('loadBtn');
	/** @type {HTMLVideoElement} */
	const videoElement = document.getElementById('player');
	/** @type {HTMLDivElement} */
	const errorBanner = document.getElementById('errorBanner');
	/** @type {HTMLDivElement} */
	const videoTitle = document.getElementById('videoTitle');
	/** @type {HTMLHeadingElement} */
	const videoTitleText = document.getElementById('videoTitleText');

	let player = null;
	let hls = null;

	function showError(message) {
		errorBanner.textContent = message || 'An unknown error occurred.';
		errorBanner.hidden = false;
	}

	function hideError() {
		errorBanner.hidden = true;
		errorBanner.textContent = '';
	}

	function getQueryParam(name) {
		const params = new URLSearchParams(window.location.search);
		return params.get(name);
	}

	function extractVideoTitle(url) {
		try {
			// Try to extract title from URL path
			const urlObj = new URL(url);
			const pathParts = urlObj.pathname.split('/').filter(part => part.length > 0);
			
			// Look for common video filename patterns
			let title = '';
			for (let i = pathParts.length - 1; i >= 0; i--) {
				const part = pathParts[i];
				// Skip common HLS manifest names
				if (part.includes('master') || part.includes('playlist') || part.includes('index')) {
					continue;
				}
				// Remove file extension and decode
				title = decodeURIComponent(part.replace(/\.(m3u8|ts|mp4|webm)$/i, ''));
				if (title.length > 0) {
					break;
				}
			}
			
			// If no title found, use the last meaningful path segment
			if (!title && pathParts.length > 0) {
				title = decodeURIComponent(pathParts[pathParts.length - 1]);
			}
			
			// Clean up the title
			title = title
				.replace(/[-_]/g, ' ') // Replace dashes and underscores with spaces
				.replace(/\s+/g, ' ') // Replace multiple spaces with single space
				.trim();
			
			// Capitalize first letter of each word
			title = title.replace(/\b\w/g, l => l.toUpperCase());
			
			return title || 'Video Player';
		} catch (error) {
			return 'Video Player';
		}
	}

	function showVideoTitle(title) {
		videoTitleText.textContent = title;
		videoTitle.hidden = false;
	}

	function hideVideoTitle() {
		videoTitle.hidden = true;
		videoTitleText.textContent = '';
	}

	function destroyExistingInstances() {
		try { if (player) { player.destroy(); } } catch (_) {}
		player = null;
		try { if (hls) { hls.destroy(); } } catch (_) {}
		hls = null;
		hideVideoTitle();
	}

	function uniqueSortedHeightsFromLevels(levels) {
		const heights = Array.from(new Set(levels.map(l => l && l.height).filter(Boolean)));
		heights.sort((a, b) => a - b);
		return heights;
	}

	function setupPlyrWithHls(srcUrl) {
		destroyExistingInstances();
		hideError();

		// Extract and show video title
		const videoTitle = extractVideoTitle(srcUrl);
		showVideoTitle(videoTitle);

		const plyrControls = [
			'play', 'progress', 'current-time', 'mute', 'volume', 'settings', 'pip', 'airplay', 'fullscreen'
		];

		// Extra hint to UAs; this does not enforce DRM. Real protection requires signed URLs/CloudFront OAI/headers.
		videoElement.setAttribute('controlsList', 'nodownload');
		videoElement.setAttribute('playsinline', '');
		videoElement.setAttribute('crossorigin', 'anonymous');

		if (window.Hls && window.Hls.isSupported()) {
			const hlsConfig = {
				autoStartLoad: true,
				capLevelToPlayerSize: true,
				startLevel: -1,
				maxBufferLength: 30,
				fragLoadingTimeOut: 20000,
				manifestLoadingTimeOut: 20000,
			};
			hls = new window.Hls(hlsConfig);
			hls.attachMedia(videoElement);
			hls.on(window.Hls.Events.MEDIA_ATTACHED, () => {
				hls.loadSource(srcUrl);
			});

			const plyrOptions = {
				controls: plyrControls,
				settings: ['quality', 'speed', 'loop'],
				ratio: null,
				autoplay: false,
				muted: false,
				clickToPlay: true,
				keyboard: { focused: true, global: true },
				quality: {
					default: 0, // 0 => Auto via hls.js
					options: [0],
					forced: true,
					onChange: (newQuality) => {
						if (!hls) return;
						if (Number(newQuality) === 0) {
							hls.currentLevel = -1; // Auto
							return;
						}
						const levelIndex = hls.levels.findIndex(l => l && l.height === Number(newQuality));
						if (levelIndex >= 0) {
							hls.currentLevel = levelIndex;
						}
					}
				}
			};

			hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
				const qualities = uniqueSortedHeightsFromLevels(hls.levels);
				plyrOptions.quality.options = [0, ...qualities];
				player = new window.Plyr(videoElement, plyrOptions);
			});

			hls.on(window.Hls.Events.ERROR, (_, data) => {
				if (data && data.fatal) {
					switch (data.type) {
						case window.Hls.ErrorTypes.NETWORK_ERROR:
							showError('Network error while loading the HLS stream.');
							break;
						case window.Hls.ErrorTypes.MEDIA_ERROR:
							showError('Media error encountered. Attempting recovery...');
							try { hls.recoverMediaError(); } catch (_) {}
							break;
						default:
							showError('A fatal error occurred. Reload the page.');
					}
				}
			});
		} else if (videoElement.canPlayType('application/vnd.apple.mpegurl')) {
			// Safari (and some TVs) support native HLS
			videoElement.src = srcUrl;
			player = new window.Plyr(videoElement, { controls: plyrControls });
		} else {
			// Fallback: try direct URL; some browsers may still handle it
			videoElement.src = srcUrl;
			player = new window.Plyr(videoElement, { controls: plyrControls });
		}
	}

	function handleLoad() {
		const url = (manifestInput.value || '').trim();
		if (!url) {
			showError('Please enter a valid HLS manifest URL (m3u8).');
			return;
		}
		setupPlyrWithHls(url);
		// Update query param so the page is shareable/bookmarkable
		const newUrl = new URL(window.location.href);
		newUrl.searchParams.set('src', url);
		window.history.replaceState({}, '', newUrl.toString());
	}

	// Basic right-click suppression
	document.addEventListener('contextmenu', (e) => {
		e.preventDefault();
	});

	loadButton.addEventListener('click', handleLoad);
	manifestInput.addEventListener('keydown', (e) => {
		if (e.key === 'Enter') handleLoad();
	});

	// Auto-load from ?src=
	const initialSrc = getQueryParam('src');
	if (initialSrc) {
		manifestInput.value = initialSrc;
		setupPlyrWithHls(initialSrc);
	}
})();

