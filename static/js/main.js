import {
	enableClipboardButtons,
	refreshIframes,
	removePlaceholders,
	showAllHidden,
	targetBlankLinks,
	waitForGlobals
} from './helpers/domHelpers.js';
import {
	durationFormat,
	timeAgo
} from './helpers/timeHelpers.js';
import { scrollToFocus } from './helpers/scrollToHelpers.js';

import { lightbox } from './components/lightbox.js';
import { preferences } from './components/preferences.js';
import { popup } from './components/popup.js';
import { tablist } from './components/tablist.js';

// Call scripts
enableClipboardButtons();
removePlaceholders();
showAllHidden();

popup();
preferences();

// Recall for infinite scroll
durationFormat();
refreshIframes();
scrollToFocus();
tablist();
targetBlankLinks();
timeAgo();

const motionClass = document.documentElement.classList.contains("theme-reduce-motion");
const motionOK = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;

// Isotope layout
const layout = (grid, attr, item) => {
	grid.setAttribute(attr, "true");

	return new Isotope(grid, {
		percentPosition: true,
		layoutMode: "packery",
		itemSelector: `[${item}]`,
		packery: { gutter: 24 },
		...((motionClass || !motionOK) && {
			hiddenStyle: { opacity: 0 },
			visibleStyle: { opacity: 1 }
		})
	});
};

// Relayout on image load
const relayout = (container) => {
	waitForGlobals(["imagesLoaded", "Isotope"], (ImagesLoaded, Isotope) => {
		new imagesLoaded(document.body, () => {
			if (container && window.iso) {
				window.iso.layout();
			}
			document.documentElement.classList.add("loaded");
		});
	});
};

// Subgrid
const subgrids = document.querySelectorAll("[data-subgrid]");
if (subgrids.length) {
	waitForGlobals(["Isotope", "imagesLoaded"], () => {
		subgrids.forEach((grid) => {
			const sub = layout(grid, "data-subgrid", "data-subgrid-item");
			sub.on("layoutComplete", () => window.iso?.layout());
			imagesLoaded(grid, () => sub.layout());
		});
	});
}

// Main grid
const container = document.querySelector("[data-grid]");
if (container) {
	waitForGlobals(["Isotope"], (Isotope) => {
		// Isotope setup
		if (document.body.classList.contains("page-filters")) {
			window.iso = layout(container, "data-grid", "data-grid-item");
		}

		const mediaQuery = container.getAttribute("data-query") || "(min-width: 568px) and (max-height: 450px), (min-width: 768px)"

		waitForGlobals(["gsap", "ScrollTrigger"], (gsap, ScrollTrigger) => {
			gsap.registerPlugin(ScrollTrigger);
			const gmm = gsap.matchMedia();
			gmm.add(mediaQuery, () => {
				if (!window.iso) {
					window.iso = layout(container, "data-grid", "data-grid-item");
				}
			});
		});

		// Infinite scroll
		const scrollContainer = document.querySelector("[data-scroll]");
		const lightboxContainer = document.querySelector("[data-lightbox-container]");
		if (scrollContainer && lightboxContainer) {
			waitForGlobals(["InfiniteScroll", "Isotope"], (InfiniteScroll, Isotope) => {
				const scroll = new InfiniteScroll(scrollContainer, {
					button: '[data-load]',
					path: '[data-load-path]',
					append: '[data-post-append]',
					scrollThreshold: false,
					outlayer: window.iso,
					status: '.page-load-status'
				});

				const lightboxScroll = new InfiniteScroll(lightboxContainer, {
					button: '[data-load]',
					path: '[data-load-path]',
					append: '[data-lightbox-append]',
					scrollThreshold: false,
					history: false
				});

				const syncedScroll = (() => {
					let postsReady = false;
					let lightboxesReady = false;
					const callbacks = [];

					const fireIfReady = () => {
						if (postsReady && lightboxesReady) {
							postsReady = false;
							lightboxesReady = false;
							callbacks.forEach((cb) => cb());
						}
					};

					scroll.on("append", () => {
						postsReady = true;
						fireIfReady();
					});

					lightboxScroll.on("append", () => {
						lightboxesReady = true;
						fireIfReady();
					});

					return {
						on: (event, cb) => {
							if (event === "append") callbacks.push(cb);
						}
					};
				})();

				lightbox({ scroll: syncedScroll });

				scroll.on("append", () => {
					durationFormat();
					refreshIframes();
					removePlaceholders();
					scrollToFocus();
					tablist();
					targetBlankLinks();
					timeAgo();
				});
			});
		} else if (lightboxContainer) {
			lightbox();
		}

		// Relayout on image load
		relayout(container);
	});
}