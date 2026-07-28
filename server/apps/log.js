// @ts-check

const Log = (/** @type {unknown[]} */ ...args) => {
	const date = new Date();
	console.log(`[${date.toLocaleTimeString('en-GB')}.${date.getMilliseconds().toString().padStart(3, '0')}]`, ...args);
}, ErrorLog = (title = '', /** @type {unknown} */ error = {}, data = '') => {
	console.error(
		`ERROR START ${new Date().toLocaleString()}`,
		`\n${title}\n`
	);
	console.error(error instanceof Error ? error.message : error);
	console.error(
		data ? `\n${data}` : '',
		"\nERROR END\n\n\n"
	);
};

module.exports = {
	Log,
	ErrorLog
};