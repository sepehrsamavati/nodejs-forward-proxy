const config = {
	debug: true,
	timeout: 10000,
	proxyServerPort: 80,
	maxConnections: 100,
	self: [
		"SERVER_ADDRESS",
		"localhost",
		"127.0.0.1",
		"0.0.0.0"
	]
};

module.exports = config;