import path from 'path';
import fs from 'fs';
import Image from '@11ty/eleventy-img';
import { nbspFilter } from '../filters/posts.js';
import { stats as getStats, findExtension } from '../shortcodes/images.js';

const imageRoots = ['./posts', './archive'];
const resolveImage = (src) => {
	for (const root of imageRoots) {
		const candidate = `${root}/${src}`;
		if (fs.existsSync(candidate)) return candidate;
	}
	throw new Error(`Image not found in ${imageRoots.join(' or ')}: ${src}`);
};

export const images = async (post, option) => {
	const pattern = /<\s*p><img src="(?<src>[^<]*)" alt="(?<alt>[^<]*)" title="(?<title>[^<]*)"><\/p>/g;
	const matches = post.matchAll(pattern);
	let lightboxes = "";
	const controls = `<div class="lightbox-controls" role="group">
		<button class="lightbox-button lightbox-close" aria-label="Close" data-lightbox-close hidden></button>
		<div class="lightbox-side">
			<button class="lightbox-button lightbox-prev" aria-label="Previous" data-lightbox-prev hidden></button>
		</div>
		<div class="lightbox-side">
			<button class="lightbox-button lightbox-next" aria-label="Next" data-lightbox-next hidden></button>
		</div>
	</div>`;

	for (const image of matches) {
		const src = image.groups.src;
		const fileName = path.basename(src);
		const url = resolveImage(src);
		const alt = image.groups.alt;
		const title = image.groups.title;
		const name = path.parse(src).name;
		const file = findExtension(src);

		const { theme, average } = await getStats(url, "color", "top left");

		if (file === "svg") {
			const metadata = await Image(url, { widths: [null], statsOnly: true });
			const width = metadata.webp?.[0]?.width ?? 100;
			const height = metadata.webp?.[0]?.height ?? 100;

			const picture = `<picture style="--background: ${average}"><img src="/static/images/posts/${fileName}" alt="${alt}" width="${width}" height="${height}"/></picture>`;

			if (option === "lightbox") {
				const figure = `
					<a id="${name}-lightbox" class="lightbox" role="button" aria-label="Close image" href="#${name}" tabindex="-1" data-lightbox data-lightbox-append></a>
					<dialog class="lightbox-content image" aria-label="Image preview" autofocus data-lightbox-append>
						<figure>${picture}</figure>
						${controls}
					</dialog>`;
				lightboxes += figure;
			} else {
				const caption = `<figcaption>${title}</figcaption>`;
				const link = `<a class="expand theme-${theme}" id="${name}" href="#${name}-lightbox" aria-label="${alt} — Expand image" data-media-expand>${picture}</a>`;
				const figure = `<figure class="has-placeholder theme-${theme}" data-alt="${alt}">${caption}${link}</figure>`;
				post = post.replace(image[0], figure);
			}
			continue;
		}

		const widths = option === "lightbox"
			? [100, 1728, "auto"]
			: [100, 900, 1728, 2268, "auto"];

		const stats = await Image(url, {
			widths,
			formats: ["webp", file],
			urlPath: `/static/images/posts/built`,
			outputDir: `./_site/static/images/posts/built`
		});

		const basic = stats[file][1];
		const main = stats["webp"];
		const fallback = stats[file];

		const buildSrcSet = (imgs, max = imgs.length - 1) =>
			imgs.slice(1, max + 1).map(img => img.srcset || `${img.url} 2x`).join(", ");

		const webpset = buildSrcSet(main);
		const regset = buildSrcSet(fallback);

		const sizes = main.length >= 5
			? `(max-width: 912px) ${main[1].width}px, (min-width: 913px) ${main[2].width}px, (min-width: 1183px) ${main[3].width}px, (min-width: 1549px) ${main[4].width}px`
			: main.length >= 4
			? `(max-width: 912px) ${main[1].width}px, (min-width: 913px) ${main[2].width}px, (min-width: 1183px) ${main[3].width}px`
			: undefined;

		const indicator = `<span class="indicator"><span></span><span></span><span></span></span>`
		const source = `<source type="image/webp" srcset="${webpset}"${sizes ? ` sizes="${sizes}"` : ""}>`;
		const img = `<img loading="lazy" decoding="async" alt="${alt}" src="${main[0].url}" srcset="${regset}"${sizes ? ` sizes="${sizes}"` : ""} width="${basic.width}" height="${basic.height}">`;
		const picture = `<picture style="--background: ${average}">${source}${img}</picture>`;

		if (option === "lightbox") {
			const figure = `
				<a id="${name}-lightbox" class="lightbox" role="button" aria-label="Close image" href="#${name}" tabindex="-1" data-lightbox data-lightbox-append></a>
				<dialog class="lightbox-content image" aria-label="Image preview" autofocus data-lightbox-append>
					<figure>${picture}</figure>
					${controls}
				</dialog>`;
			lightboxes += figure;
		} else {
			const caption = `<figcaption id="${name}-caption" aria-hidden="true">${nbspFilter(2, 100)(title)}</figcaption>`;
			const linkOrPlain = (main.length >= 4)
				? `${indicator}<a class="expand theme-${theme}" id="${name}" href="#${name}-lightbox" aria-label="${alt} Expand image" data-media-expand>${picture}</a>`
				: `${indicator}${picture}`;
			const figure = `<figure class="has-placeholder theme-${theme}" data-alt="${alt}" aria-labelledby="${name}-caption">${caption}${linkOrPlain}</figure>`;
			post = post.replace(image[0], figure);
		}
	}

	return option === "lightbox" ? lightboxes : post;
};