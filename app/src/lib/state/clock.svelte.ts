let now = $state(Math.floor(Date.now() / 1000));

export const clock = {
	get now() {
		return now;
	}
};

export function startClock(): () => void {
	const tick = () => (now = Math.floor(Date.now() / 1000));
	const id = setInterval(tick, 60_000);
	document.addEventListener('visibilitychange', tick);
	return () => {
		clearInterval(id);
		document.removeEventListener('visibilitychange', tick);
	};
}
