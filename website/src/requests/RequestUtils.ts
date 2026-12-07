import { useUserStore } from '../stores/user';

export function build_url(base: string, params: Record<string, string | number | boolean> = {}) {
	const url = new URL(base);

	Object.entries(params).forEach(([key, value]) => {
		url.searchParams.set(key, String(value));
	});

	return url.toString();
}

export async function safe_fetch(
	input: string | URL | Request,
	init?: RequestInit,
	error_callback?: (error: string) => void,
) {
	try {
		const res = await fetch(input, init);

		if (!res.ok) {
			const text = await res.text();
			window.toast(`Error: ${text}`, 'error');
			if (error_callback) error_callback(text);
			return null;
		}

		return res;
	} catch (e) {
		if (e instanceof Error) {
			window.toast(`Error: ${e.message}`, 'error');
			if (error_callback) error_callback(e.message);
		}
		return null;
	}
}

export async function safe_json<T = unknown>(response: Response | null): Promise<T | null> {
	if (!response) return null;

	try {
		return (await response.json()) as T;
	} catch {
		return null;
	}
}

export async function request(
	base_url: string,
	params: Record<string, string | number | boolean> = {},
	auth = false,
	error_callback?: (error: string) => void,
	init?: RequestInit,
) {
	const url = build_url(base_url, params);

	const response = await safe_fetch(
		url,
		{
			...(auth && {
				headers: {
					Authorization: `Bearer ${useUserStore().accessToken}`,
				},
			}),
			...(init ?? {}),
		},
		error_callback,
	);

	return response;
}

export function clean_level_id(level_id: string, ch = ':') {
	return level_id.split(/[:/]/).slice(0, 2).join(ch);
}
