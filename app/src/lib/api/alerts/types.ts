export const SEVERITIES = ['minor', 'moderate', 'severe', 'extreme'] as const;
export type Severity = (typeof SEVERITIES)[number];

/** Official warning text is shown exactly as issued. */
export interface OfficialAlert {
	id: string;
	severity: Severity;
	event: string;
	headline: string;
	description: string;
	instruction?: string;
	onset: number;
	expires: number;
	source: string;
}

export function severityRank(s: Severity): number {
	return SEVERITIES.indexOf(s);
}
