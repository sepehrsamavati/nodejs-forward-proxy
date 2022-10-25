const Tunnel = require("./class/tunnel");
const tunnels = require("./tunnels");

const connections = tunnels.filter(tunnel => !tunnel.disable).map(tunnel => new Tunnel(tunnel));