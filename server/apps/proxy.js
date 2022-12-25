const net = require("node:net");
const Filter = require("./helpers/filter");
const BasicAuth = require("./helpers/basicAuth");
const HeaderParser = require("./helpers/HeaderParser.class");
const { Log, ErrorLog } = require("./log");

const urlParseRegex = /([a-z0-9\-._~%]+|\[[a-z0-9\-._~%!$&'()*+,;=:]+\]):([0-9]+)/;

module.exports = (clientToProxySocket) => {
	const destroyConnection = (...logData) => {
		if(config.debug)
			Log(...logData);
		clientToProxySocket.destroy();
	};

	try {
		clientToProxySocket.once("data", (rawData = "") => {
			let data = rawData?.toString(); // HTTP/HTTPS header

			if(data.length > config.maxHeaderSize)
			{
				return destroyConnection(`Header size exceeded the limit ${data.length}/${config.maxHeaderSize}`);
			}

			const headerParser = new HeaderParser(data);

			const authorization = headerParser.basicAuthorization();
			if(config.authorization && !(authorization && BasicAuth.checkAuth(authorization)))
			{
				destroyConnection("Authorization failed");
				return;
			}

			let isTLSConnection = headerParser.isTLS();

			let serverPort = 80;
			let serverAddress;
			let connectTo;

			/* Extract destination from header */
			if (isTLSConnection) {
				serverPort = 443;
				connectTo = headerParser.getConnectTo();
			} else {
				connectTo = headerParser.getHost();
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
				return destroyConnection("Couldn't detect destination address:\n", data);
			}
			else if(config.self.includes(serverAddress))
			{
				return destroyConnection(`Recursive call detected (from ${clientToProxySocket.remoteAddress} to ${serverAddress}), closing client socket...`);
			}
			else if(config.filtering && Filter.isBlocked(serverAddress))
			{
				return destroyConnection(`Ignoring blocked address: ${serverAddress}`);
			}

			/* Create connection to destination */
			let proxyToServerSocket = net.createConnection(
				config.upstream ??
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
			if (isTLSConnection && !config.upstream) {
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