// @ts-check

const net = require("node:net");
const Filter = require("./helpers/filter");
const BasicAuth = require("./helpers/basicAuth");
const HeaderParser = require("./helpers/HeaderParser.class");
const { Log, ErrorLog } = require("./log");
const { encode, decode } = require("./crypto");
const config = require("../cfg");

const urlParseRegex = /([a-z0-9\-._~%]+|\[[a-z0-9\-._~%!$&'()*+,;=:]+\]):([0-9]+)/;

const { isEncryptionChain, isChainClient } = config;

/**
 * Handles incoming client connections and forwards them to the destination
 * @param {import('net').Socket} clientToProxySocket 
 */
module.exports = (clientToProxySocket) => {
	/**
	 * 
	 * @param  {...string} logData 
	 */
	const destroyConnection = (...logData) => {
		if (config.debug)
			Log(...logData);
		clientToProxySocket.destroy();
	};

	clientToProxySocket.once("data", async (rawData = "") => {
		try {
			let data = isEncryptionChain && !isChainClient ? (await decode(rawData)).toString() : rawData?.toString(); // HTTP/HTTPS header

			if (data.length > config.maxHeaderSize) {
				return destroyConnection(`Header size exceeded the limit ${data.length}/${config.maxHeaderSize}`);
			}

			const headerParser = new HeaderParser(data);

			const authorization = headerParser.basicAuthorization();
			if (config.authorization && !(authorization && BasicAuth.checkAuth(authorization))) {
				return destroyConnection("Authorization failed");
			}

			let isTLSConnection = headerParser.isTLS();

			let destinationPort = 80;
			let destinationAddress;
			let connectTo;

			/* Extract destination from header */
			if (isTLSConnection) {
				destinationPort = 443;
				connectTo = headerParser.getConnectTo();
			} else {
				connectTo = headerParser.getHost();
			}

			/* Parse URL (get hostname and port) */
			if (connectTo) {
				const parsedUrl = connectTo.match(urlParseRegex);
				if (Array.isArray(parsedUrl) && parsedUrl.length === 3) {
					destinationAddress = parsedUrl[1];
					destinationPort = parseInt(parsedUrl[2]);
				} else if (connectTo) {
					destinationAddress = connectTo.split(':')[0];
				}
			}

			/* Close connection on error/loop/blocked */
			if (!destinationAddress) {
				return destroyConnection("Couldn't detect destination address:\n", data);
			}
			else if (config.self.includes(destinationAddress)) {
				return destroyConnection(`Recursive call detected (from ${clientToProxySocket.remoteAddress} to ${destinationAddress}), closing client socket...`);
			}
			else if (config.filtering && Filter.isBlocked(destinationAddress)) {
				return destroyConnection(`Ignoring blocked address: ${destinationAddress}`);
			}

			/* Create connection to destination */
			let proxyToDestinationSocket = net.createConnection(
				config.upstream ??
				{
					host: destinationAddress,
					port: destinationPort,
				}
			);

			/* Set timeout */
			if (config.timeout) {
				proxyToDestinationSocket.setTimeout(config.timeout);
				proxyToDestinationSocket.on("timeout", () => {
					proxyToDestinationSocket.destroy();
				});
			}

			/* Close connection on finish */
			proxyToDestinationSocket.on("close", () => {
				clientToProxySocket.destroy();
			});

			clientToProxySocket.on("close", () => {
				proxyToDestinationSocket.destroy();
			});

			/* Write headers */
			if (isTLSConnection && !config.upstream) {
				const message = "HTTP/1.1 200 OK\r\n\r\n";
				clientToProxySocket.write(isEncryptionChain && !isChainClient ? await encode(Buffer.from(message)) : message);
			} else {
				proxyToDestinationSocket.write(isEncryptionChain && isChainClient ? await encode(rawData) : data);
			}

			/* Pipe client and proxy connections */
			if (isEncryptionChain && (!isChainClient || isChainClient && config.upstream)) {
				clientToProxySocket.on('data', async buffer => { // Outgoing data
					proxyToDestinationSocket.write(await (isChainClient ? encode(buffer) : decode(buffer)));
				});
				proxyToDestinationSocket.on('data', async buffer => { // Incoming data
					clientToProxySocket.write(await (isChainClient ? decode(buffer) : encode(buffer)));
				});
			}
			else {
				clientToProxySocket.pipe(proxyToDestinationSocket);
				proxyToDestinationSocket.pipe(clientToProxySocket);
			}

			/* Error log */
			proxyToDestinationSocket.on("error", (err) => {
				ErrorLog(`Proxy to server error\nParsed: ${destinationAddress}:${destinationPort}`, err, data);
				Filter.checkAddress(destinationAddress);
			});

			clientToProxySocket.on("error", (err) => {
				ErrorLog(`Client to proxy error\nParsed: ${destinationAddress}:${destinationPort}`, err, data);
				proxyToDestinationSocket.destroy();
			});
		} catch (e) {
			ErrorLog("Proxy app error", e);
			clientToProxySocket.destroy();
		}
	});
};