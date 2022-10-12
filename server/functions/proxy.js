const net = require("node:net");
const Filter = require("./filter");
const { Log, ErrorLog } = require("./log");

const urlParseRegex = /([a-z0-9\-._~%]+|\[[a-z0-9\-._~%!$&'()*+,;=:]+\]):([0-9]+)/;

let blockList = [];
Filter.getListOnUpdate((newBlockList)=> blockList = newBlockList);

module.exports = (clientToProxySocket) => {
	try {
		clientToProxySocket.once("data", (rawData = "") => {
			let data = rawData?.toString(); // HTTP/HTTPS header
			let isTLSConnection = data?.trimStart().startsWith("CONNECT");

			let serverPort = 80;
			let serverAddress;
			let connectTo;

			/* Extract destination from header */
			if (isTLSConnection) {
				serverPort = 443;
				connectTo = data.split('\n')[0] // First line
				.split(' ')[1]; // Get second string (after 'CONNECT')
			} else {
				connectTo = data
				.split('\n')
				.find(line => line.startsWith("Host: ")) // Find line that starts with 'Host: '
				?.split("Host: ")[1] // Get string after 'Host: '
				?.trim();
			}

			/* Parse URL (get hostname and port) */
			if(connectTo)
			{
				const parsedUrl = connectTo.match(urlParseRegex);
				if(Array.isArray(parsedUrl) && parsedUrl.length === 3)
				{
					serverAddress = parsedUrl[1];
					serverPort = parseInt(parsedUrl[2]);
				} else if(connectTo) {
					serverAddress = connectTo.split(':')[0];
				}
			}

			/* Close connection on error/loop/blocked */
			if(!serverAddress)
			{
				if(config.debug)
					Log("Couldn't detect destination address:\n", data);
				clientToProxySocket.destroy();
				return;
			} else if(config.self.includes(serverAddress)) {
				if(config.debug)
					Log(`Recursive call detected (from ${clientToProxySocket.remoteAddress} to ${serverAddress}), closing client socket...`);
				clientToProxySocket.destroy();
				return;
			} else if(blockList.includes(serverAddress)) {
				if(config.debug)
					Log(`Ignoring blocked address: ${serverAddress}`);
				clientToProxySocket.destroy();
				return;
			}

			/* Create connection to destination */
			let proxyToServerSocket = net.createConnection(
				{
					host: serverAddress,
					port: serverPort,
				}
			);

			/* Set idle timeout */
			proxyToServerSocket.setTimeout(config.timeout);
			proxyToServerSocket.on("timeout", () => {
				proxyToServerSocket.destroy();
			});

			/* Close connection on finish */
			proxyToServerSocket.on("close", ()=>{
				clientToProxySocket.destroy();
			});

			/* Write headers */
			if (isTLSConnection) {
				clientToProxySocket.write("HTTP/1.1 200 OK\r\n\r\n");
			} else {
				proxyToServerSocket.write(data);
			}

			/* Pipe client and proxy connections */
			clientToProxySocket.pipe(proxyToServerSocket);
			proxyToServerSocket.pipe(clientToProxySocket);

			/* Error log */
			proxyToServerSocket.on("error", (err) => {
				ErrorLog(`Proxy to server error\nParsed: ${serverAddress}:${serverPort}`, err, data);
				Filter.checkAddress(serverAddress);
			});

			clientToProxySocket.on("error", (err) => {
				ErrorLog(`Client to proxy error\nParsed: ${serverAddress}:${serverPort}`, err, data);
			});
		});
	} catch(e) {
		ErrorLog("Proxy app error", e);
		clientToProxySocket.destroy();
	}
};