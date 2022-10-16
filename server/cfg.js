/*
	NodeJS HTTP Proxy v1.1.0
*/

const config = {
	timeout: 1e4, // Client to Proxy idle timeout | (ms) default: 10 seconds
	filtering: true, // Use blocklist file to filter/block requests
	authorization: false, // Check basic proxy authorization (list from basicAuth file)
	maxHeaderSize: 1e4, // Maximum request header length | default: 10K

	proxyServerPort: 5000, // Proxy server port
	maxConnections: 1e5, // Maximum concurrent socket connections from client to proxy

	/* Block address on error */
	errorBlockCount: 100, // Block address for 'BlockLength' when 'BlockCount' failed connections in 'BlockPeriod'
	errorBlockPeriod: 6e4, // (ms) default: 1 minute
	errorBlockLength: 15 * 6e4, // (ms) default: 15 minutes

	debug: true,
	self: [
		"SERVER_ADDRESS",
		"localhost",
		"127.0.0.1",
		"0.0.0.0"
	]
};

module.exports = config;