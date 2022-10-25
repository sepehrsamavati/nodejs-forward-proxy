const tunnels = [
	{
		name: "MyServer", // optional name for connection
		sshPort: 3000, // default 22
		user: "USERNAME",
		host: "HOSTNAME",
		aliveInterval: 60,
		exitOnFail: true,
		reconnect: true,
		forward: { // use 'forwards' array for multiple forward
			localPort: 8080,
			remotePort: 8080,
			listen: "0.0.0.0", // optional
			destinationAddress: "127.0.0.1",
		},
		verb: false,
		disable: false // don't run this tunnel
	}
];

module.exports = tunnels;