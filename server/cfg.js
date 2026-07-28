/*
	NodeJS HTTP Proxy
*/
const version = "1.3.1-beta.1";

const config = {
	timeout: 15 * 1e3, // Client to Proxy socket timeout, 0 will not set any timeout | (ms) default: 15 seconds
	filtering: true, // Use blocklist file to filter/block requests
	authorization: false, // Check basic proxy authorization (list from basicAuth file)
	maxHeaderSize: 1e4, // Maximum request header length | default: 10K

	proxyServerPort: 8080, // Proxy server port
	maxConnections: 1e4, // Maximum concurrent socket connections from client to proxy

	/* Block address on error */
	errorBlockCount: 100, // Block address for 'BlockLength' when 'BlockCount' failed connections in 'BlockPeriod'
	errorBlockPeriod: 1 * 6e4, // (ms) default: 1 minute
	errorBlockLength: 15 * 6e4, // (ms) default: 15 minutes

	upstream: null, // null or "HOSTNAME:PORT"
	chain: { // Use 2 proxies with encryption / 1 node as server and 1 node as client / Client node should upstream to server node
		// Each node is a proxy server (Client <-Normal-> Client proxy <-Encrypted-> Server proxy <-Normal-> Destination)
		encryption: {
			active: false,
			password: Math.random().toString(16), // CHANGE (required on both client and server)
			isClient: true
		}
	},
	debug: true,
	self: [
		"SERVER_ADDRESS",
		"localhost",
		"127.0.0.1",
		"0.0.0.0"
	],
	
	isEncryptionChain: false, // Internal use only, will be set to true if chain.encryption.active is true
	isChainClient: false, // Internal use only, will be set to true if it's an encryption chain and upstream is set (client node)
};

if(config.upstream)
{
	const parts = config.upstream.split(':');
	config.upstream = {
		host: parts.shift(),
		port: parseInt(parts.shift())
	};
}

const isEncryptionChain = config.isEncryptionChain = config.chain.encryption.active;
config.isChainClient = isEncryptionChain && config.upstream && config.chain.encryption.isClient;

config.version = version;

module.exports = config;