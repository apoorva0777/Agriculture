type PlantDatabaseSource = "perenual" | "trefle";

type PlantProfile = {
	source: PlantDatabaseSource;
	commonName: string;
	scientificName?: string;
	family?: string;
	description?: string;
	careTips: string[];
	referenceUrl?: string;
	imageUrl?: string;
};

const PERENUAL_BASE_URL = "https://perenual.com/api/v2";
const TREFLE_BASE_URL = "https://trefle.io/api/v1";

function normalizeText(value: string) {
	return value
		.toLowerCase()
		.replace(/[^a-z0-9\s-]/g, " ")
		.replace(/\s+/g, " ")
		.trim();
}

function unique(values: string[]) {
	return Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)));
}

function extractQuotedCandidate(value: string) {
	return value
		.replace(/^[\s\-:*]+/, "")
		.replace(/^(likely plant|common name|scientific name|species|plant)\s*:\s*/i, "")
		.replace(/\s*\(.*\)\s*$/, "")
		.trim();
}

function buildCandidateQueries(resultText: string, sourceHint?: string) {
	const candidates: string[] = [];
	const patterns = [
		/likely plant\s*:\s*([^\n]+)/i,
		/common name\s*:\s*([^\n]+)/i,
		/scientific name\s*:\s*([^\n]+)/i,
		/plant\s*:\s*([^\n]+)/i,
		/species\s*:\s*([^\n]+)/i,
	];

	for (const pattern of patterns) {
		const match = resultText.match(pattern);
		if (match?.[1]) {
			candidates.push(extractQuotedCandidate(match[1]));
		}
	}

	if (sourceHint) {
		const basename = sourceHint.split(/[\\/]/).pop() || sourceHint;
		candidates.push(extractQuotedCandidate(basename));
		candidates.push(
			...basename
				.replace(/\.[a-z0-9]+$/i, "")
				.split(/[^a-z0-9]+/i)
				.filter((part) => part.length >= 3)
		);
	}

	if (!candidates.length) {
		candidates.push(resultText.split(/\n|,/)[0] || "");
	}

	return unique(candidates.map(extractQuotedCandidate).filter(Boolean));
}

function formatDescription(value?: string) {
	if (!value) {
		return undefined;
	}

	return value.replace(/\s+/g, " ").trim();
}

function formatCareTips(details: Record<string, unknown>) {
	const tips: string[] = [];
	const sunlight = Array.isArray(details.sunlight) ? details.sunlight.join(", ") : "";
	const watering = typeof details.watering === "string" ? details.watering : "";
	const maintenance = typeof details.maintenance === "string" ? details.maintenance : "";
	const growthRate = typeof details.growth_rate === "string" ? details.growth_rate : "";
	const soil = Array.isArray(details.soil) ? details.soil.join(", ") : "";
	const hardiness = details.hardiness as { min?: string; max?: string } | undefined;

	if (sunlight) {
		tips.push(`Sunlight: ${sunlight}`);
	}

	if (watering) {
		tips.push(`Watering: ${watering}`);
	}

	if (soil) {
		tips.push(`Soil: ${soil}`);
	}

	if (maintenance) {
		tips.push(`Maintenance: ${maintenance}`);
	}

	if (growthRate) {
		tips.push(`Growth rate: ${growthRate}`);
	}

	if (hardiness?.min || hardiness?.max) {
		tips.push(`Hardiness: ${hardiness.min || "?"} to ${hardiness.max || "?"}`);
	}

	return tips;
}

async function fetchPerenualProfile(query: string): Promise<PlantProfile | null> {
	const apiKey = process.env.PERENUAL_API_KEY || process.env.PERENUAL_KEY;
	if (!apiKey) {
		return null;
	}

	const searchUrl = new URL(`${PERENUAL_BASE_URL}/species-list`);
	searchUrl.searchParams.set("key", apiKey);
	searchUrl.searchParams.set("q", query);

	const searchResponse = await fetch(searchUrl, { cache: "no-store" });
	if (!searchResponse.ok) {
		return null;
	}

	const searchData = await searchResponse.json();
	const plant = Array.isArray(searchData?.data) ? searchData.data[0] : null;
	if (!plant) {
		return null;
	}

	const detailUrl = new URL(`${PERENUAL_BASE_URL}/species/details/${plant.id}`);
	detailUrl.searchParams.set("key", apiKey);

	let detailData = plant;
	try {
		const detailResponse = await fetch(detailUrl, { cache: "no-store" });
		if (detailResponse.ok) {
			detailData = await detailResponse.json();
		}
	} catch {
		// Keep the search result when the detail lookup fails.
	}

	const commonName = detailData.common_name || plant.common_name || query;
	const scientificName = Array.isArray(detailData.scientific_name)
		? detailData.scientific_name[0]
		: detailData.scientific_name || plant.scientific_name?.[0];
	const careTips = formatCareTips(detailData);
	const description = formatDescription(detailData.description);
	const imageUrl = detailData?.default_image?.regular_url || detailData?.default_image?.original_url;

	return {
		source: "perenual",
		commonName,
		scientificName,
		family: detailData.family || undefined,
		description,
		careTips,
		referenceUrl: `https://perenual.com/api/v2/species/details/${plant.id}`,
		imageUrl,
	};
}

async function fetchTrefleProfile(query: string): Promise<PlantProfile | null> {
	const apiKey = process.env.TREFLE_API_KEY || process.env.TREFLE_TOKEN;
	if (!apiKey) {
		return null;
	}

	const searchUrl = new URL(`${TREFLE_BASE_URL}/species/search`);
	searchUrl.searchParams.set("token", apiKey);
	searchUrl.searchParams.set("q", query);
	searchUrl.searchParams.set("limit", "1");

	const response = await fetch(searchUrl, { cache: "no-store" });
	if (!response.ok) {
		return null;
	}

	const data = await response.json();
	const plant = Array.isArray(data?.data) ? data.data[0] : null;
	if (!plant) {
		return null;
	}

	return {
		source: "trefle",
		commonName: plant.common_name || query,
		scientificName: plant.scientific_name || undefined,
		family: plant.family_common_name || plant.family || undefined,
		description: plant.author ? `Authority: ${plant.author}` : undefined,
		careTips: [],
		referenceUrl: plant.links?.plant || plant.links?.self,
		imageUrl: plant.image_url || undefined,
	};
}

function buildEnrichmentBlock(profile: PlantProfile) {
	const lines = [
		`Plant database match (${profile.source}):`,
		`- Common name: ${profile.commonName}`,
	];

	if (profile.scientificName) {
		lines.push(`- Scientific name: ${profile.scientificName}`);
	}

	if (profile.family) {
		lines.push(`- Family: ${profile.family}`);
	}

	if (profile.description) {
		lines.push(`- Notes: ${profile.description}`);
	}

	if (profile.careTips.length) {
		lines.push("- Care:");
		for (const tip of profile.careTips) {
			lines.push(`  - ${tip}`);
		}
	}

	if (profile.referenceUrl) {
		lines.push(`- Reference: ${profile.referenceUrl}`);
	}

	return lines.join("\n");
}

function scoreMatch(candidate: string, query: string) {
	const normalizedCandidate = normalizeText(candidate);
	const normalizedQuery = normalizeText(query);
	if (!normalizedCandidate || !normalizedQuery) {
		return 0;
	}

	if (normalizedCandidate === normalizedQuery) {
		return 100;
	}

	if (normalizedCandidate.includes(normalizedQuery) || normalizedQuery.includes(normalizedCandidate)) {
		return 75;
	}

	const candidateParts = new Set(normalizedCandidate.split(" "));
	const queryParts = normalizedQuery.split(" ");
	const overlap = queryParts.filter((part) => candidateParts.has(part)).length;
	return overlap > 0 ? overlap / queryParts.length : 0;
}

export async function enrichPlantIdentificationResult(resultText: string, sourceHint?: string) {
	const candidates = buildCandidateQueries(resultText, sourceHint).slice(0, 4);
	const profiles: PlantProfile[] = [];

	for (const candidate of candidates) {
		try {
			const perenualProfile = await fetchPerenualProfile(candidate);
			if (perenualProfile) {
				profiles.push(perenualProfile);
			}
		} catch (error) {
			console.error("Perenual lookup failed in plant profile enrichment:", error);
		}

		try {
			const trefleProfile = await fetchTrefleProfile(candidate);
			if (trefleProfile) {
				profiles.push(trefleProfile);
			}
		} catch (error) {
			console.error("Trefle lookup failed in plant profile enrichment:", error);
		}
	}

	if (!profiles.length) {
		return {
			text: resultText,
			profileSource: null as PlantDatabaseSource | null,
		};
	}

	const sortedProfiles = [...profiles].sort((left, right) => {
		const leftScore = Math.max(...candidates.map((candidate) => scoreMatch(left.commonName, candidate)));
		const rightScore = Math.max(...candidates.map((candidate) => scoreMatch(right.commonName, candidate)));
		return rightScore - leftScore;
	});

	const bestProfile = sortedProfiles[0];
	const enrichment = buildEnrichmentBlock(bestProfile);

	return {
		text: [resultText.trim(), "", enrichment].filter(Boolean).join("\n"),
		profileSource: bestProfile.source,
	};
}
