const net = require("node:net");
const server = net.createServer();
const { Log } = require("./functions/log");
const config = require("./cfg");
const proxy = require("./functions/proxy");
const Debugger = require("./functions/debugger");
const Filter = require("./functions/filter");

globalThis.config = config;
server.maxConnections = config.maxConnections;

if(config.filtering)
	Filter.init();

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
		if(process.send)
			process.send('ready');
	}
);