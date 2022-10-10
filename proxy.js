
const net = require("node:net");
const { encrypt, decrypt } = require("./crypto");
const Log = require("./log");
const config = require("./cfg");

module.exports = (clientToProxySocket) => {
	Log(`Client \x1b[47m\x1b[30m${clientToProxySocket.remoteAddress}\x1b[0m connected to proxy`);

	clientToProxySocket.once("data", (rawData = "") => {
		const encryption = config.encryptOnly || rawData?.toString().endsWith(config.endOf);
		let decryptedData = rawData;

		/* Request Decrypt START */
		if(encryption)
		{
			let decryptionResult = decrypt(rawData?.toString().slice(0, -1 * config.endOf.length));

			if(decryptionResult.decrypted)
				decryptedData = decryptionResult.decrypted;
			if(decryptionResult.error)
			{
				Log("Decryption error:", decryptionResult.error);
				// clientToProxySocket.destroy() ?!
				return;
			}
		}
		else{
			Log("Plain text?!");
		}
		/* Request Decrypt END */
		
		let data = decryptedData;
		let isTLSConnection = data.toString().indexOf("CONNECT") !== -1;

		let serverPort = 80;
		let serverAddress;
		Log("Data:\n", data.toString());
		if (isTLSConnection) {
			serverPort = 443;
			serverAddress = data
				.toString()
				.split("CONNECT")[1]
				.split(" ")[1]
				?.split(":")[0];
		} else {
			serverAddress = data.toString().split("Host: ")[1]?.split("\r\n")[0];
		}

		if(!serverAddress)
		{
			/* Return/Close */
		}

		/* Parse target URL */
		if(config.parseAddress)
		{
			const url = new URL("http://" + serverAddress);
			serverAddress = url.hostname;
			serverPort = url.port || serverPort;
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
				proxyToServerSocket.once("data", (nData)=>{
					// console.log(nData.toString("base64"))
					console.log(typeof nData)
				});
			}
		);

		// proxyToServerSocket.setEncoding("utf8");



		if (isTLSConnection) {
			clientToProxySocket.write("HTTP/1.1 200 OK\r\n\r\n");
		} else {
			proxyToServerSocket.write(data);
		}

		clientToProxySocket.pipe(proxyToServerSocket);
		proxyToServerSocket.pipe(clientToProxySocket);

		proxyToServerSocket.on("error", (err) => {
			Log("Proxy to server error");
			Log("\x1b[40m\x1b[31m",err.message ?? err, "\x1b[0m");
		});

		clientToProxySocket.on("error", (err) => {
			Log("Client to proxy error");
			Log("\x1b[40m\x1b[31m",err.message ?? err, "\x1b[0m");
		});
	});
};