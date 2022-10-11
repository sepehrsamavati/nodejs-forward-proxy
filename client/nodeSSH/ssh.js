var config = {
	username: 'root',
	password: 'PASSWORD',
	host: "SERVER_ADDRESS",
	port: 3389,
	// dstHost: "TARGET_ADDRESS,
	dstPort: 80,
	localHost:'127.0.0.1',
	localPort: 4500,
	keepAlive: true
};

const sshTunnel = require('tunnel-ssh');
const tunnel = sshTunnel(config, function (error, server) {
	console.log(error, server)
});

const beforeClose = async (exitCode) => {
	if(exitCode === 0) {
		return;
	} else if(exitCode) {
		console.log("Exit code:", exitCode);
	}
	
	await tunnel.close();
	process.exit(0);
}

process.on('exit', beforeClose);
process.on('SIGINT', beforeClose);
process.on('SIGTERM', beforeClose);
process.on('SIGKILL', beforeClose);