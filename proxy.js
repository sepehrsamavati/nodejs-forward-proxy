
const net = require("node:net");
const Log = require("./log");
const config = require("./cfg");

const errorLog = (error, data) => {
	Log("\x1b[40m\x1b[31m", error.message ?? error, "\x1b[0m", '\n', data);
};

module.exports = (clientToProxySocket) => {
	Log(`Client \x1b[47m\x1b[30m${clientToProxySocket.remoteAddress}\x1b[0m connected to proxy`);

	try {
		clientToProxySocket.once("data", (rawData = "") => {
			let data = rawData.toString();
			let isTLSConnection = data.indexOf("CONNECT") !== -1;

			let serverPort = 80;
			let serverAddress;

			if (isTLSConnection) {
				serverPort = 443;
				serverAddress = data
					.split("CONNECT")[1]
					.split(" ")[1]
					?.split(":")[0];
			} else {
				serverAddress = data.split("Host: ")[1]?.split("\r\n")[0];
			}

			if(!serverAddress)
			{
				Log("No URL detected, closing client socket...");
				clientToProxySocket.destroy();
				return;
			} else if(config.self.includes(serverAddress)) {
				Log(`\x1b[40m\x1b[31mRecursive call detected (from ${clientToProxySocket.remoteAddress} to ${serverAddress}), closing client socket...\x1b[0m`);
				clientToProxySocket.destroy();
				return;
			}
			
			Log(`\x1b[47m\x1b[35mDestination: \x1b[30m${serverAddress}\x1b[0m`);

			// Creating a connection from proxy to destination server
			let proxyToServerSocket = net.createConnection(
				{
					host: serverAddress,
					port: serverPort,
				},
				() => {
					Log(`\x1b[42m\x1b[30mProxy connected to \x1b[4m${serverAddress}:${serverPort}\x1b[0m`);
				}
			);

			proxyToServerSocket.setTimeout(config.timeout);
			proxyToServerSocket.on("timeout", () => {
				proxyToServerSocket.destroy();
			});

			proxyToServerSocket.on("close", ()=>{
				clientToProxySocket.destroy();
			});

			if (isTLSConnection) {
				clientToProxySocket.write("HTTP/1.1 200 OK\r\n\r\n");
			} else {
				proxyToServerSocket.write(data);
			}

			clientToProxySocket.pipe(proxyToServerSocket);
			proxyToServerSocket.pipe(clientToProxySocket);

			proxyToServerSocket.on("error", (err) => {
				Log("Proxy to server error");
				errorLog(err, data);
			});

			clientToProxySocket.on("error", (err) => {
				Log("Client to proxy error");
				errorLog(err, data);
			});
		});
	} catch(e) {
		console.error(e);
		clientToProxySocket.destroy();
	}
};