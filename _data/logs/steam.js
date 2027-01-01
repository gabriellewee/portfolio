import Cache from '@11ty/eleventy-fetch';

const cdnHost = 'https://shared.cloudflare.steamstatic.com';

const cacheOptions = {
	duration: '1d',
	type: 'json',
	filenameFormat: (cacheKey, hash) => `steam-${hash}`
};

function assetUrl(assets, appId) {
	const filename = assets?.library_capsule_2x;
	const path = assets?.asset_url_format && filename
		? assets.asset_url_format.replace('${FILENAME}', filename)
		: `steam/apps/${appId}/library_600x900_2x.jpg`;

	return `${cdnHost}/store_item_assets/${path}`;
}

async function fetchAssets(games) {
	try {
		const input = encodeURIComponent(JSON.stringify({
			ids: games.map(({ appid }) => ({ appid })),
			context: { language: 'english', country_code: 'US', steam_realm: 1 },
			data_request: { include_assets: true }
		}));

		const items = await Cache(`https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${input}`, cacheOptions);

		return Object.fromEntries(
			(items.response?.store_items ?? []).map(item => [item.appid, item.assets])
		);
	} catch (e) {
		console.error('Steam GetItems assets fetch failed, falling back to hashless URLs:', e);
		return {};
	}
}

export default async function() {
	try {
		const data = await Cache(`https://api.steampowered.com/IPlayerService/GetRecentlyPlayedGames/v0001/?key=${process.env.STEAM_API_KEY}&steamid=${process.env.STEAM_ID}&format=json`, cacheOptions);

		const replacements = JSON.parse(process.env.STEAM_PLAYTESTS || '{}');

		const games = (data.response?.games ?? []).map(({ appid, name }) => ({
			appid: Number(replacements[appid] ?? appid),
			name
		}));

		if (!games.length) return [];

		const assets = await fetchAssets(games);

		return games.map(game => ({
			...game,
			poster: assetUrl(assets[game.appid], game.appid)
		}));
	} catch (e) {
		console.error(e);
		return [];
	}
}