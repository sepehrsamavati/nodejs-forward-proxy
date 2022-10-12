const net = require("node:net");
const server = net.createServer();
const proxy = require("./proxy");
const { Log } = require("./log");
const config = require("./cfg");
const Debugger = require("./debug");

server.maxConnections = config.maxConnections;

server.on("connection", proxy);

server.on("error", (err) => {
	Log("Some internal server error occurred");
	Log(err);
});

server.on("close", () => {
	Log("Server closed");
});

server.on("drop", () => {
	Log("Reached max connections, dropped connection!");
});

server.listen(
	{
		host: "0.0.0.0",
		port: config.proxyServerPort,
	},
	() => {
		Log(`Server listening on 0.0.0.0:${config.proxyServerPort}`);
		Debugger.startJob(server);
	}
);