const net = require("node:net");
const server = net.createServer();
const proxy = require("./proxy");
const Log = require("./log");
const config = require("./cfg");

server.on("connection", proxy);

server.on("error", (err) => {
    Log("Some internal server error occurred");
    Log(err);
});

server.on("close", () => {
    Log("Client disconnected");
});

server.listen(
    {
        host: "0.0.0.0",
        port: config.proxyServerPort,
    },
    () => {
        Log(`Server listening on \x1b[43m\x1b[30m0.0.0.0:${config.proxyServerPort}\x1b[0m`);
    }
);