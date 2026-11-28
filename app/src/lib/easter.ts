// Ankara province, roughly; enough to catch any place in or around the city.
const ANKARA = { south: 38.7, west: 31.2, north: 40.6, east: 34.1 };

export function isAnkara(p: {
	name?: string;
	region?: string;
	latitude: number;
	longitude: number;
}): boolean {
	const named = [p.name, p.region].some((s) => s?.toLocaleLowerCase('tr').includes('ankara'));
	const inside =
		p.latitude >= ANKARA.south &&
		p.latitude <= ANKARA.north &&
		p.longitude >= ANKARA.west &&
		p.longitude <= ANKARA.east;
	return named || inside;
}
